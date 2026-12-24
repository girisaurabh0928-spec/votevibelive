import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadString } from 'firebase/storage';
import { DEFAULT_AD_SLOTS, DEFAULT_SETTINGS, INITIAL_CONTESTANTS } from '../data/seedData';
import { db, handleFirestoreError, OperationType, storage } from '../firebase';
import type {
  AdSlotConfig,
  CompetitionSettings,
  Contestant,
  ReferralVisit,
  VoteRecord,
} from '../types';
import { buildVoteLockId, VOTE_ALREADY_LOCKED_ERROR } from './antiCheat';
import { POINTS_PER_VOTE } from './votingLogic';

export const COLLECTIONS = {
  contestants: 'contestants',
  votes: 'votes',
  voteLocks: 'vote_locks',
  referrals: 'referrals',
  config: 'config',
} as const;

const SEED_DOCS = INITIAL_CONTESTANTS.filter((c) => !c.isOpenSlot && c.isDemo);

let seedAttempted = false;

export function resetSeedGuard() {
  seedAttempted = false;
}

export async function seedDemoContestantsIfEmpty(): Promise<boolean> {
  if (seedAttempted) return false;
  seedAttempted = true;
  try {
    const batch = writeBatch(db);
    for (const demo of SEED_DOCS) {
      batch.set(doc(db, COLLECTIONS.contestants, demo.id), demo);
    }
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTIONS.contestants);
    return false;
  }
}

export function subscribeContestants(
  onData: (contestants: Contestant[]) => void,
  onError: (message: string) => void,
): () => void {
  const q = query(
    collection(db, COLLECTIONS.contestants),
    orderBy('votes', 'desc'),
    limit(60),
  );
  return onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty) {
        if (!seedAttempted) {
          const seeded = await seedDemoContestantsIfEmpty();
          if (seeded) return; // Next snapshot push will deliver the 6 seeded entries
        }
        onData(SEED_DOCS);
        return;
      }
      const list: Contestant[] = snapshot.docs.map((snap) => {
        const data = snap.data() as Partial<Contestant>;
        return {
          id: snap.id,
          slotNumber: Number(data.slotNumber) || 1,
          name: String(data.name || 'Entry'),
          city: String(data.city || 'Global'),
          category: (data.category as Contestant['category']) || 'talent',
          bio: String(data.bio || ''),
          photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : null,
          votes: Number(data.votes) || 0,
          recentVotes: Number(data.recentVotes) || 0,
          referrals: Number(data.referrals) || 0,
          shares: Number(data.shares) || 0,
          status: (data.status as Contestant['status']) || 'approved',
          isDemo: Boolean(data.isDemo),
          isOpenSlot: Boolean(data.isOpenSlot),
          createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
          suspiciousCount: Number(data.suspiciousCount) || 0,
          accentTone: (data.accentTone as Contestant['accentTone']) || 'gold',
        };
      });
      onData(list);
    },
    (error) => {
      const info = handleFirestoreError(error, OperationType.LIST, COLLECTIONS.contestants);
      onError(info.error);
    },
  );
}

export function subscribeVotes(
  onData: (votes: VoteRecord[]) => void,
  onError: (message: string) => void,
): () => void {
  const q = query(
    collection(db, COLLECTIONS.votes),
    orderBy('timestamp', 'desc'),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const votes: VoteRecord[] = snapshot.docs.map((d) => ({
        ...(d.data() as VoteRecord),
        id: d.id,
      }));
      onData(votes);
    },
    (error) => {
      const info = handleFirestoreError(error, OperationType.LIST, COLLECTIONS.votes);
      onError(info.error);
    },
  );
}

export function subscribeReferrals(
  onData: (referrals: ReferralVisit[]) => void,
  onError: (message: string) => void,
): () => void {
  const q = query(
    collection(db, COLLECTIONS.referrals),
    orderBy('timestamp', 'desc'),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ReferralVisit[] = snapshot.docs.map((d) => ({
        ...(d.data() as ReferralVisit),
        id: d.id,
      }));
      onData(items);
    },
    (error) => {
      const info = handleFirestoreError(error, OperationType.LIST, COLLECTIONS.referrals);
      onError(info.error);
    },
  );
}

