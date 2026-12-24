import { Plus, Search, Share2 } from 'lucide-react';
import { CATEGORY_IDS } from '../data/translations';
import type { TranslationDict } from '../data/translations';
import type { AdSlotConfig, CategoryId, Contestant, Language } from '../types';
import { formatVoteCount } from '../utils/votingLogic';
import { AdSlot } from './AdSlot';
import { ContestantArtwork } from './ContestantArtwork';
import { TiltCard } from './TiltCard';

interface ContestantGridProps {
  copy: TranslationDict;
  lang: Language;
  contestants: Contestant[];
  rankMap: Map<string, number>;
  activeCategory: CategoryId;
  searchQuery: string;
  onSelectCategory: (cat: CategoryId) => void;
  onSearchChange: (q: string) => void;
  onOpenVoteModal: (contestant: Contestant) => void;
  onOpenUploadForSlot: (slot: Contestant) => void;
  adMiddleConfig: AdSlotConfig;
}

export function ContestantGrid({
  copy,
  lang,
  contestants,
  rankMap,
  activeCategory,
  searchQuery,
  onSelectCategory,
  onSearchChange,
  onOpenVoteModal,
  onOpenUploadForSlot,
  adMiddleConfig,
}: ContestantGridProps) {
  const firstBatch = contestants.slice(0, 6);
  const secondBatch = contestants.slice(6);

  const renderCard = (c: Contestant) => {
    const rank = rankMap.get(c.id);
    const categoryLabel = copy.categories.items[c.category];

    if (c.isOpenSlot) {
      return (
        <TiltCard
          key={c.id}
          maxTilt={5}
          glowColor="rgba(139, 92, 246, 0.2)"
          className="flex flex-col overflow-hidden rounded-2xl border border-dashed border-white/16 bg-[#080d1b]/75"
        >
          <div className="relative aspect-[3/4] w-full overflow-hidden">
            <ContestantArtwork
              name={c.name}
              category={c.category}
              photoUrl={null}
              slotNumber={c.slotNumber}
              isOpenSlot={true}
              openSlotLabel={copy.categories.openSlotLabel}
            />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#080d1b] via-[#080d1b]/70 to-transparent" />
          </div>
          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>{categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">#{String(c.slotNumber).padStart(2, '0')}</span>
              </div>
              <h3 className="mt-1.5 font-display text-lg font-semibold text-white">
                {copy.categories.openSlotTitle}
              </h3>
              <p className="mt-1 text-sm text-slate-400 line-clamp-2">{c.bio}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenUploadForSlot(c)}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#e8c373]/40 bg-[#e8c373]/10 px-4 py-2.5 text-sm font-semibold text-[#f7dfa3] hover:bg-[#e8c373]/20 transition-colors"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{copy.categories.openSlotCta}</span>
            </button>
          </div>
        </TiltCard>
      );
    }

    return (
      <TiltCard
        key={c.id}
        maxTilt={6}
        glowColor={
          c.accentTone === 'violet'
            ? 'rgba(139, 92, 246, 0.24)'
            : c.accentTone === 'blue'
              ? 'rgba(59, 130, 246, 0.24)'
              : 'rgba(232, 195, 115, 0.22)'
        }
        className="glass-surface group flex flex-col overflow-hidden rounded-2xl"
      >
        <button
          type="button"
          onClick={() => onOpenVoteModal(c)}
          aria-label={`${copy.categories.voteBtn} ${c.name}`}
          className="relative aspect-[3/4] w-full overflow-hidden text-left"
        >
          <ContestantArtwork
            name={c.name}
            category={c.category}
            photoUrl={c.photoUrl}
            slotNumber={c.slotNumber}
            isOpenSlot={false}
            className="transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060914] via-[#060914]/25 to-transparent" />
          <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                {rank && (
                  <>
                    <span className="font-mono-num font-semibold text-[#f7dfa3]">#{rank}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{categoryLabel}</span>
                {c.isDemo && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num font-semibold text-amber-200/90">
                      {copy.categories.demoTag}
                    </span>
                  </>
                )}
              </div>
              <h3 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-white">
                {c.name}
              </h3>
            </div>
            <div className="text-right">
              <div className="font-mono-num text-lg font-bold text-[#f7dfa3]">
                {formatVoteCount(c.votes, lang)}
              </div>
              <div className="text-[11px] text-slate-300">{copy.categories.votesUnit}</div>
            </div>
          </div>
        </button>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="text-xs font-medium text-slate-400">{c.city}</div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300 line-clamp-2">{c.bio}</p>
          </div>
          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenVoteModal(c)}
              className="flex-1 rounded-xl bg-gradient-to-r from-[#e8c373] to-[#f4dfa8] px-4 py-2.5 text-sm font-bold text-[#140e04] hover:brightness-105 transition whitespace-nowrap"
            >
              {copy.categories.voteBtn}
            </button>
            <button
              type="button"
              onClick={() => onOpenVoteModal(c)}
              aria-label={`${copy.categories.shareBtn} ${c.name}`}
              className="inline-flex items-center justify-center rounded-xl border border-white/14 bg-white/[0.04] px-3.5 py-2.5 text-slate-200 hover:border-[#e8c373]/50 hover:text-white transition-colors"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </TiltCard>
    );
  };

  return (
    <section id="categories" className="relative scroll-mt-24 px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#e8c373]">{copy.categories.kicker}</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {copy.categories.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-400">
              {copy.categories.subtitle}
            </p>
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <label htmlFor="contestant-search" className="sr-only">
              {copy.categories.searchPlaceholder}
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="contestant-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={copy.categories.searchPlaceholder}
              className="w-full rounded-xl border border-white/12 bg-[#090e1d] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-[#e8c373]/60 focus:outline-none"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label={copy.categories.kicker}
          className="mt-8 flex flex-wrap items-center gap-2 border-b border-white/10 pb-4"
        >
          {CATEGORY_IDS.map((catId) => {
            const active = activeCategory === catId;
            return (
              <button
                key={catId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(catId)}
                className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#e8c373] text-[#140e04] font-semibold'
                    : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.09] hover:text-white'
                }`}
              >
                {copy.categories.items[catId]}
              </button>
            );
          })}
          <span className="ml-auto hidden sm:inline font-mono-num text-xs text-slate-400">
            {copy.categories.showingCount}: {contestants.length}
          </span>
        </div>

        {contestants.length === 0 ? (
          <div className="glass-surface mt-10 rounded-2xl p-12 text-center">
            <h3 className="font-display text-xl font-semibold text-white">
              {copy.categories.emptyTitle}
            </h3>
            <p className="mt-2 text-sm text-slate-400">{copy.categories.emptyBody}</p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('all');
                onSearchChange('');
              }}
              className="mt-6 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/15 transition-colors"
            >
              {copy.categories.resetFilter}
            </button>
          </div>
        ) : (
          <>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {firstBatch.map(renderCard)}
            </div>

            {/* Ad slot #4: Between contestant cards — cleanly separated */}
            {secondBatch.length > 0 && (
              <div className="py-2">
                <AdSlot config={adMiddleConfig} copy={copy.ads} />
              </div>
            )}

            {secondBatch.length > 0 && (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {secondBatch.map(renderCard)}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
