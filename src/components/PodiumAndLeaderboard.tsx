import { ArrowRight, Camera, Crown, Share2, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TranslationDict } from '../data/translations';
import type { AdSlotConfig, Contestant, Language } from '../types';
import type { RankedContestant } from '../utils/votingLogic';
import { formatVoteCount } from '../utils/votingLogic';
import { AdSlot } from './AdSlot';
import { ContestantArtwork } from './ContestantArtwork';
import { TiltCard } from './TiltCard';

interface PodiumAndLeaderboardProps {
  copy: TranslationDict;
  lang: Language;
  ranked: RankedContestant[];
  rising: RankedContestant[];
  adMiddleConfig: AdSlotConfig;
  adRisingConfig: AdSlotConfig;
  adLeaderboardConfig: AdSlotConfig;
  onOpenVoteModal: (c: Contestant) => void;
  onOpenParticipate: () => void;
}

type SortKey = 'votes' | 'referrals' | 'recent';

export function PodiumAndLeaderboard({
  copy,
  lang,
  ranked,
  rising,
  adMiddleConfig,
  adRisingConfig,
  adLeaderboardConfig,
  onOpenVoteModal,
  onOpenParticipate,
}: PodiumAndLeaderboardProps) {
  const [sortBy, setSortBy] = useState<SortKey>('votes');

  const topThree = ranked.slice(0, 3);
  // Display order: 2nd (left), 1st (center elevated), 3rd (right)
  const podiumOrder: Array<{ item: RankedContestant; place: 1 | 2 | 3 }> = [];
  if (topThree[1]) podiumOrder.push({ item: topThree[1], place: 2 });
  if (topThree[0]) podiumOrder.push({ item: topThree[0], place: 1 });
  if (topThree[2]) podiumOrder.push({ item: topThree[2], place: 3 });

  const sortedLeaderboard = useMemo(() => {
    const copyArr = ranked.slice();
    if (sortBy === 'referrals') {
      copyArr.sort((a, b) => b.referrals - a.referrals || b.votes - a.votes);
    } else if (sortBy === 'recent') {
      copyArr.sort((a, b) => b.recentVotes - a.recentVotes || b.votes - a.votes);
    }
    return copyArr;
  }, [ranked, sortBy]);

  return (
    <>
      {/* 5. Top 3 Winners Podium */}
      <section id="podium" className="relative scroll-mt-24 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-sm font-medium text-[#e8c373]">{copy.podium.kicker}</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {copy.podium.title}
            </h2>
            <p className="mt-3 text-base text-slate-400">{copy.podium.subtitle}</p>
          </div>

          <div className="perspective-1200 mt-14">
            <div className="podium-stage grid grid-cols-1 gap-6 md:grid-cols-3 md:items-end">
              {podiumOrder.map(({ item, place }) => {
                const colClass =
                  place === 1
                    ? 'podium-column-1 min-h-[340px] md:min-h-[460px]'
                    : place === 2
                      ? 'podium-column-2 min-h-[340px] md:min-h-[400px]'
                      : 'podium-column-3 min-h-[340px] md:min-h-[370px]';
                const label =
                  place === 1
                    ? copy.podium.first
                    : place === 2
                      ? copy.podium.second
                      : copy.podium.third;
                const accentText =
                  place === 1
                    ? 'text-[#f7dfa3]'
                    : place === 2
                      ? 'text-slate-200'
                      : 'text-[#e8b187]';

                return (
                  <TiltCard
                    key={item.id}
                    maxTilt={5}
                    className={`contain-card rounded-3xl p-6 flex flex-col justify-between ${colClass} ${
                      place === 1 ? 'order-first md:order-none' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-semibold tracking-wide ${accentText}`}>
                          {label}
                        </span>
                        {place === 1 && (
                          <Crown className="h-5 w-5 text-[#f7dfa3]" aria-hidden="true" />
                        )}
                      </div>

                      <div className="mt-5 flex items-center gap-4">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-white/15">
                          <ContestantArtwork
                            name={item.name}
                            category={item.category}
                            photoUrl={item.photoUrl}
                            slotNumber={item.slotNumber}
                            isOpenSlot={false}
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-2xl font-bold text-white truncate">
                            {item.name}
                          </h3>
                          <div className="text-xs text-slate-300">{item.city}</div>
                          <div className="mt-1 text-xs text-slate-400">
                            {copy.categories.items[item.category]}
                            {item.isDemo ? ` · ${copy.categories.demoTag}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 border-t border-white/10 pt-5">
                        <div className="flex items-baseline justify-between">
                          <span className={`font-mono-num text-3xl font-bold ${accentText}`}>
                            {formatVoteCount(item.votes, lang)}
                          </span>
                          <span className="text-xs text-slate-400">
                            {copy.categories.votesUnit}
                          </span>
                        </div>
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(
                                12,
                                Math.round((item.votes / Math.max(1, topThree[0]?.votes ?? 1)) * 100),
                              )}%`,
                              background:
                                place === 1
                                  ? 'linear-gradient(90deg,#d8a84e,#f8e4a8)'
                                  : place === 2
                                    ? 'linear-gradient(90deg,#94a3b8,#e2e8f0)'
                                    : 'linear-gradient(90deg,#b87442,#e8b187)',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenVoteModal(item)}
                      className="tap-spring mt-6 min-h-[48px] w-full rounded-xl border border-white/16 bg-white/[0.08] px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.15]"
                    >
                      {copy.podium.voteNow}
                    </button>
                  </TiltCard>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Ad slot #4: Display Banner 300x250 right below the 3D Podium */}
      <div className="px-4 sm:px-6">
        <AdSlot config={adMiddleConfig} copy={copy.ads} />
      </div>

      {/* 6. Rising Contenders */}
      <section id="rising" className="relative scroll-mt-24 px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-[#a78bfa]">{copy.rising.kicker}</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {copy.rising.title}
            </h2>
            <p className="mt-2 text-sm text-slate-400">{copy.rising.subtitle}</p>
          </div>

          {rising.length > 0 && (
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rising.map((item) => (
                <TiltCard
                  key={item.id}
                  maxTilt={5}
                  glowColor="rgba(139, 92, 246, 0.22)"
                  className="glass-surface contain-card flex flex-col justify-between rounded-2xl p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-bold text-[#f7dfa3]">
                      Rank #{item.rank}
                    </span>
                    {item.isDemo && (
                      <span className="font-mono-num text-[11px] font-semibold text-amber-200/80">
                        {copy.categories.demoTag}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-3.5">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/12">
                      <ContestantArtwork
                        name={item.name}
                        category={item.category}
                        photoUrl={item.photoUrl}
                        slotNumber={item.slotNumber}
                        isOpenSlot={false}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-lg font-bold text-white truncate">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {copy.categories.items[item.category]}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-4 text-xs">
                    <span className="inline-flex items-center gap-1 font-mono-num font-bold text-[#f7dfa3]">
                      <TrendingUp className="h-3.5 w-3.5 text-[#c4b5fd]" aria-hidden="true" />
                      {formatVoteCount(item.votes, lang)} {copy.rising.momentumLabel}
                    </span>
                    <span className="font-mono-num text-slate-300">
                      {item.referrals} {copy.rising.referralsLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenVoteModal(item)}
                    className="tap-spring mt-4 min-h-[48px] w-full rounded-lg bg-white/[0.06] px-3 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-white/[0.12]"
                  >
                    {copy.categories.voteBtn}
                  </button>
                </TiltCard>
              ))}
            </div>
          )}

          {/* Wide Thick-Bordered Glowing Gold Participate Callout Card */}
          <div className="mt-10">
            <button
              type="button"
              onClick={onOpenParticipate}
              className="banner-participate-glow tap-spring group flex w-full flex-col items-center justify-between gap-6 rounded-3xl p-7 sm:flex-row sm:px-10 sm:py-8 text-center sm:text-left"
            >
              <div className="relative z-10 flex flex-col sm:flex-row items-center gap-5">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fde68a] via-[#fbbf24] to-[#d97706] text-[#080502] shadow-[0_12px_30px_-6px_rgba(251,191,36,0.75)] ring-2 ring-[#fef3c7]/70">
                  <span className="flex flex-col items-center justify-center leading-none" aria-hidden="true">
                    <Crown className="h-4 w-4 stroke-[2.5] -mb-0.5" />
                    <Camera className="h-6 w-6 stroke-[2.3]" />
                  </span>
                </span>
                <div>
                  <span className="block font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#fde68a] group-hover:text-white transition-colors">
                    {copy.rising.participateCallout}
                  </span>
                  <span className="mt-1 block text-sm sm:text-base text-amber-100/85">
                    {copy.rising.participateCalloutSub}
                  </span>
                </div>
              </div>
              <span className="btn-participate relative z-10 inline-flex shrink-0 items-center gap-2 rounded-xl px-7 py-3.5 text-sm sm:text-base font-extrabold whitespace-nowrap">
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <Crown className="h-4 w-4 stroke-[2.5] text-[#080502]" />
                  <Camera className="h-4 w-4 stroke-[2.5] text-[#080502]" />
                </span>
                <span>{copy.hero.enterCta}</span>
                <ArrowRight className="h-4 w-4 stroke-[2.5] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </button>
          </div>

          {/* Ad slot #6: Rising Contenders */}
          <div className="mt-8">
            <AdSlot config={adRisingConfig} copy={copy.ads} />
          </div>
        </div>
      </section>

      {/* 7. Global Leaderboard */}
      <section id="leaderboard" className="relative scroll-mt-24 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#60a5fa]">{copy.leaderboard.kicker}</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {copy.leaderboard.title}
              </h2>
              <p className="mt-2 text-sm text-slate-400">{copy.leaderboard.subtitle}</p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#080d1a] p-1 self-start sm:self-auto">
              {(
                [
                  { id: 'votes', label: copy.leaderboard.sortVotes },
                  { id: 'referrals', label: copy.leaderboard.sortReferrals },
                  { id: 'recent', label: copy.leaderboard.sortRecent },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={`tap-spring min-h-[44px] sm:min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    sortBy === opt.id
                      ? 'bg-[#e8c373] text-[#140e04] font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="glass-surface mt-8 overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                    <th className="px-5 py-4">{copy.leaderboard.rank}</th>
                    <th className="px-5 py-4">{copy.leaderboard.contestant}</th>
                    <th className="px-5 py-4">{copy.leaderboard.category}</th>
                    <th className="px-5 py-4 text-right">{copy.leaderboard.votes}</th>
                    <th className="px-5 py-4 text-right">{copy.leaderboard.referrals}</th>
                    <th className="px-5 py-4 text-right">{copy.leaderboard.action}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {sortedLeaderboard.map((c, idx) => (
                    <tr
                      key={c.id}
                      className="transition-colors hover:bg-white/[0.03]"
                    >
                      <td className="px-5 py-4 font-mono-num text-sm font-bold text-[#f7dfa3]">
                        #{String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/12">
                            <ContestantArtwork
                              name={c.name}
                              category={c.category}
                              photoUrl={c.photoUrl}
                              slotNumber={c.slotNumber}
                              isOpenSlot={false}
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 font-medium text-white">
                              <span>{c.name}</span>
                              {c.isDemo && (
                                <span className="font-mono-num text-[11px] text-amber-200/80">
                                  {copy.categories.demoTag}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400">{c.city}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-300">
                        {copy.categories.items[c.category]}
                      </td>
                      <td className="px-5 py-4 text-right font-mono-num text-sm font-semibold text-[#f7dfa3] whitespace-nowrap">
                        {formatVoteCount(c.votes, lang)}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          {copy.categories.votesUnit}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right font-mono-num text-sm text-slate-300">
                        {formatVoteCount(c.referrals, lang)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenVoteModal(c)}
                            className="tap-spring inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#e8c373]/15 px-3.5 py-1.5 text-xs font-semibold text-[#f7dfa3] hover:bg-[#e8c373]/25"
                          >
                            {copy.leaderboard.vote}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenVoteModal(c)}
                            aria-label={`${copy.leaderboard.share} ${c.name}`}
                            className="tap-spring inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/12 p-1.5 text-slate-300 hover:border-white/25 hover:text-white"
                          >
                            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Ad slot #5: Below Leaderboard */}
          <div className="mt-8">
            <AdSlot config={adLeaderboardConfig} copy={copy.ads} />
          </div>
        </div>
      </section>
    </>
  );
}