export function subscribeCompetitionSettings(
  onData: (settings: CompetitionSettings) => void,
  onError: (message: string) => void,
): () => void {
  return onSnapshot(
    doc(db, COLLECTIONS.config, 'competition'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_SETTINGS);
        return;
      }
      onData({ ...DEFAULT_SETTINGS, ...(snap.data() as Partial<CompetitionSettings>) });
    },
    (error) => {
      const info = handleFirestoreError(error, OperationType.GET, `${COLLECTIONS.config}/competition`);
      onError(info.error);
    },
  );
}

export function subscribeAdSlots(
  onData: (slots: AdSlotConfig[]) => void,
  onError: (message: string) => void,
): () => void {
  return onSnapshot(
    doc(db, COLLECTIONS.config, 'adSlots'),
    (snap) => {
      const raw = snap.exists() ? (snap.data() as { items?: AdSlotConfig[] }).items : null;
      if (!Array.isArray(raw) || raw.length === 0) {
        onData(DEFAULT_AD_SLOTS);
        return;
      }
      const savedById = new Map<string, AdSlotConfig>();
      for (const item of raw) {
        if (item && typeof item.id === 'string') {
          savedById.set(item.id, item);
        }
      }
      const merged = DEFAULT_AD_SLOTS.map((def) => {
        const saved = savedById.get(def.id);
        return saved ? { ...def, ...saved } : def;
      });
      onData(merged);
    },
    (error) => {
      const info = handleFirestoreError(error, OperationType.GET, `${COLLECTIONS.config}/adSlots`);
      onError(info.error);
    },
  );
}

/**
 * Uploads a compressed image data URL (WebP or JPEG) to Firebase Storage.
 * Falls back cleanly to the compact data URL (< 700 KB) if Storage rules aren't configured yet.
 */
export async function uploadContestantPhoto(
  contestantId: string,
  dataUrl: string,
): Promise<{ url: string; usedStorage: boolean }> {
  const isWebp = dataUrl.startsWith('data:image/webp');
  const ext = isWebp ? 'webp' : 'jpg';
  const contentType = isWebp ? 'image/webp' : 'image/jpeg';
  try {
    const storageRef = ref(storage, `contestants/${contestantId}-${Date.now()}.${ext}`);
    await uploadString(storageRef, dataUrl, 'data_url', { contentType });
    const downloadUrl = await getDownloadURL(storageRef);
    return { url: downloadUrl, usedStorage: true };
  } catch {
    // Fallback to compact compressed data URL if Storage bucket rules deny or CORS blocks upload
    if (dataUrl.length > 700_000) {
      throw new Error('PHOTO_TOO_LARGE_FOR_FIRESTORE_FALLBACK');
    }
    return { url: dataUrl, usedStorage: false };
  }
}

