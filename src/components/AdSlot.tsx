import type { TranslationDict } from '../data/translations';
import type { AdSlotConfig } from '../types';

interface AdSlotProps {
  config: AdSlotConfig;
  copy: TranslationDict['ads'];
  compact?: boolean;
}

/**
 * Policy-compliant reserved advertisement container.
 * Never auto-refreshes, never forces impressions, never overlaps interactive voting controls,
 * and never injects unapproved external third-party scripts automatically.
 */
export function AdSlot({ config, copy, compact = false }: AdSlotProps) {
  if (!config.enabled || config.network === 'disabled') {
    return null;
  }

  const placementName = copy.placementNames[config.id] ?? config.id;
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
      className={`contain-card mx-auto w-full max-w-6xl ${compact ? 'my-4' : 'my-8'}`}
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
