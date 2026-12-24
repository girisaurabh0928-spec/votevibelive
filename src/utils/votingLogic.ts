import type { CategoryId, Contestant, EntrySubmissionInput, Language, VoteRecord } from '../types';

export interface RankedContestant extends Contestant {
  rank: number;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  ended: boolean;
}

export interface ValidationErrors {
  name?: string;
  city?: string;
  bio?: string;
  photoDataUrl?: string;
}

/**
 * Accepts only safe http/https URLs, root-relative app asset paths, or raster image data URLs.
 */
export function isSafeImageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension = 600,
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const safeMax = Math.max(1, Math.round(maxDimension));
  const scale = Math.min(1, safeMax / Math.max(safeW, safeH));
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

export function getAdaptiveParticleCount(viewportWidth: number): number {
  return viewportWidth < 768 ? 90 : 220;
}

export const POINTS_PER_VOTE = 100;
export const STARTING_VOTE_POINTS = 100;
export const REAL_ENTRIES_HIDE_DEMO_THRESHOLD = 3;

/**
 * Counts real user-submitted approved photo entries (non-demo, non-open-slot).
 */
export function countRealUserEntries(contestants: Contestant[]): number {
  return contestants.filter(
    (c) => !c.isDemo && !c.isOpenSlot && c.status === 'approved' && Boolean(c.photoUrl),
  ).length;
}

/**
 * Returns true once at least 3 real user photos have been submitted, so DEMO entries auto-hide publicly.
 */
export function shouldHideDemoEntries(contestants: Contestant[]): boolean {
  return countRealUserEntries(contestants) >= REAL_ENTRIES_HIDE_DEMO_THRESHOLD;
}

/**
 * Filters out DEMO entries on public views once enough real user entries exist.
 */
export function getEffectiveContestants(contestants: Contestant[]): Contestant[] {
  if (shouldHideDemoEntries(contestants)) {
    return contestants.filter((c) => !c.isDemo);
  }
  return contestants;
}

/**
 * Computes deterministic 1-indexed standings across active (approved, non-open) contestants
 * strictly sorted by Vote Points (`votes`) descending.
 */
export function rankContestants(contestants: Contestant[]): RankedContestant[] {
  const active = contestants
    .filter((c) => c.status === 'approved' && !c.isOpenSlot)
    .slice()
    .sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      if (b.referrals !== a.referrals) return b.referrals - a.referrals;
      return a.slotNumber - b.slotNumber;
    });

  return active.map((c, idx) => ({
    ...c,
    rank: idx + 1,
  }));
}

const OPEN_SLOT_CATEGORIES: Array<Exclude<CategoryId, 'all'>> = [
  'cutest-pets',
  'best-creators',
  'streetwear',
  'photography',
  'gaming',
  'talent',
  'cutest-pets',
  'photography',
  'talent',
];

const OPEN_SLOT_TONES: Array<Contestant['accentTone']> = ['gold', 'violet', 'blue'];

/**
 * Merges real/demo Firestore contestants with non-persisted open showcase slots
 * so the grid always displays at least `targetSlots` (default 15) cards without
 * storing empty placeholder records in Cloud Firestore.
 */
export function mergeContestantsWithOpenSlots(
  firestoreContestants: Contestant[],
  targetSlots = 15,
): Contestant[] {
  const realEntries = firestoreContestants
    .filter((c) => !c.isOpenSlot)
    .slice()
    .sort((a, b) => a.slotNumber - b.slotNumber);

  const usedSlots = new Set<number>(realEntries.map((c) => c.slotNumber));
  const openSlots: Contestant[] = [];
  const needed = Math.max(0, targetSlots - realEntries.length);
  let candidateSlot = 1;
  let openIndex = 0;

  while (openSlots.length < needed) {
    if (!usedSlots.has(candidateSlot)) {
      const cat = OPEN_SLOT_CATEGORIES[openIndex % OPEN_SLOT_CATEGORIES.length];
      const tone = OPEN_SLOT_TONES[(candidateSlot - 1) % OPEN_SLOT_TONES.length];
      openSlots.push({
        id: `open-slot-${candidateSlot}`,
        slotNumber: candidateSlot,
        name: `Open Slot #${String(candidateSlot).padStart(2, '0')}`,
        city: 'Global Entry',
        category: cat,
        bio: 'Claim this free showcase slot and invite your community to vote.',
        photoUrl: null,
        votes: 0,
        recentVotes: 0,
        referrals: 0,
        shares: 0,
        status: 'approved',
        isDemo: false,
        isOpenSlot: true,
        createdAt: new Date(0).toISOString(),
        suspiciousCount: 0,
        accentTone: tone,
      });
      usedSlots.add(candidateSlot);
      openIndex += 1;
    }
    candidateSlot += 1;
  }

  return [...realEntries, ...openSlots].sort((a, b) => a.slotNumber - b.slotNumber);
}

