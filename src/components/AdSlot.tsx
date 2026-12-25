import { useEffect, useRef } from 'react';
import type { TranslationDict } from '../data/translations';
import type { AdSlotConfig } from '../types';
import { type AtOptionsAdSpec, getAdsterraUnitSpec } from '../utils/adSlots';

interface AdSlotProps {
  config: AdSlotConfig;
  copy: TranslationDict['ads'];
  compact?: boolean;
  className?: string;
}

// Serialized queue ensures concurrent atOptions banners (320x50 & 300x250) never clobber window.atOptions
let atOptionsQueue: Promise<void> = Promise.resolve();

function enqueueAtOptionsMount(
  host: HTMLElement,
  spec: AtOptionsAdSpec,
  isCancelled: () => boolean,
): void {
  atOptionsQueue = atOptionsQueue
    .catch(() => undefined)
    .then(
      () =>
        new Promise<void>((resolve) => {
          if (isCancelled() || !host.isConnected) {
            resolve();
            return;
          }

          host.innerHTML = '';
          (window as unknown as { atOptions?: Record<string, unknown> }).atOptions = {
            key: spec.key,
            format: spec.format,
            height: spec.height,
            width: spec.width,
            params: {},
          };

          const script = document.createElement('script');
          script.setAttribute('data-cfasync', 'false');
          script.async = true;
          script.src = spec.scriptSrc;

          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(safetyTimer);
            resolve();
          };

          const safetyTimer = window.setTimeout(finish, 3500);
          script.onload = finish;
          script.onerror = finish;
          host.appendChild(script);
        }),
    );
}

/**
 * Policy-compliant reserved advertisement container.
 * Renders reserved preview placeholders for unfilled slots and safely mounts
 * non-blocking, CLS-locked Adsterra units for active placements.
 */
export function AdSlot({ config, copy, compact = false, className }: AdSlotProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const isDisabled = !config.enabled || config.network === 'disabled';
  const adsterraSpec =
    !isDisabled && config.network === 'adsterra'
      ? getAdsterraUnitSpec(config.id, config.unitId)
      : null;

  useEffect(() => {
    const host = hostRef.current;
    if (isDisabled || !host || !adsterraSpec) return;

    let cancelled = false;
    let idleHandle: number | null = null;
    let timeoutHandle: number | null = null;

    const mountScript = () => {
      if (cancelled || !host.isConnected) return;

      if (adsterraSpec.kind === 'atOptions') {
        enqueueAtOptionsMount(host, adsterraSpec, () => cancelled);
        return;
      }

      // Native Banner: ensure container-{key} exists before loading high-priority async invoke script
      host.innerHTML = '';
      const nativeTarget = document.createElement('div');
      nativeTarget.id = adsterraSpec.containerId;
      nativeTarget.className = 'w-full';
      host.appendChild(nativeTarget);

      const script = document.createElement('script');
      script.async = true;
      script.setAttribute('fetchpriority', adsterraSpec.fetchPriority);
      script.setAttribute('data-cfasync', 'false');
      script.src = adsterraSpec.scriptSrc;
      host.appendChild(script);
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (adsterraSpec.kind === 'native') {
      // Non-blocking high-priority native banner right after mount
      timeoutHandle = window.setTimeout(mountScript, 0);
    } else if (typeof win.requestIdleCallback === 'function') {
      idleHandle = win.requestIdleCallback(mountScript, { timeout: 220 });
    } else {
      timeoutHandle = window.setTimeout(mountScript, 80);
    }

    return () => {
      cancelled = true;
      if (idleHandle !== null) win.cancelIdleCallback?.(idleHandle);
      if (timeoutHandle !== null) window.clearTimeout(timeoutHandle);
      host.innerHTML = '';
    };
  }, [isDisabled, adsterraSpec]);

  if (isDisabled) {
    return null;
  }

  const placementName = copy.placementNames[config.id] ?? config.id;
  const spacingClass = className ?? (compact ? 'my-4' : 'my-8');

  if (adsterraSpec) {
    const isNative = adsterraSpec.kind === 'native';
    const minHeightPx = adsterraSpec.minHeightPx;
    const frameWidthClass =
      adsterraSpec.kind === 'atOptions'
        ? adsterraSpec.width === 320
          ? 'w-full max-w-[320px]'
          : 'w-full max-w-[300px]'
        : 'w-full';

    return (
      <aside
        id={config.id}
        data-ad-network="adsterra"
        data-ad-key={adsterraSpec.key}
        aria-label={`${copy.label}: ${placementName}`}
        className={`contain-card mx-auto w-full max-w-6xl ${spacingClass}`}
      >
        <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#070b18]/80 px-4 py-3">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-medium tracking-wide text-slate-400">
            <span className="text-slate-300">{copy.label}</span>
            <span aria-hidden="true">·</span>
            <span>{placementName}</span>
          </div>

          <div
            ref={hostRef}
            style={{ minHeight: `${minHeightPx}px` }}
            className={`${frameWidthClass} flex items-center justify-center overflow-hidden rounded-lg bg-black/25`}
          >
            {isNative && (
              <div id={adsterraSpec.containerId} className="w-full" />
            )}
          </div>
        </div>
      </aside>
    );
  }

  const networkLabel =
    config.network === 'adsense'
      ? `Google AdSense${config.unitId ? ` · ${config.unitId}` : ''}`
      : config.network === 'adsterra'
        ? `Adsterra${config.unitId ? ` · ${config.unitId}` : ''}`
        : copy.previewCopy;

  return (
    <aside
      id={config.id}
      data-ad-network={config.network}
      aria-label={`${copy.label}: ${placementName}`}
      className={`contain-card mx-auto w-full max-w-6xl ${spacingClass}`}
    >
      <div
        className={`flex flex-col sm:flex-row items-center justify-between gap-2 rounded-xl border border-dashed border-white/12 bg-white/[0.02] px-5 ${
          compact ? 'min-h-[76px] py-3' : 'min-h-[88px] py-4'
        } text-center sm:text-left`}
      >
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1 text-xs text-slate-400">
          <span className="font-medium text-slate-300">{copy.label}</span>
          <span aria-hidden="true">·</span>
          <span>{placementName}</span>
        </div>
        <div className="text-xs text-slate-500">{networkLabel}</div>
      </div>
    </aside>
  );
}