export async function saveContestantEntry(contestant: Contestant): Promise<void> {
  const path = `${COLLECTIONS.contestants}/${contestant.id}`;
  try {
    await setDoc(doc(db, COLLECTIONS.contestants, contestant.id), contestant);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function patchContestant(id: string, patch: Partial<Contestant>): Promise<void> {
  const path = `${COLLECTIONS.contestants}/${id}`;
  try {
    await updateDoc(doc(db, COLLECTIONS.contestants, id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}

export async function removeContestant(id: string): Promise<void> {
  const path = `${COLLECTIONS.contestants}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.contestants, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    throw error;
  }
}

export async function clearDemoContestantsInFirestore(): Promise<number> {
  try {
    const q = query(
      collection(db, COLLECTIONS.contestants),
      where('isDemo', '==', true),
    );
    const snap = await getDocs(q);
    if (snap.empty) return 0;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, COLLECTIONS.contestants);
    throw error;
  }
}

/**
 * Checks whether a lock document exists at `vote_locks/${contestantId}_${deviceId}` in Firestore.
 * Queries server directly so Incognito / cleared-storage browsers cannot bypass prior votes.
 */
export async function checkFirestoreVoteLock(
  contestantId: string,
  deviceId: string,
): Promise<boolean> {
  if (!contestantId || !deviceId) return false;
  const lockId = buildVoteLockId(contestantId, deviceId);
  const lockRef = doc(db, COLLECTIONS.voteLocks, lockId);
  try {
    const serverSnap = await getDocFromServer(lockRef);
    return serverSnap.exists();
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('offline')) {
      try {
        const cachedSnap = await getDoc(lockRef);
        return cachedSnap.exists();
      } catch {
        return false;
      }
    }
    return false;
  }
}

/**
 * Atomically checks and creates `vote_locks/${contestantId}_${deviceId}` inside a Firestore
 * transaction before incrementing the contestant's Vote Points by +100.
 */
export async function castLiveVote(
  contestantId: string,
  deviceId: string,
  voteRecord: VoteRecord,
): Promise<void> {
  const lockId = buildVoteLockId(contestantId, deviceId);
  const lockRef = doc(db, COLLECTIONS.voteLocks, lockId);
  const contestantRef = doc(db, COLLECTIONS.contestants, contestantId);
  const voteRef = doc(db, COLLECTIONS.votes, voteRecord.id);
  const contestantPath = `${COLLECTIONS.contestants}/${contestantId}`;

  try {
    await runTransaction(db, async (transaction) => {
      const lockSnap = await transaction.get(lockRef);
      if (lockSnap.exists()) {
        throw new Error(VOTE_ALREADY_LOCKED_ERROR);
      }

      transaction.set(lockRef, {
        id: lockId,
        contestantId,
        deviceId,
        createdAt: voteRecord.timestamp,
        voterToken: voteRecord.voterToken,
      });

      transaction.update(contestantRef, {
        votes: increment(POINTS_PER_VOTE),
        recentVotes: increment(POINTS_PER_VOTE),
        ...(voteRecord.flagged ? { suspiciousCount: increment(1) } : {}),
      });

      transaction.set(voteRef, voteRecord);
    });
  } catch (error) {
    if (error instanceof Error && error.message === VOTE_ALREADY_LOCKED_ERROR) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, contestantPath);
    throw error;
  }
}

export async function trackLiveShare(contestantId: string): Promise<void> {
  const path = `${COLLECTIONS.contestants}/${contestantId}`;
  try {
    await updateDoc(doc(db, COLLECTIONS.contestants, contestantId), {
      shares: increment(1),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function trackLiveReferral(
  contestantId: string,
  visit: ReferralVisit,
): Promise<void> {
  const path = `${COLLECTIONS.contestants}/${contestantId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, COLLECTIONS.contestants, contestantId), {
      referrals: increment(1),
    });
    batch.set(doc(db, COLLECTIONS.referrals, visit.id), visit);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function incrementTotalVisits(): Promise<void> {
  const path = `${COLLECTIONS.config}/competition`;
  try {
    await setDoc(
      doc(db, COLLECTIONS.config, 'competition'),
      {
        totalVisits: increment(1),
      },
      { merge: true },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCompetitionSettings(patch: Partial<CompetitionSettings>): Promise<void> {
  const path = `${COLLECTIONS.config}/competition`;
  try {
    await setDoc(doc(db, COLLECTIONS.config, 'competition'), patch, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function saveAdSlots(slots: AdSlotConfig[]): Promise<void> {
  const path = `${COLLECTIONS.config}/adSlots`;
  try {
    await setDoc(doc(db, COLLECTIONS.config, 'adSlots'), { items: slots }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}

export async function clearVoteFlagInFirestore(voteId: string): Promise<void> {
  const path = `${COLLECTIONS.votes}/${voteId}`;
  try {
    await updateDoc(doc(db, COLLECTIONS.votes, voteId), { flagged: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    throw error;
  }
}