/**
 * Returns Rank #4+ contestants strictly ordered by Vote Points (`votes`) descending
 * so Top 3 occupy the Podium and Rank #4+ populate Rising Contenders.
 */
export function getRisingContenders(contestants: Contestant[], limit?: number): RankedContestant[] {
  const beyondPodium = rankContestants(contestants).slice(3);
  return typeof limit === 'number' && limit > 0 ? beyondPodium.slice(0, limit) : beyondPodium;
}

export function filterContestants(
  contestants: Contestant[],
  category: CategoryId,
  searchQuery: string,
  includeHidden = false,
): Contestant[] {
  const q = searchQuery.trim().toLowerCase();
  return contestants
    .filter((c) => {
      if (!includeHidden && c.status !== 'approved') return false;
      if (category !== 'all' && c.category !== category) return false;
      if (q) {
        const haystack = `${c.name} ${c.city} ${c.bio} ${c.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .slice()
    .sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      if (b.referrals !== a.referrals) return b.referrals - a.referrals;
      return a.slotNumber - b.slotNumber;
    });
}

export function computeCountdown(endDateIso: string, nowMs = Date.now()): CountdownParts {
  const targetMs = Date.parse(endDateIso);
  if (!Number.isFinite(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: true };
  }
  const diff = Math.max(0, targetMs - nowMs);
  if (diff === 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, ended: false };
}

export function canCastVote(
  contestantId: string,
  lastVotedByContestant: Record<string, string>,
  cooldownHours: number,
  nowMs = Date.now(),
): { allowed: boolean; remainingMinutes: number } {
  const lastIso = lastVotedByContestant[contestantId];
  if (!lastIso) return { allowed: true, remainingMinutes: 0 };
  const lastMs = Date.parse(lastIso);
  if (!Number.isFinite(lastMs)) return { allowed: true, remainingMinutes: 0 };
  const cooldownMs = Math.max(0, cooldownHours) * 3600 * 1000;
  const elapsed = nowMs - lastMs;
  if (elapsed >= cooldownMs) return { allowed: true, remainingMinutes: 0 };
  return {
    allowed: false,
    remainingMinutes: Math.max(1, Math.ceil((cooldownMs - elapsed) / 60000)),
  };
}

export function validateEntryInput(input: EntrySubmissionInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const name = input.name.trim();
  const city = (input.city ?? '').trim();
  const bio = (input.bio ?? '').trim();

  if (name.length < 2 || name.length > 40) {
    errors.name = 'name';
  }
  if (city.length > 0 && city.length > 45) {
    errors.city = 'city';
  }
  if (bio.length > 0 && bio.length > 180) {
    errors.bio = 'bio';
  }
  if (input.photoDataUrl && !isSafeImageUrl(input.photoDataUrl)) {
    errors.photoDataUrl = 'photo';
  }
  return errors;
}

export function slugifyContestantId(name: string, slotNumber: number): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  return `${clean || 'entry'}-${slotNumber}-${Date.now().toString(36).slice(-4)}`;
}

export function buildShareUrl(contestantId: string, origin?: string, refTag?: string): string {
  const base = origin && origin.startsWith('http') ? origin : 'https://votevibelive.com';
  const url = new URL('/', base);
  url.searchParams.set('id', contestantId);
  if (refTag) {
    url.searchParams.set('ref', refTag.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24));
  }
  return url.toString();
}

export function formatShareMessage(
  template: string,
  contestant: Contestant,
  categoryLabel: string,
): string {
  return template
    .replace('{name}', contestant.name)
    .replace('{city}', contestant.city)
    .replace('{category}', categoryLabel);
}

export function formatVoteButtonLabel(template: string, contestantName: string): string {
  return template.replace('{name}', contestantName.trim() || 'Contestant');
}

export function buildFullShareText(message: string, shareUrl: string): string {
  const cleanMsg = message.trim();
  if (cleanMsg.includes('{url}')) {
    return cleanMsg.replace('{url}', shareUrl);
  }
  return `${cleanMsg} ${shareUrl}`;
}

export function buildSocialShareLinks(shareUrl: string, message: string) {
  const fullText = buildFullShareText(message, shareUrl);
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(fullText);
  return {
    whatsapp: `https://wa.me/?text=${encodedText}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodeURIComponent(message)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodedText}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(message)}`,
  };
}

/**
 * Checks whether a new vote arrives inside an unusually rapid burst window for preview review.
 */
export function evaluateVoteSuspicion(
  recentVotes: VoteRecord[],
  contestantId: string,
  voterToken: string,
  nowMs = Date.now(),
): { flagged: boolean; reason?: string } {
  const windowMs = 60 * 1000;
  const burst = recentVotes.filter((v) => {
    const t = Date.parse(v.timestamp);
    return Number.isFinite(t) && nowMs - t < windowMs && v.voterToken === voterToken;
  });
  if (burst.length >= 4) {
    return { flagged: true, reason: '4+ rapid votes from same browser token within 60s' };
  }
  const sameEntryRecent = burst.filter((v) => v.contestantId === contestantId);
  if (sameEntryRecent.length >= 2) {
    return { flagged: true, reason: 'Duplicate entry attempt within 60s window' };
  }
  return { flagged: false };
}

export function formatVoteCount(count: number, lang: Language): string {
  return new Intl.NumberFormat(lang === 'hi' ? 'hi-IN' : 'en-US').format(count);
}

export function formatDisplayDate(iso: string, lang: Language): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '—';
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(ms));
}

