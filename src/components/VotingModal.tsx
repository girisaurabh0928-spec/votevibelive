import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { TranslationDict } from '../data/translations';
import type { Contestant, Language } from '../types';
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
import { ContestantArtwork } from './ContestantArtwork';

interface VotingModalProps {
  contestant: Contestant | null;
  rank: number;
  copy: TranslationDict;
  lang: Language;
  prizeAmountUsd: number;
  cooldownHours: number;
  lastVotedByContestant: Record<string, string>;
  onClose: () => void;
  onVote: (contestant: Contestant) => void;
  onTrackShare: (contestantId: string) => void;
  onNotify: (msg: string) => void;
}

export function VotingModal({
  contestant,
  rank,
  copy,
  lang,
  prizeAmountUsd,
  cooldownHours,
  lastVotedByContestant,
  onClose,
  onVote,
  onTrackShare,
  onNotify,
}: VotingModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!contestant) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [contestant, onClose]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://votevibelive.com';

  const shareUrl = useMemo(() => {
    if (!contestant) return '';
    return buildShareUrl(contestant.id, origin, 'share');
  }, [contestant, origin]);

  const shareMessage = useMemo(() => {
    if (!contestant) return '';
    const catLabel = copy.categories.items[contestant.category];
    return formatShareMessage(copy.votingModal.shareMessageTemplate, contestant, catLabel);
  }, [contestant, copy]);

  const fullShareText = useMemo(
    () => (contestant ? buildFullShareText(shareMessage, shareUrl) : ''),
    [contestant, shareMessage, shareUrl],
  );

  const socialLinks = useMemo(() => {
    if (!contestant) return null;
    return buildSocialShareLinks(shareUrl, shareMessage);
  }, [contestant, shareUrl, shareMessage]);

  if (!contestant || !socialLinks) return null;

  const cooldown = canCastVote(contestant.id, lastVotedByContestant, cooldownHours);
  const categoryLabel = copy.categories.items[contestant.category];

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voting-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-surface-gold relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-5 sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.votingModal.close}
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/40 text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Portrait */}
          <div className="md:col-span-5">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0a0f1f]">
              <ContestantArtwork
                name={contestant.name}
                category={contestant.category}
                photoUrl={contestant.photoUrl}
                slotNumber={contestant.slotNumber}
                isOpenSlot={false}
                loading="eager"
              />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs">
                <span className="font-mono-num font-semibold text-[#f7dfa3]">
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

          {/* Info, Ballot & Viral Sharing */}
          <div className="flex flex-col justify-between md:col-span-7">
            <div>
              <div className="text-xs font-medium text-[#e8c373]">{categoryLabel}</div>
              <h2
                id="voting-modal-title"
                className="mt-1 font-display text-3xl font-bold tracking-tight text-white"
              >
                {contestant.name}
              </h2>
              <div className="mt-0.5 text-sm text-slate-400">{contestant.city}</div>

              <p className="mt-4 text-sm leading-relaxed text-slate-200">{contestant.bio}</p>

              {contestant.isDemo && (
                <p className="mt-3 rounded-xl border border-amber-300/25 bg-amber-400/[0.06] px-3.5 py-2 text-xs text-amber-200/90">
                  {copy.votingModal.demoDisclaimer}
                </p>
              )}

              {/* Metrics */}
              <div className="mt-5 grid grid-cols-3 gap-3 border-y border-white/10 py-4 text-center">
                <div>
                  <div className="font-mono-num text-2xl font-bold text-[#f7dfa3]">
                    {formatVoteCount(contestant.votes, lang)}
                  </div>
                  <div className="text-[11px] text-slate-400">{copy.categories.votesUnit}</div>
                </div>
                <div>
                  <div className="font-mono-num text-2xl font-bold text-white">
                    {formatVoteCount(contestant.referrals, lang)}
                  </div>
                  <div className="text-[11px] text-slate-400">{copy.votingModal.referralsText}</div>
                </div>
                <div>
                  <div className="font-mono-num text-2xl font-bold text-slate-200">
                    {formatVoteCount(contestant.shares, lang)}
                  </div>
                  <div className="text-[11px] text-slate-400">{copy.votingModal.sharesText}</div>
                </div>
              </div>

              {/* Vote Button */}
              <button
                type="button"
                disabled={!cooldown.allowed}
                onClick={() => onVote(contestant)}
                className={`mt-5 min-h-[48px] w-full rounded-xl px-5 py-3 text-sm font-bold transition ${
                  cooldown.allowed
                    ? 'bg-gradient-to-r from-[#e8c373] to-[#f7e1a8] text-[#140e04] shadow-[0_12px_32px_-10px_rgba(232,195,115,0.6)] hover:brightness-105'
                    : 'cursor-not-allowed border border-emerald-400/45 bg-emerald-500/15 text-emerald-100 opacity-95'
                }`}
              >
                {cooldown.allowed
                  ? formatVoteButtonLabel(copy.votingModal.castVote, contestant.name)
                  : formatVoteButtonLabel(copy.votingModal.votedCooldown, contestant.name)}
              </button>
              <p className="mt-2 text-[11px] text-slate-400">
                {cooldown.allowed ? copy.votingModal.localLimitNote : copy.spotlight.deviceAlreadyVerified}
              </p>
            </div>

            {/* Share-first panel */}
            <div className="mt-5 border-t border-white/10 pt-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Share2 className="h-3.5 w-3.5 text-[#e8c373]" aria-hidden="true" />
                <span>{copy.votingModal.shareSectionTitle}</span>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <label htmlFor="share-url-input" className="sr-only">
                  {copy.votingModal.shareUrlLabel}
                </label>
                <input
                  id="share-url-input"
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="min-w-0 flex-1 rounded-lg border border-white/12 bg-black/40 px-3 py-2 font-mono-num text-xs text-slate-300"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.08] px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.15] transition-colors"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? copy.votingModal.copied : copy.votingModal.copyLink}</span>
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={socialLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTrackShare(contestant.id)}
                  className="inline-flex flex-1 min-w-[116px] items-center justify-center gap-1.5 rounded-lg bg-[#16a34a] px-3 py-2 text-xs font-bold text-white hover:bg-[#15803d] transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.votingModal.whatsapp}</span>
                </a>
                <a
                  href={socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTrackShare(contestant.id)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.12] transition-colors"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.votingModal.facebook}</span>
                </a>
                <a
                  href={socialLinks.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTrackShare(contestant.id)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.12] transition-colors"
                >
                  <span>{copy.votingModal.twitter}</span>
                </a>
                <a
                  href={socialLinks.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTrackShare(contestant.id)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.12] transition-colors"
                >
                  <Send className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.votingModal.telegram}</span>
                </a>
              </div>

              <button
                type="button"
                onClick={handleDownload}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#e8c373]/30 bg-[#e8c373]/[0.06] px-3 py-2 text-xs font-semibold text-[#f7dfa3] hover:bg-[#e8c373]/[0.14] transition-colors"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.votingModal.downloadCard}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
