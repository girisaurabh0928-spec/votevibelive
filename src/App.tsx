/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, CalendarDays, ShieldCheck, Trophy } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AdSlot } from './components/AdSlot';
import { AdminPanel } from './components/AdminPanel';
import { ContestantGrid } from './components/ContestantGrid';
import { HeroScene3D } from './components/HeroScene3D';
import { InfoSections } from './components/InfoSections';
import { Navbar } from './components/Navbar';
import { PodiumAndLeaderboard } from './components/PodiumAndLeaderboard';
import { PrizeCoin3D } from './components/PrizeCoin3D';
import { UploadModal } from './components/UploadModal';
import { VotingModal } from './components/VotingModal';
import { translations } from './data/translations';
import type {
  AdSlotConfig,
  AppState,
  CategoryId,
  CompetitionSettings,
  Contestant,
  EntrySubmissionInput,
  Language,
} from './types';
import { clearAppState, loadAppState, loadLanguage, saveAppState, saveLanguage } from './utils/storage';
import {
  canCastVote,
  computeCountdown,
  evaluateVoteSuspicion,
  filterContestants,
  formatDisplayDate,
  formatVoteCount,
  getRisingContenders,
  rankContestants,
  slugifyContestantId,
} from './utils/votingLogic';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadLanguage());
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContestantId, setSelectedContestantId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTargetSlot, setUploadTargetSlot] = useState<Contestant | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const pointerGlowRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);

  const copy = translations[lang];

  const notify = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  };

  // Persist language preference
  useEffect(() => {
    saveLanguage(lang);
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  }, [lang]);

  // Persist application state safely
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Live 1-second countdown timer
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Track real page visit and handle shareable ?id=CONTESTANT_ID deep link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('id');
    const refTag = params.get('ref') || 'direct-link';

    setState((prev) => {
      const nextVisits = prev.settings.totalVisits + 1;
      if (sharedId) {
        const match = prev.contestants.find((c) => c.id === sharedId && !c.isOpenSlot);
        if (match) {
          setSelectedContestantId(match.id);
          return {
            ...prev,
            settings: { ...prev.settings, totalVisits: nextVisits },
            referralVisits: [
              {
                id: `ref-${Date.now().toString(36)}`,
                contestantId: match.id,
                refTag: refTag.slice(0, 24),
                timestamp: new Date().toISOString(),
                language: lang,
              },
              ...prev.referralVisits.slice(0, 299),
            ],
            contestants: prev.contestants.map((c) =>
              c.id === match.id ? { ...c, referrals: c.referrals + 1 } : c,
            ),
          };
        }
      }
      return {
        ...prev,
        settings: { ...prev.settings, totalVisits: nextVisits },
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subtle mouse-following spatial light aura (compositor-only transform)
  useEffect(() => {
    const el = pointerGlowRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const handleMove = (e: PointerEvent) => {
      el.style.transform = `translate3d(${e.clientX - 240}px, ${e.clientY - 240}px, 0)`;
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  // Subtle GSAP entrance choreography without hiding content from DOM
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 18,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, pageRef);
    return () => ctx.revert();
  }, []);

  const ranked = useMemo(() => rankContestants(state.contestants), [state.contestants]);
  const rankMap = useMemo(() => {
    const m = new Map<string, number>();
    ranked.forEach((c) => m.set(c.id, c.rank));
    return m;
  }, [ranked]);
  const rising = useMemo(() => getRisingContenders(state.contestants, 4), [state.contestants]);
  const visibleContestants = useMemo(
    () => filterContestants(state.contestants, activeCategory, searchQuery, false),
    [state.contestants, activeCategory, searchQuery],
  );
  const selectedContestant = useMemo(
    () => state.contestants.find((c) => c.id === selectedContestantId) ?? null,
    [state.contestants, selectedContestantId],
  );

  const countdown = computeCountdown(state.settings.endDateIso, nowMs);
  const totalTrackedVotes = state.contestants.reduce((sum, c) => sum + c.votes, 0);

  const getAdSlot = (id: AdSlotConfig['id']): AdSlotConfig =>
    state.adSlots.find((s) => s.id === id) ?? {
      id,
      labelKey: id,
      network: 'preview',
      unitId: '',
      enabled: true,
    };

  const handleVote = (contestant: Contestant) => {
    const cooldown = canCastVote(
      contestant.id,
      state.lastVotedByContestant,
      state.settings.voteCooldownHours,
    );
    if (!cooldown.allowed) {
      notify(copy.toasts.voteCooldown.replace('{name}', contestant.name));
      return;
    }

    const nowIso = new Date().toISOString();
    const suspicion = evaluateVoteSuspicion(state.votes, contestant.id, state.voterToken);

    setState((prev) => ({
      ...prev,
      contestants: prev.contestants.map((c) =>
        c.id === contestant.id
          ? {
              ...c,
              votes: c.votes + 1,
              recentVotes: c.recentVotes + 1,
              suspiciousCount: suspicion.flagged ? c.suspiciousCount + 1 : c.suspiciousCount,
            }
          : c,
      ),
      lastVotedByContestant: {
        ...prev.lastVotedByContestant,
        [contestant.id]: nowIso,
      },
      votes: [
        {
          id: `vote-${Date.now().toString(36)}`,
          contestantId: contestant.id,
          timestamp: nowIso,
          voterToken: prev.voterToken,
          source: new URLSearchParams(window.location.search).get('id') === contestant.id ? 'referral' : 'direct',
          flagged: suspicion.flagged,
          flagReason: suspicion.reason,
        },
        ...prev.votes.slice(0, 299),
      ],
    }));

    notify(copy.toasts.voteSuccess.replace('{name}', contestant.name));
  };

  const handleTrackShare = (contestantId: string) => {
    setState((prev) => ({
      ...prev,
      contestants: prev.contestants.map((c) =>
        c.id === contestantId ? { ...c, shares: c.shares + 1 } : c,
      ),
    }));
  };

  const handleSubmitEntry = (input: EntrySubmissionInput) => {
    setState((prev) => {
      const targetIndex = input.slotId
        ? prev.contestants.findIndex((c) => c.id === input.slotId && c.isOpenSlot)
        : prev.contestants.findIndex((c) => c.isOpenSlot);

      const tones: Array<'gold' | 'violet' | 'blue'> = ['gold', 'violet', 'blue'];
      const accentTone = tones[prev.contestants.length % tones.length];
      const nowIso = new Date().toISOString();

      if (targetIndex >= 0) {
        const slot = prev.contestants[targetIndex];
        const newId = slugifyContestantId(input.name, slot.slotNumber);
        const updated: Contestant = {
          ...slot,
          id: newId,
          name: input.name,
          city: input.city,
          category: input.category,
          bio: input.bio,
          photoUrl: input.photoDataUrl,
          votes: 0,
          recentVotes: 0,
          referrals: 0,
          shares: 0,
          status: 'approved',
          isDemo: false,
          isOpenSlot: false,
          createdAt: nowIso,
          accentTone,
        };
        const nextList = prev.contestants.slice();
        nextList[targetIndex] = updated;
        return { ...prev, contestants: nextList };
      }

      const nextSlotNumber = prev.contestants.length + 1;
      const newEntry: Contestant = {
        id: slugifyContestantId(input.name, nextSlotNumber),
        slotNumber: nextSlotNumber,
        name: input.name,
        city: input.city,
        category: input.category,
        bio: input.bio,
        photoUrl: input.photoDataUrl,
        votes: 0,
        recentVotes: 0,
        referrals: 0,
        shares: 0,
        status: 'approved',
        isDemo: false,
        isOpenSlot: false,
        createdAt: nowIso,
        suspiciousCount: 0,
        accentTone,
      };
      return { ...prev, contestants: [...prev.contestants, newEntry] };
    });

    notify(copy.uploadModal.successToast);
  };

  const handleUpdateContestant = (id: string, patch: Partial<Contestant>) => {
    setState((prev) => ({
      ...prev,
      contestants: prev.contestants.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const handleDeleteContestant = (id: string) => {
    setState((prev) => ({
      ...prev,
      contestants: prev.contestants.filter((c) => c.id !== id),
    }));
    if (selectedContestantId === id) setSelectedContestantId(null);
  };

  const handleUpdateSettings = (patch: Partial<CompetitionSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleUpdateAdSlot = (id: AdSlotConfig['id'], patch: Partial<AdSlotConfig>) => {
    setState((prev) => ({
      ...prev,
      adSlots: prev.adSlots.map((slot) => (slot.id === id ? { ...slot, ...patch } : slot)),
    }));
  };

  const handleClearVoteFlag = (voteId: string) => {
    setState((prev) => ({
      ...prev,
      votes: prev.votes.map((v) => (v.id === voteId ? { ...v, flagged: false } : v)),
    }));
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
  };

  const openFreeUpload = (slot: Contestant | null = null) => {
    setUploadTargetSlot(slot);
    setUploadOpen(true);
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
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
        onOpenUpload={() => openFreeUpload(null)}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <main className="relative z-10">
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
                        ? `WIN $${state.settings.prizeAmountUsd} USD IN ${state.settings.durationDays} DAYS`
                        : `${state.settings.durationDays} दिनों में $${state.settings.prizeAmountUsd} USD जीतें`}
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
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e8c373] to-[#f4dfa8] px-6 py-3 text-sm font-bold text-[#140e04] shadow-[0_14px_34px_-10px_rgba(232,195,115,0.55)] hover:brightness-105 transition whitespace-nowrap"
                  >
                    <span>{copy.hero.exploreCta}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => openFreeUpload(null)}
                    className="inline-flex items-center rounded-xl border border-white/16 bg-white/[0.05] px-6 py-3 text-sm font-semibold text-white hover:border-[#e8c373]/50 hover:bg-white/[0.1] transition whitespace-nowrap"
                  >
                    {copy.hero.enterCta}
                  </button>
                </div>

                <p className="hero-stagger mt-4 max-w-lg text-xs leading-relaxed text-slate-400">
                  {copy.hero.eligibilityNote}
                </p>
              </div>

              {/* Right 3D WebGL Globe + Crown + $100 Medallion Column */}
              <div className="relative lg:col-span-5">
                <div className="relative mx-auto h-[380px] w-full max-w-[460px] sm:h-[460px]">
                  <HeroScene3D />
                </div>
                <p className="mt-1 text-center text-xs text-slate-500">{copy.hero.sceneHint}</p>
              </div>
            </div>

            {/* Full-width KPI Strip below hero split */}
            <div className="mt-10 grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-[#070b18]/80 p-5 sm:grid-cols-4">
              <div>
                <div className="font-mono-num text-2xl font-bold text-white">
                  {state.contestants.length}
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
                  ${state.settings.prizeAmountUsd}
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
                  <PrizeCoin3D prizeAmountUsd={state.settings.prizeAmountUsd} />
                  <p className="mt-2 text-xs text-amber-100/70">{copy.vault.coinCaption}</p>
                </div>

                <div className="lg:col-span-7">
                  <p className="text-sm font-medium text-[#f7dfa3]">{copy.vault.kicker}</p>
                  <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                    {lang === 'en'
                      ? `WIN $${state.settings.prizeAmountUsd} USD. THE WORLD DECIDES.`
                      : `$${state.settings.prizeAmountUsd} USD जीतें। दुनिया तय करती है।`}
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-slate-300">
                    {copy.vault.subtitle}
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 border-y border-white/10 py-5">
                    <div>
                      <div className="text-xs text-slate-400">{copy.vault.prizeLabel}</div>
                      <div className="mt-1 font-mono-num text-xl font-bold text-[#f7dfa3]">
                        ${state.settings.prizeAmountUsd} USD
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
                      className="rounded-xl border border-[#e8c373]/40 bg-[#e8c373]/10 px-5 py-2.5 text-sm font-semibold text-[#f7dfa3] hover:bg-[#e8c373]/20 transition-colors"
                    >
                      {copy.vault.termsAction}
                    </a>
                    <button
                      type="button"
                      onClick={() => openFreeUpload(null)}
                      className="rounded-xl bg-gradient-to-r from-[#e8c373] to-[#f4dfa8] px-5 py-2.5 text-sm font-bold text-[#140e04] hover:brightness-105 transition"
                    >
                      {copy.hero.enterCta}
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

        {/* 4. LIVE COMPETITION CATEGORIES & 15 CONTESTANT SLOTS */}
        <ContestantGrid
          copy={copy}
          lang={lang}
          contestants={visibleContestants}
          rankMap={rankMap}
          activeCategory={activeCategory}
          searchQuery={searchQuery}
          onSelectCategory={setActiveCategory}
          onSearchChange={setSearchQuery}
          onOpenVoteModal={(c) => setSelectedContestantId(c.id)}
          onOpenUploadForSlot={(slot) => openFreeUpload(slot)}
          adMiddleConfig={getAdSlot('ad-middle')}
        />

        {/* Ad slot #3: Below Categories */}
        <div className="px-4 sm:px-6">
          <AdSlot config={getAdSlot('ad-category')} copy={copy.ads} />
        </div>

        {/* 5. PODIUM, 6. RISING CONTENDERS, 7. GLOBAL LEADERBOARD */}
        <PodiumAndLeaderboard
          copy={copy}
          lang={lang}
          ranked={ranked}
          rising={rising}
          adRisingConfig={getAdSlot('ad-rising')}
          adLeaderboardConfig={getAdSlot('ad-leaderboard')}
          onOpenVoteModal={(c) => setSelectedContestantId(c.id)}
        />

        {/* 8. HOW IT WORKS, 9. RULES, 10. FAQ, 11. FOOTER */}
        <InfoSections
          copy={copy}
          adHowConfig={getAdSlot('ad-how')}
          adBottomConfig={getAdSlot('ad-bottom')}
          adFooterConfig={getAdSlot('ad-footer')}
          onOpenAdmin={() => setAdminOpen(true)}
        />
      </main>

      {/* Modals */}
      <VotingModal
        contestant={selectedContestant}
        rank={selectedContestant ? (rankMap.get(selectedContestant.id) ?? 0) : 0}
        copy={copy}
        lang={lang}
        prizeAmountUsd={state.settings.prizeAmountUsd}
        cooldownHours={state.settings.voteCooldownHours}
        lastVotedByContestant={state.lastVotedByContestant}
        onClose={() => setSelectedContestantId(null)}
        onVote={handleVote}
        onTrackShare={handleTrackShare}
        onNotify={notify}
      />

      <UploadModal
        isOpen={uploadOpen}
        targetSlot={uploadTargetSlot}
        copy={copy}
        onClose={() => setUploadOpen(false)}
        onSubmitEntry={handleSubmitEntry}
      />

      <AdminPanel
        isOpen={adminOpen}
        state={state}
        copy={copy}
        lang={lang}
        onClose={() => setAdminOpen(false)}
        onSetPasscodeHash={handleSetPasscodeHash}
        onUpdateContestant={handleUpdateContestant}
        onDeleteContestant={handleDeleteContestant}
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
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-[#e8c373]/40 bg-[#0b1020]/95 px-4 py-3 text-sm font-medium text-white shadow-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
