import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_AD_SLOTS, INITIAL_CONTESTANTS } from '../data/seedData';
import { translations } from '../data/translations';
import type { VoteRecord } from '../types';
import { getAdsterraUnitSpec, mergeAdSlotConfigs } from './adSlots';
import {
  buildVoteLockId,
  type DeviceFingerprintSignals,
  fallbackDeterministicHex,
  formatDeviceIdFromHex,
  hashFingerprintPayload,
  isContestantLockedForDevice,
  isValidDeviceId,
  serializeFingerprintSignals,
} from './antiCheat';
import {
  buildFullShareText,
  buildShareUrl,
  buildSocialShareLinks,
  canCastVote,
  computeCountdown,
  computeScaledDimensions,
  countRealUserEntries,
  detectRegionLanguage,
  evaluateVoteSuspicion,
  filterContestants,
  formatPrizeLabel,
  formatVoteButtonLabel,
  getAdaptiveParticleCount,
  getEffectiveContestants,
  getRisingContenders,
  isSafeImageUrl,
  mergeContestantsWithOpenSlots,
  POINTS_PER_VOTE,
  rankContestants,
  REAL_ENTRIES_HIDE_DEMO_THRESHOLD,
  shouldHideDemoEntries,
  STARTING_VOTE_POINTS,
  validateEntryInput,
} from './votingLogic';

test('Vote Points multiplier and starting points are both 100', () => {
  assert.equal(POINTS_PER_VOTE, 100);
  assert.equal(STARTING_VOTE_POINTS, 100);
  assert.equal(REAL_ENTRIES_HIDE_DEMO_THRESHOLD, 3);
  assert.equal(INITIAL_CONTESTANTS[0].votes, 1200);
});

test('rankContestants orders active non-open entries strictly by votes descending', () => {
  const shuffled = [...INITIAL_CONTESTANTS].reverse();
  const ranked = rankContestants(shuffled);
  assert.equal(ranked.length, 6);
  assert.equal(ranked[0].name, 'Cooper');
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[1].name, 'Chloe');
  assert.equal(ranked[1].rank, 2);
  assert.equal(ranked[2].name, 'Milo');
  assert.equal(ranked[2].rank, 3);
  assert.ok(ranked.every((c) => !c.isOpenSlot));
});

test('getRisingContenders returns Rank #4+ strictly by Vote Points descending with no podium overlap', () => {
  const rising = getRisingContenders(INITIAL_CONTESTANTS);
  assert.equal(rising.length, 3);
  assert.equal(rising[0].name, 'Sienna');
  assert.equal(rising[0].rank, 4);
  assert.equal(rising[1].name, 'Liam');
  assert.equal(rising[1].rank, 5);
  assert.equal(rising[2].name, 'Ava');
  assert.equal(rising[2].rank, 6);
});

test('filterContestants filters by category/search and always sorts by votes descending', () => {
  const allShuffled = filterContestants([...INITIAL_CONTESTANTS].reverse(), 'all', '');
  assert.equal(allShuffled[0].name, 'Cooper');
  assert.equal(allShuffled[allShuffled.length - 1].name, 'Ava');

  const pets = filterContestants(INITIAL_CONTESTANTS, 'cutest-pets', '');
  assert.equal(pets.length, 1);
  assert.ok(pets.every((c) => c.category === 'cutest-pets'));

  const brooklyn = filterContestants(INITIAL_CONTESTANTS, 'all', 'brooklyn');
  assert.equal(brooklyn.length, 1);
  assert.equal(brooklyn[0].name, 'Milo');
});

