import { createInitialAppState, DEFAULT_AD_SLOTS, DEFAULT_SETTINGS } from '../data/seedData';
import type { AppState, Language } from '../types';
import { computeScaledDimensions, detectRegionLanguage } from './votingLogic';

const STATE_KEY = 'votevibelive_state_v1';
const LANG_KEY = 'votevibelive_lang_v1';

export function loadLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    let timeZone = '';
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      timeZone = '';
    }
    const navigatorLanguage = typeof navigator !== 'undefined' ? navigator.language || '' : '';
    return detectRegionLanguage({ savedLanguage: saved, timeZone, navigatorLanguage });
  } catch {
    return 'en';
  }
}

export function saveLanguage(lang: Language): void {
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.contestants) || parsed.contestants.length === 0) {
      return createInitialAppState();
    }
    const base = createInitialAppState();
    const cleanedContestants = parsed.contestants.filter((c) => !c.isOpenSlot);
    return {
      version: 1,
      contestants: cleanedContestants.length > 0 ? cleanedContestants : base.contestants,
      votes: Array.isArray(parsed.votes) ? parsed.votes.slice(0, 300) : [],
      referralVisits: Array.isArray(parsed.referralVisits) ? parsed.referralVisits.slice(0, 300) : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      adSlots:
        Array.isArray(parsed.adSlots) && parsed.adSlots.length === DEFAULT_AD_SLOTS.length
          ? parsed.adSlots
          : DEFAULT_AD_SLOTS,
      adminSecurity: parsed.adminSecurity ?? base.adminSecurity,
      lastVotedByContestant: parsed.lastVotedByContestant ?? {},
      voterToken: typeof parsed.voterToken === 'string' && parsed.voterToken ? parsed.voterToken : base.voterToken,
    };
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppState): boolean {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
    return true;
  } catch {
    // Quota fallback: keep slim contestant metadata cached so returning visitors still paint in 0ms
    try {
      const slimState: AppState = {
        ...state,
        votes: state.votes.slice(0, 60),
        referralVisits: state.referralVisits.slice(0, 60),
        contestants: state.contestants.map((c) =>
          c.photoUrl && c.photoUrl.startsWith('data:') && c.photoUrl.length > 80_000
            ? { ...c, photoUrl: null }
            : c,
        ),
      };
      window.localStorage.setItem(STATE_KEY, JSON.stringify(slimState));
      return true;
    } catch {
      return false;
    }
  }
}

export function clearAppState(): AppState {
  const fresh = createInitialAppState();
  try {
    window.localStorage.removeItem(STATE_KEY);
  } catch {
    // Ignore
  }
  return fresh;
}

/**
 * Compresses an uploaded image File on an offscreen HTML5 Canvas to max 600px
 * in WebP (0.72 quality), automatically falling back to JPEG (0.72 quality) when unsupported.
 */
export async function compressImageToDataUrl(file: File, maxDimension = 600, quality = 0.72): Promise<string> {
  if (file.size > 6 * 1024 * 1024) {
    throw new Error('FILE_TOO_LARGE');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('DECODE_FAILED'));
      img.onload = () => {
        const { width, height } = computeScaledDimensions(img.width, img.height, maxDimension);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('CANVAS_FAILED'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        const webpDataUrl = canvas.toDataURL('image/webp', quality);
        if (webpDataUrl.startsWith('data:image/webp')) {
          resolve(webpDataUrl);
          return;
        }
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
