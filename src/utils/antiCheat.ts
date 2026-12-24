export interface DeviceFingerprintSignals {
  canvasSignature: string;
  webglVendor: string;
  webglRenderer: string;
  webglVersion: string;
  screenWidth: number;
  screenHeight: number;
  colorDepth: number;
  pixelDepth: number;
  devicePixelRatio: number;
  timezone: string;
  timezoneOffset: number;
  language: string;
  languages: string;
  platform: string;
  hardwareConcurrency: number;
  maxTouchPoints: number;
}

export const VOTE_ALREADY_LOCKED_ERROR = 'VOTE_ALREADY_LOCKED';
const VALID_DEVICE_ID_PATTERN = /^dev_[a-zA-Z0-9_-]{8,64}$/;

/**
 * Serializes stable hardware and browser signals into a deterministic payload string.
 * Intentionally excludes mutable window dimensions, timestamps, or random tokens so
 * normal tabs and Incognito sessions on the same device yield the exact same payload.
 */
export function serializeFingerprintSignals(signals: DeviceFingerprintSignals): string {
  return [
    `cv:${signals.canvasSignature.trim()}`,
    `wv:${signals.webglVendor.trim()}`,
    `wr:${signals.webglRenderer.trim()}`,
    `wver:${signals.webglVersion.trim()}`,
    `scr:${Math.round(signals.screenWidth)}x${Math.round(signals.screenHeight)}`,
    `cd:${Math.round(signals.colorDepth)}:${Math.round(signals.pixelDepth)}`,
    `dpr:${Number.isFinite(signals.devicePixelRatio) ? signals.devicePixelRatio.toFixed(2) : '1.00'}`,
    `tz:${signals.timezone.trim()}:${Math.round(signals.timezoneOffset)}`,
    `lang:${signals.language.trim()}|${signals.languages.trim()}`,
    `plat:${signals.platform.trim()}`,
    `hc:${Math.round(signals.hardwareConcurrency || 0)}`,
    `tp:${Math.round(signals.maxTouchPoints || 0)}`,
  ].join('||');
}

/**
 * Deterministic 128-bit hex hash fallback using dual seeded FNV-1a passes
 * when SubtleCrypto is unavailable (e.g. non-secure origins or Node environments).
 */
export function fallbackDeterministicHex(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  let h3 = 0x85ebca6b;
  let h4 = 0xc2b2ae35;

  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);

    h2 ^= code + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);

    h3 ^= (code << 3) ^ (i >>> 1);
    h3 = Math.imul(h3, 0xc2b2ae35);

    h4 ^= code ^ 0x55;
    h4 = Math.imul(h4, 0x27d4eb2f);
  }

  return [h1, h2, h3, h4]
    .map((n) => (n >>> 0).toString(16).padStart(8, '0'))
    .join('');
}

export async function hashFingerprintPayload(payload: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    try {
      const encoded = new TextEncoder().encode(payload);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return fallbackDeterministicHex(payload);
    }
  }
  return fallbackDeterministicHex(payload);
}

export function formatDeviceIdFromHex(hexHash: string): string {
  const cleanHex = hexHash.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 28);
  return `dev_${cleanHex || 'fallback0000'}`;
}

export function isValidDeviceId(value: string | null | undefined): value is string {
  return typeof value === 'string' && VALID_DEVICE_ID_PATTERN.test(value);
}

/**
 * Builds the canonical Firestore lock document ID at `vote_locks/${contestantId}_${deviceId}`.
 */
export function buildVoteLockId(contestantId: string, deviceId: string): string {
  const cleanContestant = contestantId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 88) || 'contestant';
  const cleanDevice = deviceId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 38) || 'device';
  return `${cleanContestant}_${cleanDevice}`;
}

export function isContestantLockedForDevice(
  contestantId: string,
  localLocks: Record<string, boolean>,
  firestoreLocks: Record<string, boolean>,
  lastVotedByContestant: Record<string, string>,
): boolean {
  return Boolean(
    localLocks[contestantId] ||
      firestoreLocks[contestantId] ||
      lastVotedByContestant[contestantId],
  );
}