test('DEMO entries auto-hide only after 3+ real user photos are submitted', () => {
  const makeReal = (n: number, votes: number) => ({
    ...INITIAL_CONTESTANTS[0],
    id: `real-${n}`,
    slotNumber: 10 + n,
    name: `Real ${n}`,
    votes,
    isDemo: false,
    isOpenSlot: false,
    status: 'approved' as const,
    photoUrl: 'https://example.com/photo.jpg',
  });

  const withTwoReal = [...INITIAL_CONTESTANTS, makeReal(1, 100), makeReal(2, 200)];
  assert.equal(countRealUserEntries(withTwoReal), 2);
  assert.equal(shouldHideDemoEntries(withTwoReal), false);
  assert.equal(getEffectiveContestants(withTwoReal).length, 8);

  const withThreeReal = [...withTwoReal, makeReal(3, 300)];
  assert.equal(countRealUserEntries(withThreeReal), 3);
  assert.equal(shouldHideDemoEntries(withThreeReal), true);
  const publicOnly = getEffectiveContestants(withThreeReal);
  assert.equal(publicOnly.length, 3);
  assert.ok(publicOnly.every((c) => !c.isDemo));
  const rankedPublic = rankContestants(publicOnly);
  assert.equal(rankedPublic[0].name, 'Real 3');
  assert.equal(rankedPublic[0].rank, 1);
});

test('computeCountdown returns accurate days, hours, minutes, seconds and clamps past dates', () => {
  const now = Date.UTC(2026, 11, 24, 12, 0, 0);
  const future = new Date(now + (15 * 86400 + 2 * 3600 + 30 * 60 + 45) * 1000).toISOString();
  const parts = computeCountdown(future, now);
  assert.equal(parts.ended, false);
  assert.equal(parts.days, 15);
  assert.equal(parts.hours, 2);
  assert.equal(parts.minutes, 30);
  assert.equal(parts.seconds, 45);

  const expired = computeCountdown(new Date(now - 5000).toISOString(), now);
  assert.equal(expired.ended, true);
  assert.equal(expired.days, 0);
  assert.equal(expired.seconds, 0);
});

test('canCastVote enforces cooldown window accurately', () => {
  const now = Date.UTC(2026, 11, 24, 12, 0, 0);
  const recent = new Date(now - 3600 * 1000).toISOString(); // 1h ago
  const old = new Date(now - 25 * 3600 * 1000).toISOString(); // 25h ago

  const blocked = canCastVote('cooper-austin', { 'cooper-austin': recent }, 24, now);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.remainingMinutes > 0);

  const allowed = canCastVote('cooper-austin', { 'cooper-austin': old }, 24, now);
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.remainingMinutes, 0);
});

test('validateEntryInput accepts minimal Participate submission and rejects invalid name or unsafe photo', () => {
  const good = validateEntryInput({
    name: 'Luna',
    category: 'open-entry',
    photoDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
  });
  assert.deepEqual(good, {});

  const bad = validateEntryInput({
    name: 'A',
    city: 'x'.repeat(50),
    category: 'open-entry',
    bio: 'y'.repeat(190),
    photoDataUrl: 'javascript:alert(1)',
  });
  assert.equal(bad.name, 'name');
  assert.equal(bad.city, 'city');
  assert.equal(bad.bio, 'bio');
  assert.equal(bad.photoDataUrl, 'photo');
});

test('isSafeImageUrl blocks javascript: and non-image data URLs', () => {
  assert.equal(isSafeImageUrl('/src/assets/images/contestant_cooper_1798136991023.jpg'), true);
  assert.equal(isSafeImageUrl('https://votevibelive.com/photo.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html;base64,PHNjcmlwdD4='), false);
});

test('buildShareUrl and buildSocialShareLinks produce encoded WhatsApp-first links', () => {
  const url = buildShareUrl('cooper-austin', 'https://votevibelive.com', 'wa-share');
  assert.equal(url, 'https://votevibelive.com/?id=cooper-austin&ref=wa-share');

  const links = buildSocialShareLinks(url, 'Vote for Cooper!');
  assert.ok(links.whatsapp.startsWith('https://wa.me/?text='));
  assert.ok(links.facebook.includes('facebook.com/sharer'));
  assert.ok(links.twitter.includes('twitter.com/intent/tweet'));
  assert.ok(links.telegram.includes('t.me/share/url'));
});

