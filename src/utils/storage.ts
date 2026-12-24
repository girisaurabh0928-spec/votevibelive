import { createInitialAppState, DEFAULT_AD_SLOTS, DEFAULT_SETTINGS } from '../data/seedData';
import type { AppState, Language } from '../types';

const STATE_KEY = 'votevibelive_state_v1';
const LANG_KEY = 'votevibelive_lang_v1';

export function loadLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    return saved === 'hi' ? 'hi' : 'en';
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
    return {
      version: 1,
      contestants: parsed.contestants,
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
    return false;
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
 * Compresses an uploaded image File into a compact JPEG data URL suitable for localStorage preview.
 */
export async function compressImageToDataUrl(file: File, maxDimension = 720, quality = 0.78): Promise<string> {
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
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('CANVAS_FAILED'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
