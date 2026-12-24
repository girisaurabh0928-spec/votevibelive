import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { Language } from '../types';
import { formatPrizeLabel } from '../utils/votingLogic';

const LazyHeroScene3D = lazy(() =>
  import('./HeroScene3D').then((mod) => ({ default: mod.HeroScene3D })),
);

const LazyPrizeCoin3D = lazy(() =>
  import('./PrizeCoin3D').then((mod) => ({ default: mod.PrizeCoin3D })),
);

function scheduleIdleMount(callback: () => void, fallbackDelayMs = 150): () => void {
  if (typeof window === 'undefined') return () => {};
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  let cancelled = false;
  const run = () => {
    if (!cancelled) callback();
  };

  if (typeof win.requestIdleCallback === 'function') {
    const idleId = win.requestIdleCallback(run, { timeout: fallbackDelayMs });
    return () => {
      cancelled = true;
      win.cancelIdleCallback?.(idleId);
    };
  }

  const timerId = window.setTimeout(run, fallbackDelayMs);
  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
  };
}

function HeroGlobePlaceholder({
  lang,
  prizeAmountUsd,
}: {
  lang: Language;
  prizeAmountUsd: number;
}) {
  const prizeLabel = formatPrizeLabel(prizeAmountUsd, lang);
  return (
    <div
      className="relative flex h-full w-full items-center justify-center"
      aria-hidden="true"
    >
      <div className="relative h-64 w-64 sm:h-80 sm:w-80 rounded-full border border-[#60a5fa]/35 bg-[radial-gradient(circle_at_35%_30%,rgba(59,130,246,0.34),rgba(13,19,36,0.9)_65%,rgba(3,5,10,0.98))] shadow-[0_0_90px_rgba(99,102,241,0.28)] flex flex-col items-center justify-center px-4 text-center">
        <div className="absolute -inset-4 rounded-full border border-[#e8c373]/25 rotate-[-14deg]" />
        <div className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#f7dfa3]">
          {prizeLabel}
        </div>
        <div className="mt-1 text-[11px] font-medium tracking-[0.2em] text-slate-300/90">
          VOTEVIBELIVE
        </div>
      </div>
    </div>
  );
}

function PrizeCoinPlaceholder({
  prizeAmountUsd,
  lang,
}: {
  prizeAmountUsd: number;
  lang: Language;
}) {
  const prizeLabel = formatPrizeLabel(prizeAmountUsd, lang);
  return (
    <div
      className="flex h-[280px] w-full max-w-[320px] mx-auto items-center justify-center"
      aria-hidden="true"
    >
      <div className="flex h-56 w-56 items-center justify-center rounded-full border-2 border-[#e8c373]/55 bg-[radial-gradient(circle_at_35%_30%,#f7dfa3,#b88632_65%,#4f350d)] shadow-[0_0_64px_rgba(232,195,115,0.24)] px-3">
        <div className="text-center text-[#241604]">
          <div className="text-[11px] font-bold tracking-widest">VOTEVIBELIVE</div>
          <div className="font-display text-3xl sm:text-4xl font-bold">{prizeLabel}</div>
          <div className="text-[11px] font-bold tracking-wider">
            {lang === 'hi' ? 'चैंपियन पुरस्कार' : 'CHAMPION PRIZE'}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DeferredHeroGlobe({
  className = '',
  lang = 'en',
  prizeAmountUsd = 100,
}: {
  className?: string;
  lang?: Language;
  prizeAmountUsd?: number;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    return scheduleIdleMount(() => setReady(true), 150);
  }, []);

  if (!ready) {
    return (
      <div className={`relative h-full w-full ${className}`}>
        <HeroGlobePlaceholder lang={lang} prizeAmountUsd={prizeAmountUsd} />
      </div>
    );
  }

  return (
    <Suspense fallback={<HeroGlobePlaceholder lang={lang} prizeAmountUsd={prizeAmountUsd} />}>
      <LazyHeroScene3D className={className} lang={lang} prizeAmountUsd={prizeAmountUsd} />
    </Suspense>
  );
}

export function DeferredPrizeCoin({
  prizeAmountUsd,
  lang = 'en',
}: {
  prizeAmountUsd: number;
  lang?: Language;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let cancelIdle: (() => void) | null = null;

    if (typeof IntersectionObserver === 'undefined') {
      cancelIdle = scheduleIdleMount(() => setReady(true), 150);
      return () => cancelIdle?.();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          observer.disconnect();
          cancelIdle = scheduleIdleMount(() => setReady(true), 150);
        }
      },
      { rootMargin: '260px 0px' },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelIdle?.();
    };
  }, []);

  return (
    <div ref={containerRef} className="h-[280px] w-full max-w-[320px] mx-auto">
      {ready ? (
        <Suspense fallback={<PrizeCoinPlaceholder prizeAmountUsd={prizeAmountUsd} lang={lang} />}>
          <LazyPrizeCoin3D prizeAmountUsd={prizeAmountUsd} lang={lang} />
        </Suspense>
      ) : (
        <PrizeCoinPlaceholder prizeAmountUsd={prizeAmountUsd} lang={lang} />
      )}
    </div>
  );
}