test('evaluateVoteSuspicion flags rapid bursts from the same token', () => {
  const now = Date.UTC(2026, 11, 24, 12, 0, 0);
  const recentVotes: VoteRecord[] = [1, 2, 3, 4].map((i) => ({
    id: `v-${i}`,
    contestantId: `entry-${i}`,
    timestamp: new Date(now - i * 4000).toISOString(),
    voterToken: 'tok-abc',
    source: 'direct',
    flagged: false,
  }));
  const res = evaluateVoteSuspicion(recentVotes, 'entry-5', 'tok-abc', now);
  assert.equal(res.flagged, true);
  assert.ok(res.reason);
});

test('mergeContestantsWithOpenSlots pads 6 demos to 15 slots and shrinks open slots as entries join', () => {
  const demoOnly = INITIAL_CONTESTANTS.filter((c) => !c.isOpenSlot);
  assert.equal(demoOnly.length, 6);

  const mergedInitial = mergeContestantsWithOpenSlots(demoOnly, 15);
  assert.equal(mergedInitial.length, 15);
  assert.equal(mergedInitial.filter((c) => !c.isOpenSlot).length, 6);
  assert.equal(mergedInitial.filter((c) => c.isOpenSlot).length, 9);
  assert.equal(mergedInitial[0].slotNumber, 1);
  assert.equal(mergedInitial[14].slotNumber, 15);

  const seventh = {
    ...demoOnly[0],
    id: 'luna-seattle',
    slotNumber: 7,
    name: 'Luna',
    isDemo: false,
  };
  const mergedWithSeven = mergeContestantsWithOpenSlots([...demoOnly, seventh], 15);
  assert.equal(mergedWithSeven.length, 15);
  assert.equal(mergedWithSeven.filter((c) => !c.isOpenSlot).length, 7);
  assert.equal(mergedWithSeven.filter((c) => c.isOpenSlot).length, 8);
  assert.equal(mergedWithSeven[6].id, 'luna-seattle');
});

test('computeScaledDimensions defaults to 600px max edge while preserving aspect ratio and avoiding upscale', () => {
  assert.deepEqual(computeScaledDimensions(1200, 900), { width: 600, height: 450 });
  assert.deepEqual(computeScaledDimensions(900, 1200), { width: 450, height: 600 });
  assert.deepEqual(computeScaledDimensions(480, 360), { width: 480, height: 360 });
  assert.deepEqual(computeScaledDimensions(0, 0), { width: 1, height: 1 });
});

test('getAdaptiveParticleCount lowers particles on mobile viewports (< 768px)', () => {
  assert.equal(getAdaptiveParticleCount(390), 90);
  assert.equal(getAdaptiveParticleCount(767), 90);
  assert.equal(getAdaptiveParticleCount(768), 220);
  assert.equal(getAdaptiveParticleCount(1440), 220);
});

test('formatVoteButtonLabel injects contestant name into EN and HI vote button templates', () => {
  assert.equal(formatVoteButtonLabel('👑 Vote {name}', 'Cooper'), '👑 Vote Cooper');
  assert.equal(formatVoteButtonLabel('✓ Voted for {name}', 'Cooper'), '✓ Voted for Cooper');
  assert.equal(formatVoteButtonLabel('👑 {name} को वोट दें', 'Chloe'), '👑 Chloe को वोट दें');
  assert.equal(formatVoteButtonLabel('✓ {name} को वोट दिया गया', 'Chloe'), '✓ Chloe को वोट दिया गया');
  assert.equal(formatVoteButtonLabel('👑 Vote {name}', '   '), '👑 Vote Contestant');
});