export async function hashPasscode(passcode: string): Promise<string> {
  const data = new TextEncoder().encode(`votevibelive-salt-v1:${passcode}`);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic non-crypto hash strictly for environments lacking SubtleCrypto
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = Math.imul(h, 16777619);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}

export interface RegionLanguageInput {
  savedLanguage?: string | null;
  timeZone?: string | null;
  navigatorLanguage?: string | null;
}

/**
 * Resolves initial UI language without external IP APIs:
 * 1) Honors any explicit manual override saved in localStorage ('en' | 'hi').
 * 2) Otherwise defaults to 'hi' if timezone is Asia/Kolkata or Asia/Calcutta, or browser language starts with 'hi'.
 * 3) Otherwise defaults to 'en'.
 */
export function detectRegionLanguage({
  savedLanguage,
  timeZone,
  navigatorLanguage,
}: RegionLanguageInput): Language {
  if (savedLanguage === 'hi' || savedLanguage === 'en') {
    return savedLanguage;
  }

  const normalizedTz = (timeZone ?? '').trim().toLowerCase();
  if (normalizedTz === 'asia/kolkata' || normalizedTz === 'asia/calcutta') {
    return 'hi';
  }

  const normalizedLang = (navigatorLanguage ?? '').trim().toLowerCase();
  if (normalizedLang.startsWith('hi')) {
    return 'hi';
  }

  return 'en';
}

export const INR_PER_USD = 90;

/**
 * Formats the championship prize amount for the active language:
 * - Hindi ('hi'): ₹9,000 (for default $100 USD, formatted with Indian grouping)
 * - English ('en'): $100 USD
 */
export function formatPrizeLabel(prizeAmountUsd: number, lang: Language): string {
  const safeUsd = Math.max(1, Math.round(prizeAmountUsd || 100));
  if (lang === 'hi') {
    const inr = Math.round(safeUsd * INR_PER_USD);
    return `₹${new Intl.NumberFormat('en-IN').format(inr)}`;
  }
  return `$${new Intl.NumberFormat('en-US').format(safeUsd)} USD`;
}

