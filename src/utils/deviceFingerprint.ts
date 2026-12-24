import {
  buildVoteLockId,
  type DeviceFingerprintSignals,
  fallbackDeterministicHex,
  formatDeviceIdFromHex,
  hashFingerprintPayload,
  isValidDeviceId,
  serializeFingerprintSignals,
} from './antiCheat';

const LS_DEVICE_ID_KEY = 'votevibelive_device_id_v1';
const LS_VOTE_LOCKS_KEY = 'votevibelive_vote_locks_v1';
const IDB_DB_NAME = 'votevibelive_anticheat_v1';
const IDB_DB_VERSION = 1;
const IDB_STORE_IDENTITY = 'device_identity';
const IDB_STORE_LOCKS = 'vote_locks';
const IDB_DEVICE_RECORD_KEY = 'primary_device_id';

let memoryDeviceId: string | null = null;
let pendingDeviceIdPromise: Promise<string> | null = null;

function collectCanvasSignature(): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 260;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'no-2d';

    ctx.textBaseline = 'top';
    const grad = ctx.createLinearGradient(0, 0, 260, 64);
    grad.addColorStop(0, '#1e1b4b');
    grad.addColorStop(0.5, '#fbbf24');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 260, 64);

    ctx.fillStyle = 'rgba(139, 92, 246, 0.72)';
    ctx.beginPath();
    ctx.arc(46, 32, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillStyle = '#fef3c7';
    ctx.fillText('VoteVibeLive#3D!90', 14, 14);

    ctx.font = '12px monospace';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('canvas-fp-v1', 16, 38);

    const dataUrl = canvas.toDataURL('image/png');
    return fallbackDeterministicHex(dataUrl);
  } catch {
    return 'canvas-blocked';
  }
}

function collectWebGLSignals(): {
  vendor: string;
  renderer: string;
  version: string;
} {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      return { vendor: 'no-webgl', renderer: 'no-webgl', version: 'no-webgl' };
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const vendor = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || '')
      : String(gl.getParameter(gl.VENDOR) || '');
    const renderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const version = [
      gl.getParameter(gl.VERSION),
      gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
      gl.getParameter(gl.MAX_TEXTURE_SIZE),
    ]
      .map((v) => String(v || ''))
      .join('|');

    // Release temporary WebGL context immediately to avoid hitting browser context limits
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    return { vendor, renderer, version };
  } catch {
    return { vendor: 'webgl-blocked', renderer: 'webgl-blocked', version: 'webgl-blocked' };
  }
}

export function collectBrowserFingerprintSignals(): DeviceFingerprintSignals {
  const webgl = collectWebGLSignals();
  let timezone = 'UTC';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    timezone = 'UTC';
  }

  return {
    canvasSignature: collectCanvasSignature(),
    webglVendor: webgl.vendor,
    webglRenderer: webgl.renderer,
    webglVersion: webgl.version,
    screenWidth: typeof screen !== 'undefined' ? screen.width : 0,
    screenHeight: typeof screen !== 'undefined' ? screen.height : 0,
    colorDepth: typeof screen !== 'undefined' ? screen.colorDepth : 24,
    pixelDepth: typeof screen !== 'undefined' ? screen.pixelDepth : 24,
    devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    timezone,
    timezoneOffset: new Date().getTimezoneOffset(),
    language: typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US',
    languages:
      typeof navigator !== 'undefined' && Array.isArray(navigator.languages)
        ? navigator.languages.join(',')
        : '',
    platform: typeof navigator !== 'undefined' ? navigator.platform || '' : '',
    hardwareConcurrency:
      typeof navigator !== 'undefined' ? Number(navigator.hardwareConcurrency || 0) : 0,
    maxTouchPoints: typeof navigator !== 'undefined' ? Number(navigator.maxTouchPoints || 0) : 0,
  };
}

function openAntiCheatDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_DB_NAME, IDB_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE_IDENTITY)) {
          db.createObjectStore(IDB_STORE_IDENTITY);
        }
        if (!db.objectStoreNames.contains(IDB_STORE_LOCKS)) {
          db.createObjectStore(IDB_STORE_LOCKS, { keyPath: 'lockId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readIdbDeviceId(): Promise<string | null> {
  const db = await openAntiCheatDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_IDENTITY, 'readonly');
      const req = tx.objectStore(IDB_STORE_IDENTITY).get(IDB_DEVICE_RECORD_KEY);
      req.onsuccess = () => {
        const val = req.result;
        resolve(isValidDeviceId(val) ? val : null);
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function writeIdbDeviceId(deviceId: string): Promise<void> {
  const db = await openAntiCheatDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_IDENTITY, 'readwrite');
      tx.objectStore(IDB_STORE_IDENTITY).put(deviceId, IDB_DEVICE_RECORD_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export function readLocalStorageDeviceId(): string | null {
  try {
    const val = window.localStorage.getItem(LS_DEVICE_ID_KEY);
    return isValidDeviceId(val) ? val : null;
  } catch {
    return null;
  }
}

function writeLocalStorageDeviceId(deviceId: string): void {
  try {
    window.localStorage.setItem(LS_DEVICE_ID_KEY, deviceId);
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedDeviceIdSync(): string | null {
  if (memoryDeviceId) return memoryDeviceId;
  const fromLs = readLocalStorageDeviceId();
  if (fromLs) {
    memoryDeviceId = fromLs;
    return fromLs;
  }
  return null;
}

/**
 * Resolves the persistent deterministic device fingerprint ID and mirrors it
 * across memory, localStorage, and IndexedDB.
 */
export async function resolvePersistentDeviceId(): Promise<string> {
  if (memoryDeviceId) return memoryDeviceId;
  if (pendingDeviceIdPromise) return pendingDeviceIdPromise;

  pendingDeviceIdPromise = (async () => {
    const fromLs = readLocalStorageDeviceId();
    const fromIdb = await readIdbDeviceId();

    const signals = collectBrowserFingerprintSignals();
    const payload = serializeFingerprintSignals(signals);
    const hex = await hashFingerprintPayload(payload);
    const computed = formatDeviceIdFromHex(hex);

    // Keep stored normal-browser ID if it matches or restores cleared sibling storage;
    // in Incognito or fresh storage both are empty so computed deterministic ID is identical.
    const resolved = fromLs || fromIdb || computed;
    memoryDeviceId = resolved;

    if (fromLs !== resolved) {
      writeLocalStorageDeviceId(resolved);
    }
    if (fromIdb !== resolved) {
      await writeIdbDeviceId(resolved);
    }
    return resolved;
  })();

  try {
    return await pendingDeviceIdPromise;
  } finally {
    pendingDeviceIdPromise = null;
  }
}

export function readLocalVoteLocksSync(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(LS_VOTE_LOCKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value === true) clean[key] = true;
    }
    return clean;
  } catch {
    return {};
  }
}

export async function readIndexedDbVoteLocks(): Promise<Record<string, boolean>> {
  const db = await openAntiCheatDb();
  if (!db) return {};
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_LOCKS, 'readonly');
      const req = tx.objectStore(IDB_STORE_LOCKS).getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        const locks: Record<string, boolean> = {};
        for (const row of rows) {
          if (row && typeof row.contestantId === 'string') {
            locks[row.contestantId] = true;
          }
        }
        resolve(locks);
      };
      req.onerror = () => resolve({});
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      resolve({});
    }
  });
}

export async function persistLocalVoteLock(contestantId: string, deviceId: string): Promise<void> {
  const current = readLocalVoteLocksSync();
  if (!current[contestantId]) {
    try {
      window.localStorage.setItem(
        LS_VOTE_LOCKS_KEY,
        JSON.stringify({ ...current, [contestantId]: true }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  const db = await openAntiCheatDb();
  if (!db) return;
  const lockId = buildVoteLockId(contestantId, deviceId);
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_LOCKS, 'readwrite');
      tx.objectStore(IDB_STORE_LOCKS).put({
        lockId,
        contestantId,
        deviceId,
        createdAt: new Date().toISOString(),
      });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function clearLocalVoteLocks(): Promise<void> {
  try {
    window.localStorage.removeItem(LS_VOTE_LOCKS_KEY);
  } catch {
    // Ignore
  }
  const db = await openAntiCheatDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_LOCKS, 'readwrite');
      tx.objectStore(IDB_STORE_LOCKS).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