test('deterministic device fingerprint and vote_locks IDs remain stable across Incognito/sessions', async () => {
  const sampleSignals: DeviceFingerprintSignals = {
    canvasSignature: 'a1b2c3d4',
    webglVendor: 'Google Inc. (ANGLE)',
    webglRenderer: 'ANGLE (Apple, Apple M3 Pro, OpenGL 4.1)',
    webglVersion: 'WebGL 2.0',
    screenWidth: 1440,
    screenHeight: 900,
    colorDepth: 24,
    pixelDepth: 24,
    devicePixelRatio: 2,
    timezone: 'America/Los_Angeles',
    timezoneOffset: 480,
    language: 'en-US',
    languages: 'en-US,en',
    platform: 'MacIntel',
    hardwareConcurrency: 12,
    maxTouchPoints: 0,
  };

  const payloadA = serializeFingerprintSignals(sampleSignals);
  const payloadB = serializeFingerprintSignals({ ...sampleSignals });
  assert.equal(payloadA, payloadB);

  const hexA = await hashFingerprintPayload(payloadA);
  const hexB = await hashFingerprintPayload(payloadB);
  assert.equal(hexA, hexB);
  assert.equal(fallbackDeterministicHex(payloadA), fallbackDeterministicHex(payloadB));

  const deviceId = formatDeviceIdFromHex(hexA);
  assert.equal(isValidDeviceId(deviceId), true);
  assert.match(deviceId, /^dev_[a-z0-9]{28}$/);

  const lockId = buildVoteLockId('cooper-austin', deviceId);
  assert.equal(lockId, `cooper-austin_${deviceId}`);
  assert.match(lockId, /^[a-zA-Z0-9_-]+$/);
});

test('isContestantLockedForDevice blocks vote if local storage, Firestore lock, or cooldown exists', () => {
  assert.equal(isContestantLockedForDevice('cooper-austin', {}, {}, {}), false);
  assert.equal(isContestantLockedForDevice('cooper-austin', { 'cooper-austin': true }, {}, {}), true);
  assert.equal(isContestantLockedForDevice('cooper-austin', {}, { 'cooper-austin': true }, {}), true);
  assert.equal(
    isContestantLockedForDevice('cooper-austin', {}, {}, { 'cooper-austin': '2026-12-24T00:00:00Z' }),
    true,
  );
});

test('detectRegionLanguage auto-detects Hindi for India timezones/hi languages and respects manual overrides', () => {
  // India visitors without manual override -> Hindi ('hi')
  assert.equal(
    detectRegionLanguage({ savedLanguage: null, timeZone: 'Asia/Kolkata', navigatorLanguage: 'en-IN' }),
    'hi',
  );
  assert.equal(
    detectRegionLanguage({ savedLanguage: null, timeZone: 'Asia/Calcutta', navigatorLanguage: 'en-US' }),
    'hi',
  );
  assert.equal(
    detectRegionLanguage({ savedLanguage: null, timeZone: 'America/New_York', navigatorLanguage: 'hi-IN' }),
    'hi',
  );
  assert.equal(
    detectRegionLanguage({ savedLanguage: null, timeZone: '', navigatorLanguage: 'hi' }),
    'hi',
  );

  // Global visitors outside India without manual override -> English ('en')
  assert.equal(
    detectRegionLanguage({ savedLanguage: null, timeZone: 'America/Los_Angeles', navigatorLanguage: 'en-US' }),
    'en',
  );
  assert.equal(
    detectRegionLanguage({ savedLanguage: null, timeZone: 'Europe/London', navigatorLanguage: 'en-GB' }),
    'en',
  );

  // Explicit manual localStorage overrides always win
  assert.equal(
    detectRegionLanguage({ savedLanguage: 'en', timeZone: 'Asia/Kolkata', navigatorLanguage: 'hi-IN' }),
    'en',
  );
  assert.equal(
    detectRegionLanguage({ savedLanguage: 'hi', timeZone: 'America/Los_Angeles', navigatorLanguage: 'en-US' }),
    'hi',
  );
});

test('formatPrizeLabel returns ₹9,000 in Hindi and $100 USD in English', () => {
  assert.equal(formatPrizeLabel(100, 'hi'), '₹9,000');
  assert.equal(formatPrizeLabel(100, 'en'), '$100 USD');
  assert.equal(formatPrizeLabel(250, 'hi'), '₹22,500');
  assert.equal(formatPrizeLabel(250, 'en'), '$250 USD');
});

