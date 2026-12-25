import {
  ArrowDown,
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MessageCircle,
  Send,
  Share2,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { TranslationDict } from '../data/translations';
import type { AdSlotConfig, Contestant, Language } from '../types';
import { downloadContestantShareCard } from '../utils/shareCard';
import {
  buildFullShareText,
  buildShareUrl,
  buildSocialShareLinks,
  canCastVote,
  formatShareMessage,
  formatVoteButtonLabel,
  formatVoteCount,
} from '../utils/votingLogic';
import { AdSlot } from './AdSlot';
import { ContestantArtwork } from './ContestantArtwork';
import { TiltCard } from './TiltCard';

interface VoteSpotlightProps {
  contestant: Contestant;
  rank: number;
  copy: TranslationDict;
  lang: Language;
  prizeAmountUsd: number;
  cooldownHours: number;
  lastVotedByContestant: Record<string, string>;
  isDeviceLocked: boolean;
  adVoteTopConfig: AdSlotConfig;
  adVoteMiddleConfig: AdSlotConfig;
  onVerifyCanVote: (contestant: Contestant) => Promise<boolean>;
  onVote: (contestant: Contestant) => Promise<{ ok: boolean; reason?: 'already-locked' | 'sync-fallback' }>;
  onTrackShare: (contestantId: string) => void;
  onBackToAll: () => void;
  onNotify: (msg: string) => void;
}

export function VoteSpotlight({
  contestant,
  rank,
  copy,
  lang,
  prizeAmountUsd,
  cooldownHours,
  lastVotedByContestant,
  isDeviceLocked,
  adVoteTopConfig,
  adVoteMiddleConfig,
  onVerifyCanVote,
  onVote,
  onTrackShare,
  onBackToAll,
  onNotify,
}: VoteSpotlightProps) {
  const [copied, setCopied] = useState(false);
  const [isCheckingLock, setIsCheckingLock] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifySecondsLeft, setVerifySecondsLeft] = useState(3);
  const [voteConfirmed, setVoteConfirmed] = useState(false);
  const [blockedByDevice, setBlockedByDevice] = useState(false);
  const [showPointsBurst, setShowPointsBurst] = useState(false);
  const burstTimerRef = useRef<number | null>(null);
  const verifyTimerRef = useRef<number | null>(null);
  const verifyIntervalRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = null;
    }
    if (verifyTimerRef.current !== null) {
      window.clearTimeout(verifyTimerRef.current);
      verifyTimerRef.current = null;
    }
    if (verifyIntervalRef.current !== null) {
      window.clearInterval(verifyIntervalRef.current);
      verifyIntervalRef.current = null;
    }
  };

  useEffect(() => {
    // Reset verification & confirmation state whenever contestant changes
    clearTimers();
    setIsCheckingLock(false);
    setIsVerifying(false);
    setVerifySecondsLeft(3);
    setVoteConfirmed(false);
    setBlockedByDevice(false);
    setShowPointsBurst(false);
    return clearTimers;
  }, [contestant.id]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://votevibelive.com';

  const shareUrl = useMemo(
    () => buildShareUrl(contestant.id, origin, 'share'),
    [contestant.id, origin],
  );

  const categoryLabel = copy.categories.items[contestant.category];

  const shareMessage = useMemo(
    () => formatShareMessage(copy.votingModal.shareMessageTemplate, contestant, categoryLabel),
    [contestant, categoryLabel, copy.votingModal.shareMessageTemplate],
  );

  const fullShareText = useMemo(
    () => buildFullShareText(shareMessage, shareUrl),
    [shareMessage, shareUrl],
  );

  const socialLinks = useMemo(
    () => buildSocialShareLinks(shareUrl, shareMessage),
    [shareUrl, shareMessage],
  );

  const cooldown = canCastVote(contestant.id, lastVotedByContestant, cooldownHours);
  const isVotedState = voteConfirmed || isDeviceLocked || blockedByDevice || !cooldown.allowed;

  const handleVerifiedVoteClick = async () => {
    if (isVerifying || isCheckingLock) return;
    if (isVotedState) {
      onNotify(copy.spotlight.deviceAlreadyVerified);
      return;
    }

    setIsCheckingLock(true);
    const allowed = await onVerifyCanVote(contestant);
    setIsCheckingLock(false);
    if (!allowed) {
      setBlockedByDevice(true);
      return;
    }

    clearTimers();
    setIsVerifying(true);
    setVerifySecondsLeft(3);

    verifyIntervalRef.current = window.setInterval(() => {
      setVerifySecondsLeft((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);

    verifyTimerRef.current = window.setTimeout(async () => {
      if (verifyIntervalRef.current !== null) {
        window.clearInterval(verifyIntervalRef.current);
        verifyIntervalRef.current = null;
      }
      verifyTimerRef.current = null;

      try {
        const result = await onVote(contestant);
        setIsVerifying(false);
        if (result.ok) {
          setVoteConfirmed(true);
          setShowPointsBurst(true);
          burstTimerRef.current = window.setTimeout(() => {
            setShowPointsBurst(false);
            burstTimerRef.current = null;
          }, 2200);
        } else if (result.reason === 'already-locked') {
          setBlockedByDevice(true);
        }
      } catch {
        setIsVerifying(false);
      }
    }, 3000);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullShareText);
      setCopied(true);
      onTrackShare(contestant.id);
      onNotify(copy.toasts.linkCopied);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify(fullShareText);
    }
  };

  const handleDownload = async () => {
    await downloadContestantShareCard(contestant, categoryLabel, rank || 1, prizeAmountUsd, shareUrl, lang);
    onTrackShare(contestant.id);
    onNotify(copy.votingModal.cardSaved);
  };

  const handleScrollToPodium = () => {
    const podium = document.getElementById('podium');
    if (podium) {
      podium.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="vote-spotlight"
      aria-labelledby="spotlight-contestant-name"
      className="relative px-4 pt-24 pb-12 sm:px-6 lg:pt-28"
    >
      <div className="mx-auto max-w-4xl">
        {/* Top Navigation Back Action */}
        <div className="mb-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToAll}
            className="btn-vote-others tap-spring inline-flex min-h-[48px] items-center justify-center rounded-xl px-5 py-2.5 font-display text-sm sm:text-[15px] font-bold tracking-tight whitespace-nowrap"
          >
            <span>{copy.spotlight.voteOthersBtn}</span>
          </button>
          <span className="text-xs font-medium text-[#e8c373] text-right">{copy.spotlight.kicker}</span>
        </div>

        {/* Policy-Safe Top Advertisement Slot (#ad-vote-top) */}
        <AdSlot config={adVoteTopConfig} copy={copy.ads} compact />

        {/* Large 3D Glass Contestant Card */}
        <TiltCard
          maxTilt={4}
          glowColor="rgba(232, 195, 115, 0.25)"
          className="glass-surface-gold mt-6 overflow-hidden rounded-3xl p-5 sm:p-8"
        >
          <div className="grid grid-cols-1 gap-7 md:grid-cols-12 md:items-center">
            <div className="md:col-span-6">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#090d1b] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]">
                <ContestantArtwork
                  name={contestant.name}
                  category={contestant.category}
                  photoUrl={contestant.photoUrl}
                  slotNumber={contestant.slotNumber}
                  isOpenSlot={false}
                  loading="eager"
                />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs">
                  <span className="font-mono-num text-sm font-bold text-[#f7dfa3]">
                    {copy.votingModal.rankPrefix} #{rank || '—'}
                  </span>
                  {contestant.isDemo && (
                    <span className="font-mono-num font-semibold text-amber-200">
                      {copy.categories.demoTag}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="md:col-span-6 flex flex-col justify-center">
              <div className="text-xs font-semibold tracking-wide text-[#e8c373]">
                {categoryLabel}
              </div>
              <h1
                id="spotlight-contestant-name"
                className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl"
              >
                {contestant.name}
              </h1>
              {contestant.city && (
                <p className="mt-1.5 text-sm text-slate-400">{contestant.city}</p>
              )}
              {contestant.bio && (
                <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-200">
                  {contestant.bio}
                </p>
              )}

              {contestant.isDemo && (
                <p className="mt-4 rounded-xl border border-amber-300/25 bg-amber-400/[0.06] px-4 py-2.5 text-xs text-amber-200/90">
                  {copy.votingModal.demoDisclaimer}
                </p>
              )}

              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 text-center">
                <div>
                  <div className="font-mono-num text-3xl font-bold text-[#f7dfa3]">
                    {formatVoteCount(contestant.votes, lang)}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">{copy.categories.votesUnit}</div>
                </div>
                <div>
                  <div className="font-mono-num text-2xl font-bold text-white">
                    {formatVoteCount(contestant.referrals, lang)}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {copy.votingModal.referralsText}
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-2xl font-bold text-slate-200">
                    {formatVoteCount(contestant.shares, lang)}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">{copy.votingModal.sharesText}</div>
                </div>
              </div>
            </div>
          </div>
        </TiltCard>

        {/* Policy-Safe Native Advertisement Container (#ad-vote-middle) above Vote button with 16px safe spacing */}
        <div className="mt-6 mb-4">
          <AdSlot config={adVoteMiddleConfig} copy={copy.ads} className="my-0" />
        </div>

        {/* Safely Spaced Action & Share Card */}
        <div className="glass-surface relative rounded-3xl p-6 sm:p-8">
          {showPointsBurst && (
            <div
              role="status"
              aria-live="polite"
              className="vote-points-burst pointer-events-none absolute left-1/2 top-0 z-20 inline-flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-[#fde68a] bg-gradient-to-r from-[#fde68a] via-[#fbbf24] to-[#d97706] px-5 py-2 font-display text-sm sm:text-base font-extrabold text-[#080502]"
            >
              <Sparkles className="h-4 w-4 stroke-[2.4]" aria-hidden="true" />
              <span>{copy.spotlight.pointsAddedBurst}</span>
            </div>
          )}

          {/* Primary 3-Second Verified Vote CTA */}
          <button
            type="button"
            onClick={() => void handleVerifiedVoteClick()}
            disabled={isVerifying || isCheckingLock || isVotedState}
            aria-busy={isVerifying || isCheckingLock}
            className={`tap-spring group relative flex min-h-[56px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl px-6 py-4 text-base font-bold ${
              isVerifying || isCheckingLock
                ? 'cursor-wait border border-[#fbbf24]/60 bg-[#fbbf24]/15 text-[#fef3c7]'
                : isVotedState
                  ? 'cursor-not-allowed border border-emerald-400/45 bg-emerald-500/15 text-emerald-100 opacity-95'
                  : 'bg-gradient-to-r from-[#e8c373] to-[#f7e1a8] text-[#140e04] shadow-[0_18px_48px_-12px_rgba(232,195,115,0.72)] hover:brightness-105'
            }`}
          >
            {isVerifying && (
              <span
                aria-hidden="true"
                className="verify-progress-fill pointer-events-none absolute inset-0 bg-gradient-to-r from-[#fbbf24]/25 via-[#fde68a]/35 to-[#d97706]/30"
              />
            )}
            <span className="relative z-10 inline-flex items-center justify-center gap-2.5">
              {(isVerifying || isCheckingLock) && (
                <Loader2 className="h-5 w-5 animate-spin text-[#fde68a]" aria-hidden="true" />
              )}
              <span>
                {isVerifying
                  ? `${copy.spotlight.verifyingLabel} (${verifySecondsLeft}s)`
                  : isVotedState
                    ? formatVoteButtonLabel(copy.spotlight.verifiedDoneBtn, contestant.name)
                    : formatVoteButtonLabel(copy.spotlight.verifiedVoteBtn, contestant.name)}
              </span>
            </span>
          </button>

          {isVotedState ? (
            <p
              role="status"
              aria-live="polite"
              className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-center text-xs sm:text-sm font-semibold text-emerald-200"
            >
              {copy.spotlight.deviceAlreadyVerified}
            </p>
          ) : (
            <p className="mt-2.5 text-center text-xs text-slate-400">
              {isVerifying ? copy.spotlight.verifyingSub : copy.votingModal.localLimitNote}
            </p>
          )}

          {/* Post-vote / navigation controls */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleScrollToPodium}
              className={`tap-spring inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold ${
                voteConfirmed
                  ? 'bg-gradient-to-r from-[#8b5cf6] to-[#3b82f6] text-white shadow-[0_12px_30px_-10px_rgba(139,92,246,0.6)] hover:brightness-110'
                  : 'border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]'
              }`}
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
              <span>{copy.spotlight.viewPodiumBtn}</span>
            </button>
            <button
              type="button"
              onClick={onBackToAll}
              className="tap-spring inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-slate-200 hover:bg-white/[0.1] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{copy.spotlight.backToAllBtn}</span>
            </button>
          </div>

          {/* Share Controls */}
          <div className="mt-7 border-t border-white/10 pt-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Share2 className="h-4 w-4 text-[#e8c373]" aria-hidden="true" />
              <span>{copy.spotlight.shareHeadline}</span>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <label htmlFor="spotlight-share-url" className="sr-only">
                {copy.votingModal.shareUrlLabel}
              </label>
              <input
                id="spotlight-share-url"
                type="text"
                readOnly
                value={shareUrl}
                className="min-w-0 flex-1 rounded-xl border border-white/12 bg-black/40 px-3.5 py-2.5 font-mono-num text-xs text-slate-300"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="tap-spring inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/[0.15]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? copy.votingModal.copied : copy.votingModal.copyLink}</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2.5">
              <a
                href={socialLinks.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackShare(contestant.id)}
                className="tap-spring inline-flex min-h-[48px] flex-1 min-w-[130px] items-center justify-center gap-1.5 rounded-xl bg-[#16a34a] px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#15803d]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{copy.votingModal.whatsapp}</span>
              </a>
              <a
                href={socialLinks.twitter}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackShare(contestant.id)}
                className="tap-spring inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-200 hover:bg-white/[0.12]"
              >
                <span>{copy.votingModal.twitter}</span>
              </a>
              <a
                href={socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackShare(contestant.id)}
                className="tap-spring inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-200 hover:bg-white/[0.12]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.votingModal.facebook}</span>
              </a>
              <a
                href={socialLinks.telegram}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onTrackShare(contestant.id)}
                className="tap-spring inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-200 hover:bg-white/[0.12]"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.votingModal.telegram}</span>
              </a>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              className="tap-spring mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#e8c373]/30 bg-[#e8c373]/[0.06] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#f7dfa3] hover:bg-[#e8c373]/[0.14]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{copy.votingModal.downloadCard}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
