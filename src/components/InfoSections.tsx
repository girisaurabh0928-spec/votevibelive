import { ArrowUp, ChevronDown, Info } from 'lucide-react';
import { useState } from 'react';
import type { TranslationDict } from '../data/translations';
import type { AdSlotConfig } from '../types';
import { AdSlot } from './AdSlot';
import { TiltCard } from './TiltCard';

interface InfoSectionsProps {
  copy: TranslationDict;
  adHowConfig: AdSlotConfig;
  adBottomConfig: AdSlotConfig;
  adFooterConfig: AdSlotConfig;
  onOpenAdmin: () => void;
  onNavigateSection?: (hash: string) => void;
}

export function InfoSections({
  copy,
  adHowConfig,
  adBottomConfig,
  adFooterConfig,
  onOpenAdmin,
  onNavigateSection,
}: InfoSectionsProps) {
  const [openFaq, setOpenFaq] = useState<number>(0);

  return (
    <>
      {/* 8. How It Works */}
      <section id="how-it-works" className="relative scroll-mt-24 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#e8c373]">{copy.how.kicker}</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {copy.how.title}
            </h2>
            <p className="mt-3 text-base text-slate-400">{copy.how.subtitle}</p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {copy.how.steps.map((step, i) => (
              <TiltCard
                key={step.number}
                maxTilt={4}
                glowColor={
                  i === 1
                    ? 'rgba(139, 92, 246, 0.22)'
                    : i === 2
                      ? 'rgba(59, 130, 246, 0.22)'
                      : 'rgba(232, 195, 115, 0.22)'
                }
                className="glass-surface rounded-2xl p-7"
              >
                <div className="font-mono-num text-sm font-semibold text-[#f7dfa3]">
                  {step.number}.
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-white">{step.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{step.body}</p>
              </TiltCard>
            ))}
          </div>

          {/* Ad slot #7: Below How It Works */}
          <div className="mt-8">
            <AdSlot config={adHowConfig} copy={copy.ads} />
          </div>
        </div>
      </section>

      {/* 9. Rules & Eligibility */}
      <section id="rules" className="relative scroll-mt-24 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#60a5fa]">{copy.rules.kicker}</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {copy.rules.title}
            </h2>
            <p className="mt-3 text-base text-slate-400">{copy.rules.subtitle}</p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {copy.rules.items.map((item) => (
              <div key={item.title} className="glass-surface rounded-2xl p-6">
                <h3 className="font-display text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-start gap-3.5 rounded-2xl border border-[#e8c373]/28 bg-[#e8c373]/[0.06] p-5">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#f7dfa3]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-sm font-semibold text-[#f7dfa3]">
                {copy.rules.backendNoticeTitle}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">
                {copy.rules.backendNoticeBody}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FAQ */}
      <section id="faq" className="relative scroll-mt-24 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <p className="text-sm font-medium text-[#a78bfa]">{copy.faq.kicker}</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {copy.faq.title}
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {copy.faq.items.map((entry, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={entry.q} className="glass-surface overflow-hidden rounded-2xl">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="font-display text-base font-semibold text-white">
                      {entry.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#f7dfa3]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/[0.06] px-6 py-4 text-sm leading-relaxed text-slate-300">
                      {entry.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ad slot #8: Before Footer */}
      <div className="px-4 sm:px-6">
        <AdSlot config={adBottomConfig} copy={copy.ads} />
      </div>

      {/* 11. Animated Footer */}
      <footer className="relative overflow-hidden border-t border-white/10 bg-[#050811] px-4 pt-14 pb-10 sm:px-6">
        <div
          aria-hidden="true"
          className="aurora-layer pointer-events-none absolute -bottom-32 left-1/2 h-64 w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.22),rgba(59,130,246,0.12)_45%,transparent_75%)] blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-6">
              <div className="font-display text-2xl font-bold tracking-tight text-white">
                {copy.brand}
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
                {copy.footer.tagline}
              </p>
              <p className="mt-4 max-w-md text-xs leading-relaxed text-slate-500">
                {copy.footer.disclaimer}
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-sm font-semibold text-white">{copy.footer.navTitle}</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>
                  <a
                    href="#categories"
                    onClick={() => onNavigateSection?.('#categories')}
                    className="hover:text-white transition-colors"
                  >
                    {copy.nav.categories}
                  </a>
                </li>
                <li>
                  <a href="#podium" className="hover:text-white transition-colors">
                    {copy.nav.podium}
                  </a>
                </li>
                <li>
                  <a href="#leaderboard" className="hover:text-white transition-colors">
                    {copy.nav.leaderboard}
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-sm font-semibold text-white">{copy.footer.legalTitle}</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>
                  <a href="#rules" className="hover:text-white transition-colors">
                    {copy.footer.rulesLink}
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-white transition-colors">
                    {copy.footer.faqLink}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="hover:text-[#f7dfa3] transition-colors"
                  >
                    {copy.footer.adminLink}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Ad slot #9: Footer */}
          <div className="mt-8">
            <AdSlot config={adFooterConfig} copy={copy.ads} compact />
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-xs text-slate-500">
            <div>© {new Date().getFullYear()} {copy.footer.rights}</div>
            <a
              href="#top"
              onClick={() => onNavigateSection?.('#top')}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
            >
              <span>{copy.footer.backToTop}</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