test('custom viral share messages match exact Hindi and English copy for WhatsApp, X, and Copy Link', () => {
  const shareUrl = buildShareUrl('cooper-austin', 'https://votevibelive.com', 'share');

  const hiMsg = buildFullShareText(translations.hi.votingModal.shareMessageTemplate, shareUrl);
  assert.equal(
    hiMsg,
    `भाई यार एक वोट दे दे, तेरे एक वोट से मैं ₹9,000 जीत सकता हूँ भाई 🙏 अभी वोट करें: ${shareUrl}`,
  );
  const hiLinks = buildSocialShareLinks(shareUrl, translations.hi.votingModal.shareMessageTemplate);
  assert.equal(hiLinks.whatsapp, `https://wa.me/?text=${encodeURIComponent(hiMsg)}`);
  assert.equal(hiLinks.twitter, `https://twitter.com/intent/tweet?text=${encodeURIComponent(hiMsg)}`);

  const enMsg = buildFullShareText(translations.en.votingModal.shareMessageTemplate, shareUrl);
  assert.equal(
    enMsg,
    `Need a quick favor—drop a vote for me so I can maybe bag this $100 🙏 Vote here: ${shareUrl}`,
  );
  const enLinks = buildSocialShareLinks(shareUrl, translations.en.votingModal.shareMessageTemplate);
  assert.equal(enLinks.whatsapp, `https://wa.me/?text=${encodeURIComponent(enMsg)}`);
  assert.equal(enLinks.twitter, `https://twitter.com/intent/tweet?text=${encodeURIComponent(enMsg)}`);
});

test('Adsterra active slots map to exact unit keys/dimensions while remaining 7 slots stay preview', () => {
  const top = getAdsterraUnitSpec('ad-top');
  assert.equal(top?.kind, 'atOptions');
  if (top?.kind === 'atOptions') {
    assert.equal(top.key, 'b19a1effe01b0284cd4ee08db74ff0d8');
    assert.equal(top.width, 320);
    assert.equal(top.height, 50);
    assert.equal(top.scriptSrc, 'https://bicea.org/22/b19a1effe01b0284cd4ee08db74ff0d8');
  }

  const voteTop = getAdsterraUnitSpec('ad-vote-top');
  assert.equal(voteTop?.kind, 'atOptions');
  if (voteTop?.kind === 'atOptions') {
    assert.equal(voteTop.key, 'b19a1effe01b0284cd4ee08db74ff0d8');
    assert.equal(voteTop.width, 320);
    assert.equal(voteTop.height, 50);
  }

  const voteMiddle = getAdsterraUnitSpec('ad-vote-middle');
  assert.equal(voteMiddle?.kind, 'native');
  if (voteMiddle?.kind === 'native') {
    assert.equal(voteMiddle.key, '2c5c84d408c760dad90ec029421835bd');
    assert.equal(voteMiddle.containerId, 'container-2c5c84d408c760dad90ec029421835bd');
    assert.equal(voteMiddle.scriptSrc, 'https://bicea.org/21/2c5c84d408c760dad90ec029421835bd');
  }

  const middle = getAdsterraUnitSpec('ad-middle');
  assert.equal(middle?.kind, 'atOptions');
  if (middle?.kind === 'atOptions') {
    assert.equal(middle.key, '438efdd749e0c3e6b7641d9fc5c7ca35');
    assert.equal(middle.width, 300);
    assert.equal(middle.height, 250);
    assert.equal(middle.scriptSrc, 'https://bicea.org/22/438efdd749e0c3e6b7641d9fc5c7ca35');
  }

  // Remaining 7 slots stay preview/null until configured
  for (const id of ['ad-prize', 'ad-category', 'ad-leaderboard', 'ad-rising', 'ad-how', 'ad-bottom', 'ad-footer'] as const) {
    assert.equal(getAdsterraUnitSpec(id), null);
  }

  // Saved empty preview defaults upgrade to Adsterra while explicit disabled/adsense stays respected
  const merged = mergeAdSlotConfigs(DEFAULT_AD_SLOTS, [
    { id: 'ad-top', network: 'preview', unitId: '', enabled: true },
    { id: 'ad-middle', network: 'disabled', unitId: '', enabled: false },
    { id: 'ad-prize', network: 'adsense', unitId: 'ca-pub-test', enabled: true },
  ]);
  assert.equal(merged.find((s) => s.id === 'ad-top')?.network, 'adsterra');
  assert.equal(merged.find((s) => s.id === 'ad-middle')?.network, 'disabled');
  assert.equal(merged.find((s) => s.id === 'ad-prize')?.network, 'adsense');
});



