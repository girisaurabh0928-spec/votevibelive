/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArrowRight, CalendarDays, Camera, Crown, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AdSlot } from './components/AdSlot';
import { AdminPanel } from './components/AdminPanel';
import { ContestantGrid } from './components/ContestantGrid';
import { DeferredHeroGlobe, DeferredPrizeCoin } from './components/Deferred3D';
import { InfoSections } from './components/InfoSections';
import { Navbar } from './components/Navbar';
import { PodiumAndLeaderboard } from './components/PodiumAndLeaderboard';
import { UploadModal } from './components/UploadModal';
import { VoteSpotlight } from './components/VoteSpotlight';
import { translations } from './data/translations';
import { testFirestoreConnection } from './firebase';
import type {
  AdSlotConfig,
  AppState,
  CategoryId,
  CompetitionSettings,
  Contestant,
  EntrySubmissionInput,
  Language,
  ReferralVisit,
  VoteRecord,
} from './types';
import {
  isContestantLockedForDevice,
  VOTE_ALREADY_LOCKED_ERROR,
} from './utils/antiCheat';
import {
  clearLocalVoteLocks,
  getCachedDeviceIdSync,
  persistLocalVoteLock,
  readIndexedDbVoteLocks,
  readLocalVoteLocksSync,
  resolvePersistentDeviceId,
} from './utils/deviceFingerprint';
import {
  castLiveVote,
  checkFirestoreVoteLock,
  clearDemoContestantsInFirestore,
  clearVoteFlagInFirestore,
  incrementTotalVisits,
  patchContestant,
  removeContestant,
  saveAdSlots,
  saveCompetitionSettings,
  saveContestantEntry,
  subscribeAdSlots,
  subscribeCompetitionSettings,
  subscribeContestants,
  subscribeReferrals,
  subscribeVotes,
  trackLiveReferral,
  trackLiveShare,
  uploadContestantPhoto,
} from './utils/firestoreSync';
import { clearAppState, loadAppState, loadLanguage, saveAppState, saveLanguage } from './utils/storage';
import {
  canCastVote,
  computeCountdown,
  countRealUserEntries,
  evaluateVoteSuspicion,
  filterContestants,
  formatDisplayDate,
  formatPrizeLabel,
  formatVoteCount,
  getEffectiveContestants,
  getRisingContenders,
  POINTS_PER_VOTE,
  rankContestants,
  shouldHideDemoEntries,
  slugifyContestantId,
  STARTING_VOTE_POINTS,
} from './utils/votingLogic';

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadLanguage());
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContestantId, setSelectedContestantId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTargetSlot, setUploadTargetSlot] = useState<Contestant | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; celebrate?: boolean } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [deviceId, setDeviceId] = useState<string | null>(() => getCachedDeviceIdSync());
  const [localVoteLocks, setLocalVoteLocks] = useState<Record<string, boolean>>(() =>
    readLocalVoteLocksSync(),
  );
  const [firestoreVoteLocks, setFirestoreVoteLocks] = useState<Record<string, boolean>>({});
  const pointerGlowRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const visitTrackedRef = useRef(false);
  const deepLinkHandledRef = useRef(false);
  const syncErrorShownRef = useRef(false);

  const copy = translations[lang];

  const notify = (message: string, celebrate = false) => {
    setToast({ message, celebrate });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), celebrate ? 4200 : 3400);
  };

  const notifySyncFallback = () => {
    if (syncErrorShownRef.current) return;
    syncErrorShownRef.current = true;
    notify(copy.toasts.syncFallback);
  };

  // Cleanup toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Keep document lang attribute synced without writing a false manual override on auto-detection
  useEffect(() => {
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  }, [lang]);

  const handleToggleLanguage = () => {
    setLang((prev) => {
      const next: Language = prev === 'en' ? 'hi' : 'en';
      saveLanguage(next);
      return next;
    });
  };

  // Persist application state safely as fast cache & offline fallback
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Live 1-second countdown timer
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Layer 1 & Layer 3: Resolve persistent Canvas/WebGL/hardware deviceId & IndexedDB vote locks on mount
  useEffect(() => {
    let active = true;
    void (async () => {
      const [resolvedId, idbLocks] = await Promise.all([
        resolvePersistentDeviceId(),
        readIndexedDbVoteLocks(),
      ]);
      if (!active) return;
      setDeviceId(resolvedId);
      if (Object.keys(idbLocks).length > 0) {
        setLocalVoteLocks((prev) => ({ ...prev, ...idbLocks }));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Layer 2 & Layer 3: Check Firestore `vote_locks/${contestantId}_${deviceId}` on load / selection
  useEffect(() => {
    if (!selectedContestantId || !deviceId) return;
    let active = true;
    const targetId = selectedContestantId;
    void checkFirestoreVoteLock(targetId, deviceId).then((lockedInFirestore) => {
      if (!active || !lockedInFirestore) return;
      setFirestoreVoteLocks((prev) => ({ ...prev, [targetId]: true }));
      setLocalVoteLocks((prev) => ({ ...prev, [targetId]: true }));
      void persistLocalVoteLock(targetId, deviceId);
    });
    return () => {
      active = false;
    };
  }, [selectedContestantId, deviceId]);

  // Connect to Firebase Firestore for real-time sync (auto-seeds 6 demo entries if empty)
  useEffect(() => {
    let active = true;

    void testFirestoreConnection().then((res) => {
      if (!active || res.ok) return;
      notifySyncFallback();
    });

    const handleSyncError = () => {
      if (!active) return;
      notifySyncFallback();
    };

    const unsubContestants = subscribeContestants((liveDocs) => {
      if (!active) return;
      const realOnly = liveDocs
        .filter((c) => !c.isOpenSlot)
        .sort((a, b) => {
          if (b.votes !== a.votes) return b.votes - a.votes;
          if (b.referrals !== a.referrals) return b.referrals - a.referrals;
          return a.slotNumber - b.slotNumber;
        });
      setState((prev) => ({
        ...prev,
        contestants: realOnly,
      }));
    }, handleSyncError);

    const unsubVotes = subscribeVotes((liveVotes) => {
      if (!active) return;
      setState((prev) => ({
        ...prev,
        votes: liveVotes,
      }));
    }, handleSyncError);

    const unsubReferrals = subscribeReferrals((liveReferrals) => {
      if (!active) return;
      setState((prev) => ({
        ...prev,
        referralVisits: liveReferrals,
      }));
    }, handleSyncError);

    const unsubSettings = subscribeCompetitionSettings((liveSettings) => {
      if (!active) return;
      setState((prev) => ({
        ...prev,
        settings: liveSettings,
      }));
    }, handleSyncError);

    const unsubAds = subscribeAdSlots((liveSlots) => {
      if (!active) return;
      setState((prev) => ({
        ...prev,
        adSlots: liveSlots,
      }));
    }, handleSyncError);

    return () => {
      active = false;
      unsubContestants();
      unsubVotes();
      unsubReferrals();
      unsubSettings();
      unsubAds();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track real page visit once per mount
  useEffect(() => {
    if (visitTrackedRef.current) return;
    visitTrackedRef.current = true;
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, totalVisits: prev.settings.totalVisits + 1 },
    }));
    void incrementTotalVisits();
  }, []);

  // Handle shareable ?id=CONTESTANT_ID deep link once matching contestant is available
  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('id');
    if (!sharedId) {
      deepLinkHandledRef.current = true;
      return;
    }

    const match = state.contestants.find((c) => c.id === sharedId && !c.isOpenSlot);
    if (!match) return;

    deepLinkHandledRef.current = true;
    const refTag = (params.get('ref') || 'direct-link').slice(0, 24);
    const visit: ReferralVisit = {
      id: `ref-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      contestantId: match.id,
      refTag,
      timestamp: new Date().toISOString(),
      language: lang,
    };

    setSelectedContestantId(match.id);
    setState((prev) => ({
      ...prev,
      referralVisits: [visit, ...prev.referralVisits.slice(0, 299)],
      contestants: prev.contestants.map((c) =>
        c.id === match.id ? { ...c, referrals: c.referrals + 1 } : c,
      ),
    }));
    void trackLiveReferral(match.id, visit);
  }, [state.contestants, lang]);

  // Subtle mouse-following spatial light aura (desktop fine pointers only, rAF-throttled)
  useEffect(() => {
    const el = pointerGlowRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;

    let rafId = 0;
    let nextX = 0;
    let nextY = 0;

    const handleMove = (e: PointerEvent) => {
      nextX = e.clientX - 240;
      nextY = e.clientY - 240;
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        el.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
      });
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handleMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const realPhotoCount = useMemo(() => countRealUserEntries(state.contestants), [state.contestants]);
  const demoAutoHidden = useMemo(() => shouldHideDemoEntries(state.contestants), [state.contestants]);
  const publicContestants = useMemo(
    () => getEffectiveContestants(state.contestants),
    [state.contestants],
  );
  const ranked = useMemo(() => rankContestants(publicContestants), [publicContestants]);
  const rankMap = useMemo(() => {
    const m = new Map<string, number>();
    ranked.forEach((c) => m.set(c.id, c.rank));
    return m;
  }, [ranked]);
  const rising = useMemo(() => getRisingContenders(publicContestants), [publicContestants]);
  const visibleContestants = useMemo(
    () => filterContestants(publicContestants, activeCategory, searchQuery, false),
    [publicContestants, activeCategory, searchQuery],
  );
  const selectedContestant = useMemo(
    () => state.contestants.find((c) => c.id === selectedContestantId) ?? null,
    [state.contestants, selectedContestantId],
  );

  const countdown = computeCountdown(state.settings.endDateIso, nowMs);
  const totalTrackedVotes = ranked.reduce((sum, c) => sum + c.votes, 0);

  const getAdSlot = (id: AdSlotConfig['id']): AdSlotConfig =>
    state.adSlots.find((s) => s.id === id) ?? {
      id,
      labelKey: id,
      network: 'preview',
      unitId: '',
      enabled: true,
    };

  const markDeviceLocked = (contestantId: string, activeDeviceId: string) => {
    setFirestoreVoteLocks((prev) => ({ ...prev, [contestantId]: true }));
    setLocalVoteLocks((prev) => ({ ...prev, [contestantId]: true }));
    void persistLocalVoteLock(contestantId, activeDeviceId);
  };

  const handleVerifyDeviceCanVote = async (contestant: Contestant): Promise<boolean> => {
    const activeDeviceId = deviceId ?? (await resolvePersistentDeviceId());
    if (!deviceId) setDeviceId(activeDeviceId);

    const idbLocks = await readIndexedDbVoteLocks();
    const cooldown = canCastVote(
      contestant.id,
      state.lastVotedByContestant,
      state.settings.voteCooldownHours,
    );
    if (
      !cooldown.allowed ||
      isContestantLockedForDevice(
        contestant.id,
        { ...localVoteLocks, ...readLocalVoteLocksSync(), ...idbLocks },
        firestoreVoteLocks,
        state.lastVotedByContestant,
      )
    ) {
      markDeviceLocked(contestant.id, activeDeviceId);
      notify(copy.spotlight.deviceAlreadyVerified);
      return false;
    }

    if (!contestant.isOpenSlot) {
      const lockedInServer = await checkFirestoreVoteLock(contestant.id, activeDeviceId);
      if (lockedInServer) {
        markDeviceLocked(contestant.id, activeDeviceId);
        notify(copy.spotlight.deviceAlreadyVerified);
        return false;
      }
    }

    return true;
  };

  const handleVote = async (
    contestant: Contestant,
  ): Promise<{ ok: boolean; reason?: 'already-locked' | 'sync-fallback' }> => {
    const allowed = await handleVerifyDeviceCanVote(contestant);
    if (!allowed) {
      return { ok: false, reason: 'already-locked' };
    }

    const activeDeviceId = deviceId ?? (await resolvePersistentDeviceId());
    const nowIso = new Date().toISOString();
    const suspicion = evaluateVoteSuspicion(state.votes, contestant.id, activeDeviceId);
    const voteRecord: VoteRecord = {
      id: `vote-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      contestantId: contestant.id,
      timestamp: nowIso,
      voterToken: activeDeviceId,
      source: new URLSearchParams(window.location.search).get('id') === contestant.id ? 'referral' : 'direct',
      flagged: suspicion.flagged,
      ...(suspicion.reason ? { flagReason: suspicion.reason } : {}),
    };

    if (!contestant.isOpenSlot) {
      try {
        await castLiveVote(contestant.id, activeDeviceId, voteRecord);
      } catch (err) {
        if (err instanceof Error && err.message === VOTE_ALREADY_LOCKED_ERROR) {
          markDeviceLocked(contestant.id, activeDeviceId);
          notify(copy.spotlight.deviceAlreadyVerified);
          return { ok: false, reason: 'already-locked' };
        }
        notifySyncFallback();
      }
    }

    markDeviceLocked(contestant.id, activeDeviceId);
    setState((prev) => ({
      ...prev,
      contestants: prev.contestants.map((c) =>
        c.id === contestant.id
          ? {
              ...c,
              votes: c.votes + POINTS_PER_VOTE,
              recentVotes: c.recentVotes + POINTS_PER_VOTE,
              suspiciousCount: suspicion.flagged ? c.suspiciousCount + 1 : c.suspiciousCount,
            }
          : c,
      ),
      lastVotedByContestant: {
        ...prev.lastVotedByContestant,
        [contestant.id]: nowIso,
      },
      votes: [voteRecord, ...prev.votes.slice(0, 299)],
    }));

    notify(copy.toasts.voteSuccess.replace('{name}', contestant.name), true);
    return { ok: true };
  };

  const handleTrackShare = (contestantId: string) => {
    setState((prev) => ({
      ...prev,
      contestants: prev.contestants.map((c) =>
        c.id === contestantId ? { ...c, shares: c.shares + 1 } : c,
      ),
    }));
    void trackLiveShare(contestantId);
  };

  const handleSubmitEntry = (input: EntrySubmissionInput) => {
    const maxSlot = state.contestants.reduce((m, c) => Math.max(m, c.slotNumber), 0);
    const slotNumber = maxSlot + 1;
    const tones: Array<'gold' | 'violet' | 'blue'> = ['gold', 'violet', 'blue'];
    const accentTone = tones[slotNumber % tones.length];
    const nowIso = new Date().toISOString();
    const newId = slugifyContestantId(input.name, slotNumber);

    const newEntry: Contestant = {
      id: newId,
      slotNumber,
      name: input.name.trim(),
      city: (input.city ?? '').trim() || 'Global Entry',
      category: input.category ?? 'open-entry',
      bio: (input.bio ?? '').trim() || 'Open Entry community submission.',
      photoUrl: input.photoDataUrl,
      votes: STARTING_VOTE_POINTS,
      recentVotes: STARTING_VOTE_POINTS,
      referrals: 0,
      shares: 0,
      status: 'approved',
      isDemo: false,
      isOpenSlot: false,
      createdAt: nowIso,
      suspiciousCount: 0,
      accentTone,
    };

    setState((prev) => ({
      ...prev,
      contestants: [...prev.contestants.filter((c) => !c.isOpenSlot), newEntry],
    }));

    notify(copy.uploadModal.successToast);

    void (async () => {
      try {
        let finalPhotoUrl = input.photoDataUrl;
        if (input.photoDataUrl && input.photoDataUrl.startsWith('data:image/')) {
          const uploaded = await uploadContestantPhoto(newId, input.photoDataUrl);
          finalPhotoUrl = uploaded.url;
          if (!uploaded.usedStorage) {
            notify(copy.toasts.photoStorageNote);
          } else {
            setState((prev) => ({
              ...prev,
              contestants: prev.contestants.map((c) =>
                c.id === newId ? { ...c, photoUrl: finalPhotoUrl } : c,
              ),
            }));
          }
        }
        await saveContestantEntry({ ...newEntry, photoUrl: finalPhotoUrl });
      } catch (err) {
        if (err instanceof Error && err.message === 'PHOTO_TOO_LARGE_FOR_FIRESTORE_FALLBACK') {
          notify(copy.uploadModal.validationPhotoSize);
        } else {
          notifySyncFallback();
        }
      }
    })();
  };

  const handleUpdateContestant = (id: string, patch: Partial<Contestant>) => {
    const existing = state.contestants.find((c) => c.id === id);
    const wasOpenSlot = Boolean(existing?.isOpenSlot);

    setState((prev) => ({
      ...prev,
      contestants: prev.contestants.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));

    void (async () => {
      try {
        let resolvedPatch = { ...patch };
        if (typeof patch.photoUrl === 'string' && patch.photoUrl.startsWith('data:image/')) {
          const uploaded = await uploadContestantPhoto(id, patch.photoUrl);
          resolvedPatch = { ...resolvedPatch, photoUrl: uploaded.url };
          if (uploaded.usedStorage) {
            setState((prev) => ({
              ...prev,
              contestants: prev.contestants.map((c) =>
                c.id === id ? { ...c, photoUrl: uploaded.url } : c,
              ),
            }));
          } else {
            notify(copy.toasts.photoStorageNote);
          }
        }
        if (wasOpenSlot && existing) {
          await saveContestantEntry({ ...existing, ...resolvedPatch, isOpenSlot: false });
        } else {
          await patchContestant(id, resolvedPatch);
        }
      } catch (err) {
        if (err instanceof Error && err.message === 'PHOTO_TOO_LARGE_FOR_FIRESTORE_FALLBACK') {
          notify(copy.uploadModal.validationPhotoSize);
        } else {
          notifySyncFallback();
        }
      }
    })();
  };

  const handleDeleteContestant = (id: string) => {
    setState((prev) => ({
      ...prev,
      contestants: prev.contestants.filter((c) => !c.isOpenSlot && c.id !== id),
    }));
    if (selectedContestantId === id) setSelectedContestantId(null);
    void removeContestant(id).catch(() => {
      notifySyncFallback();
    });
  };

  const handleClearAllDemo = () => {
    const demoEntries = state.contestants.filter((c) => c.isDemo);
    const demoIds = new Set(demoEntries.map((c) => c.id));
    if (demoEntries.length === 0) {
      notify(copy.admin.noDemoRemaining);
      return;
    }

    setState((prev) => ({
      ...prev,
      contestants: prev.contestants.filter((c) => !c.isDemo && !c.isOpenSlot),
    }));
    if (selectedContestantId && demoIds.has(selectedContestantId)) {
      setSelectedContestantId(null);
    }
    notify(copy.toasts.demoCleared.replace('{count}', String(demoEntries.length)));

    void clearDemoContestantsInFirestore().catch(() => {
      notifySyncFallback();
    });
  };

  const handleUpdateSettings = (patch: Partial<CompetitionSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    void saveCompetitionSettings(patch).catch(() => {
      notifySyncFallback();
    });
  };

  const handleUpdateAdSlot = (id: AdSlotConfig['id'], patch: Partial<AdSlotConfig>) => {
    const nextSlots = state.adSlots.map((slot) => (slot.id === id ? { ...slot, ...patch } : slot));
    setState((prev) => ({
      ...prev,
      adSlots: nextSlots,
    }));
    void saveAdSlots(nextSlots).catch(() => {
      notifySyncFallback();
    });
  };

  const handleClearVoteFlag = (voteId: string) => {
    setState((prev) => ({
      ...prev,
      votes: prev.votes.map((v) => (v.id === voteId ? { ...v, flagged: false } : v)),
    }));
    void clearVoteFlagInFirestore(voteId).catch(() => {
      notifySyncFallback();
    });
  };

  const handleSetPasscodeHash = (hash: string) => {
    setState((prev) => ({
      ...prev,
      adminSecurity: {
        passcodeHash: hash,
        configuredAt: new Date().toISOString(),
      },
    }));
  };

  const handleResetLocalData = () => {
    const fresh = clearAppState();
    setState(fresh);
    setLocalVoteLocks({});
    setFirestoreVoteLocks({});
    void clearLocalVoteLocks();
  };

  const openFreeUpload = (slot: Contestant | null = null) => {
    setUploadTargetSlot(slot);
    setUploadOpen(true);
  };

  const openContestantSpotlight = (contestant: Contestant) => {
    setSelectedContestantId(contestant.id);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('id', contestant.id);
      window.history.replaceState(null, '', url.pathname + url.search);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackToAllContestants = () => {
    setSelectedContestantId(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('id');
      url.searchParams.delete('ref');
      window.history.replaceState(null, '', url.pathname + url.search);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavigateSection = (hash: string) => {
    if (!selectedContestantId) return;
    if (hash === '#top' || hash === '#categories') {
      setSelectedContestantId(null);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.delete('id');
        url.searchParams.delete('ref');
        window.history.replaceState(null, '', url.pathname + url.search);
        window.setTimeout(() => {
          if (hash === '#top') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
          }
        }, 60);
      }
    }
  };

  return (
    <div id="top" ref={pageRef} className="relative min-h-screen bg-[#03050a] text-[#f4f6fb]">
      {/* Fixed volumetric aurora & spatial 64px grid background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="spatial-grid absolute inset-0 opacity-75" />
        <div className="aurora-layer absolute -top-48 left-[-10%] h-[580px] w-[680px] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.22),transparent_68%)] blur-3xl" />
        <div className="aurora-layer absolute top-16 right-[-12%] h-[560px] w-[640px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.18),transparent_70%)] blur-3xl" />
        <div className="aurora-layer absolute bottom-[-160px] left-[28%] h-[520px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(232,195,115,0.11),transparent_72%)] blur-3xl" />
        <div
          ref={pointerGlowRef}
          className="hidden md:block absolute top-0 left-0 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.11),transparent_65%)] will-change-transform"
        />
      </div>

      <Navbar
        copy={copy}
        lang={lang}
        prizeAmountUsd={state.settings.prizeAmountUsd}
        onToggleLang={handleToggleLanguage}
        onOpenUpload={() => openFreeUpload(null)}
        onOpenAdmin={() => setAdminOpen(true)}
        onNavigateSection={handleNavigateSection}
      />

      <main className="relative z-10">
        {selectedContestant ? (
          <VoteSpotlight
            contestant={selectedContestant}
            rank={rankMap.get(selectedContestant.id) ?? 0}
            copy={copy}
            lang={lang}
            prizeAmountUsd={state.settings.prizeAmountUsd}
            cooldownHours={state.settings.voteCooldownHours}
            lastVotedByContestant={state.lastVotedByContestant}
            isDeviceLocked={isContestantLockedForDevice(
              selectedContestant.id,
              localVoteLocks,
              firestoreVoteLocks,
              state.lastVotedByContestant,
            )}
            adVoteTopConfig={getAdSlot('ad-vote-top')}
            adVoteMiddleConfig={getAdSlot('ad-vote-middle')}
            onVerifyCanVote={handleVerifyDeviceCanVote}
            onVote={handleVote}
            onTrackShare={handleTrackShare}
            onBackToAll={handleBackToAllContestants}
            onNotify={notify}
          />
        ) : (
          <>
            {/* 2. HERO SECTION */}
            <section className="relative px-4 pt-28 pb-12 sm:px-6 lg:pt-32 lg:pb-16">
              <div className="mx-auto max-w-6xl">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                  {/* Left Copy Column */}
                  <div className="lg:col-span-7">
                    <p className="hero-stagger text-sm font-medium text-[#a78bfa]">
                      {copy.hero.kicker}
                    </p>

                    <h1 className="hero-stagger mt-3 font-display text-4xl font-bold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl">
                      <span className="block">{copy.hero.headlineLine1}</span>
                      <span className="block gold-text-foil">{copy.hero.headlineLine2}</span>
                    </h1>

                    {/* Prominent Prize Callout */}
                    <div className="hero-stagger mt-6 inline-flex flex-col rounded-2xl border border-[#e8c373]/40 bg-[#1a140a]/80 px-5 py-3.5 shadow-[0_18px_48px_-16px_rgba(232,195,115,0.3)]">
                      <div className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-[#f7dfa3] sm:text-2xl">
                        <Trophy className="h-5 w-5 shrink-0 text-[#f7dfa3]" aria-hidden="true" />
                        <span>
                          {lang === 'en'
                            ? `WIN ${formatPrizeLabel(state.settings.prizeAmountUsd, lang)} IN ${state.settings.durationDays} DAYS`
                            : `${state.settings.durationDays} दिनों में ${formatPrizeLabel(state.settings.prizeAmountUsd, lang)} जीतें`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-amber-100/75">{copy.hero.prizeSubBanner}</p>
                    </div>

                    <p className="hero-stagger mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                      {copy.hero.subheading}
                    </p>

                    {/* Live 15-Day Countdown */}
                    <div className="hero-stagger mt-7">
                      <div className="text-xs font-medium text-slate-400">
                        {copy.hero.countdownTitle}
                      </div>
                      <div
                        aria-live="off"
                        className="mt-2 grid max-w-md grid-cols-4 gap-2.5"
                      >
                        {[
                          { val: countdown.days, label: copy.hero.days },
                          { val: countdown.hours, label: copy.hero.hours },
                          { val: countdown.minutes, label: copy.hero.minutes },
                          { val: countdown.seconds, label: copy.hero.seconds },
                        ].map((unit) => (
                          <div
                            key={unit.label}
                            className="glass-surface-webgl rounded-xl px-3 py-3 text-center"
                          >
                            <div className="font-mono-num text-2xl font-bold text-white sm:text-3xl">
                              {String(unit.val).padStart(2, '0')}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-400">{unit.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* CTAs */}
                    <div className="hero-stagger mt-7 flex flex-wrap items-center gap-3.5">
                      <a
                        href="#categories"
                        className="tap-spring inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/18 bg-white/[0.06] px-6 py-3 text-sm font-semibold text-white hover:border-[#fbbf24]/55 hover:bg-white/[0.11] whitespace-nowrap"
                      >
                        <span>{copy.hero.exploreCta}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => openFreeUpload(null)}
                        className="btn-participate tap-spring inline-flex min-h-[48px] items-center gap-2 rounded-xl px-6 py-3 text-sm sm:text-[15px] font-extrabold whitespace-nowrap"
                      >
                        <span className="inline-flex items-center gap-1" aria-hidden="true">
                          <Crown className="h-4 w-4 stroke-[2.4] text-[#080502]" />
                          <Camera className="h-4 w-4 stroke-[2.4] text-[#080502]" />
                        </span>
                        <span>{copy.hero.enterCta}</span>
                      </button>
                    </div>

                    <p className="hero-stagger mt-4 max-w-lg text-xs leading-relaxed text-slate-400">
                      {copy.hero.eligibilityNote}
                    </p>
                  </div>

                  {/* Right 3D WebGL Globe + Crown + $100 Medallion Column (idle-deferred) */}
                  <div className="relative lg:col-span-5">
                    <div className="relative mx-auto h-[380px] w-full max-w-[460px] sm:h-[460px]">
                      <DeferredHeroGlobe lang={lang} prizeAmountUsd={state.settings.prizeAmountUsd} />
                    </div>
                    <p className="mt-1 text-center text-xs text-slate-500">{copy.hero.sceneHint}</p>
                  </div>
                </div>

                {/* Full-width KPI Strip below hero split */}
                <div className="mt-10 grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-[#070b18]/80 p-5 sm:grid-cols-4">
                  <div>
                    <div className="font-mono-num text-2xl font-bold text-white">
                      {ranked.length}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">{copy.hero.liveStatsEntries}</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-2xl font-bold text-[#f7dfa3]">
                      {formatVoteCount(totalTrackedVotes, lang)}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">{copy.hero.liveStatsVotes}</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-2xl font-bold text-white">6</div>
                    <div className="mt-0.5 text-xs text-slate-400">{copy.hero.liveStatsCategories}</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-2xl font-bold text-[#f7dfa3]">
                      {formatPrizeLabel(state.settings.prizeAmountUsd, lang)}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">{copy.hero.liveStatsPrize}</div>
                  </div>
                </div>
              </div>
            </section>

            {/* Ad slot #1: Below Hero */}
            <div className="px-4 sm:px-6">
              <AdSlot config={getAdSlot('ad-top')} copy={copy.ads} />
            </div>

            {/* 3. $100 PRIZE VAULT */}
            <section id="vault" className="relative px-4 py-16 sm:px-6">
              <div className="mx-auto max-w-6xl">
                <div className="glass-surface-gold overflow-hidden rounded-3xl p-6 sm:p-10">
                  <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                    <div className="lg:col-span-5 flex flex-col items-center justify-center">
                      <DeferredPrizeCoin prizeAmountUsd={state.settings.prizeAmountUsd} lang={lang} />
                      <p className="mt-2 text-xs text-amber-100/70">{copy.vault.coinCaption}</p>
                    </div>

                    <div className="lg:col-span-7">
                      <p className="text-sm font-medium text-[#f7dfa3]">{copy.vault.kicker}</p>
                      <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                        {lang === 'en'
                          ? `WIN ${formatPrizeLabel(state.settings.prizeAmountUsd, lang)}. THE WORLD DECIDES.`
                          : `${formatPrizeLabel(state.settings.prizeAmountUsd, lang)} जीतें। दुनिया तय करती है।`}
                      </h2>
                      <p className="mt-3 text-base leading-relaxed text-slate-300">
                        {copy.vault.subtitle}
                      </p>

                      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 border-y border-white/10 py-5">
                        <div>
                          <div className="text-xs text-slate-400">{copy.vault.prizeLabel}</div>
                          <div className="mt-1 font-mono-num text-xl font-bold text-[#f7dfa3]">
                            {formatPrizeLabel(state.settings.prizeAmountUsd, lang)}
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center gap-1 text-xs text-slate-400">
                            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{copy.vault.scheduleLabel}</span>
                          </div>
                          <div className="mt-1 text-sm font-semibold text-white">
                            {formatDisplayDate(state.settings.endDateIso, lang)}
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center gap-1 text-xs text-slate-400">
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{copy.vault.eligibilityLabel}</span>
                          </div>
                          <div className="mt-1 text-sm font-semibold text-white">
                            {lang === 'en' ? 'Free Entry' : 'निःशुल्क प्रवेश'}
                          </div>
                        </div>
                      </div>

                      <p className="mt-5 text-sm leading-relaxed text-slate-300">
                        <span className="font-semibold text-white">{copy.vault.verificationLabel}: </span>
                        {copy.vault.verificationBody}
                      </p>

                      <div className="mt-6 flex flex-wrap gap-3">
                        <a
                          href="#rules"
                          className="tap-spring inline-flex min-h-[48px] items-center rounded-xl border border-[#e8c373]/40 bg-[#e8c373]/10 px-5 py-2.5 text-sm font-semibold text-[#f7dfa3] hover:bg-[#e8c373]/20"
                        >
                          {copy.vault.termsAction}
                        </a>
                        <button
                          type="button"
                          onClick={() => openFreeUpload(null)}
                          className="btn-participate tap-spring inline-flex min-h-[48px] items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-extrabold whitespace-nowrap"
                        >
                          <span className="inline-flex items-center gap-1" aria-hidden="true">
                            <Crown className="h-4 w-4 stroke-[2.4] text-[#080502]" />
                            <Camera className="h-4 w-4 stroke-[2.4] text-[#080502]" />
                          </span>
                          <span>{copy.hero.enterCta}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Ad slot #2: Below Prize Vault */}
            <div className="px-4 sm:px-6">
              <AdSlot config={getAdSlot('ad-prize')} copy={copy.ads} />
            </div>

            {/* 4. LIVE COMPETITION CATEGORIES (Only real/demo contestants with photos) */}
            <ContestantGrid
              copy={copy}
              lang={lang}
              contestants={visibleContestants}
              rankMap={rankMap}
              activeCategory={activeCategory}
              searchQuery={searchQuery}
              onSelectCategory={setActiveCategory}
              onSearchChange={setSearchQuery}
              onOpenVoteModal={openContestantSpotlight}
            />

            {/* Ad slot #3: Below Categories */}
            <div className="px-4 sm:px-6">
              <AdSlot config={getAdSlot('ad-category')} copy={copy.ads} />
            </div>
          </>
        )}

        {/* 5. PODIUM, #ad-middle (300x250), 6. RISING CONTENDERS (+ Glowing Participate Callout), 7. GLOBAL LEADERBOARD */}
        <PodiumAndLeaderboard
          copy={copy}
          lang={lang}
          ranked={ranked}
          rising={rising}
          adMiddleConfig={getAdSlot('ad-middle')}
          adRisingConfig={getAdSlot('ad-rising')}
          adLeaderboardConfig={getAdSlot('ad-leaderboard')}
          onOpenVoteModal={openContestantSpotlight}
          onOpenParticipate={() => openFreeUpload(null)}
        />

        {/* 8. HOW IT WORKS, 9. RULES, 10. FAQ, 11. FOOTER */}
        <InfoSections
          copy={copy}
          adHowConfig={getAdSlot('ad-how')}
          adBottomConfig={getAdSlot('ad-bottom')}
          adFooterConfig={getAdSlot('ad-footer')}
          onOpenAdmin={() => setAdminOpen(true)}
          onNavigateSection={handleNavigateSection}
        />
      </main>

      {/* Modals */}
      <UploadModal
        isOpen={uploadOpen}
        targetSlot={uploadTargetSlot}
        copy={copy}
        lang={lang}
        prizeAmountUsd={state.settings.prizeAmountUsd}
        onClose={() => setUploadOpen(false)}
        onSubmitEntry={handleSubmitEntry}
      />

      <AdminPanel
        isOpen={adminOpen}
        state={state}
        copy={copy}
        lang={lang}
        demoAutoHidden={demoAutoHidden}
        realPhotoCount={realPhotoCount}
        onClose={() => setAdminOpen(false)}
        onSetPasscodeHash={handleSetPasscodeHash}
        onUpdateContestant={handleUpdateContestant}
        onDeleteContestant={handleDeleteContestant}
        onClearAllDemo={handleClearAllDemo}
        onOpenUploadNew={() => openFreeUpload(null)}
        onUpdateSettings={handleUpdateSettings}
        onUpdateAdSlot={handleUpdateAdSlot}
        onClearVoteFlag={handleClearVoteFlag}
        onResetLocalData={handleResetLocalData}
        onNotify={notify}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-sm shadow-2xl ${
            toast.celebrate
              ? 'toast-celebrate border-2 border-[#fbbf24] bg-gradient-to-r from-[#231906]/98 via-[#120f24]/98 to-[#231906]/98 font-bold text-[#fde68a]'
              : 'border border-[#e8c373]/40 bg-[#0b1020]/95 font-medium text-white'
          }`}
        >
          {toast.celebrate && (
            <Sparkles className="h-4 w-4 shrink-0 text-[#fbbf24]" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
