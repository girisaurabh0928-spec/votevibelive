import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_CONTESTANTS } from '../data/seedData';
import type { VoteRecord } from '../types';
import {
  buildShareUrl,
  buildSocialShareLinks,
  canCastVote,
  computeCountdown,
  evaluateVoteSuspicion,
  filterContestants,
  getRisingContenders,
  isSafeImageUrl,
  mergeContestantsWithOpenSlots,
  rankContestants,
  validateEntryInput,
} from './votingLogic';

test('rankContestants orders active non-open entries by votes descending', () => {
  const ranked = rankContestants(INITIAL_CONTESTANTS);
  assert.equal(ranked.length, 6);
  assert.equal(ranked[0].name, 'Cooper');
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[1].name, 'Chloe');
  assert.equal(ranked[1].rank, 2);
  assert.equal(ranked[2].name, 'Milo');
  assert.equal(ranked[2].rank, 3);
  assert.ok(ranked.every((c) => !c.isOpenSlot));
});

test('getRisingContenders ranks by recent momentum plus referrals', () => {
  const rising = getRisingContenders(INITIAL_CONTESTANTS, 3);
  assert.equal(rising.length, 3);
  // Chloe: 78*2 + 108 = 264, Liam: 82*2 + 95 = 259, Sienna: 69*2 + 83 = 221
  assert.equal(rising[0].name, 'Chloe');
  assert.equal(rising[1].name, 'Liam');
  assert.equal(rising[2].name, 'Sienna');
});

test('filterContestants filters by category and search query', () => {
  const pets = filterContestants(INITIAL_CONTESTANTS, 'cutest-pets', '');
  assert.ok(pets.length >= 2);
  assert.ok(pets.every((c) => c.category === 'cutest-pets'));

  const brooklyn = filterContestants(INITIAL_CONTESTANTS, 'all', 'brooklyn');
  assert.equal(brooklyn.length, 1);
  assert.equal(brooklyn[0].name, 'Milo');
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

test('validateEntryInput accepts valid submission and rejects invalid or unsafe inputs', () => {
  const good = validateEntryInput({
    name: 'Luna',
    city: 'Seattle, WA',
    category: 'cutest-pets',
    bio: 'Playful husky puppy posing under golden twilight studio lights.',
    photoDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
  });
  assert.deepEqual(good, {});

  const bad = validateEntryInput({
    name: 'A',
    city: '',
    category: 'gaming',
    bio: 'short',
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
