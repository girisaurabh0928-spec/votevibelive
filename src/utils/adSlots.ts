import type { AdSlotConfig, AdSlotId } from '../types';

export interface AtOptionsAdSpec {
  kind: 'atOptions';
  slotId: AdSlotId;
  key: string;
  format: 'iframe';
  width: number;
  height: number;
  scriptSrc: string;
  minHeightPx: number;
}

export interface NativeBannerAdSpec {
  kind: 'native';
  slotId: AdSlotId;
  key: string;
  containerId: string;
  scriptSrc: string;
  minHeightPx: number;
  fetchPriority: 'high';
}

export type AdsterraUnitSpec = AtOptionsAdSpec | NativeBannerAdSpec;

export const SOCIAL_BAR_SCRIPT_SRC =
  'https://bicea.org/14/51207b855076643f47918d2c9e2f0a5e';

export const ACTIVE_ADSTERRA_UNITS: Partial<Record<AdSlotId, AdsterraUnitSpec>> = {
  'ad-top': {
    kind: 'atOptions',
    slotId: 'ad-top',
    key: 'b19a1effe01b0284cd4ee08db74ff0d8',
    format: 'iframe',
    width: 320,
    height: 50,
    scriptSrc: 'https://bicea.org/22/b19a1effe01b0284cd4ee08db74ff0d8',
    minHeightPx: 50,
  },
  'ad-vote-top': {
    kind: 'atOptions',
    slotId: 'ad-vote-top',
    key: 'b19a1effe01b0284cd4ee08db74ff0d8',
    format: 'iframe',
    width: 320,
    height: 50,
    scriptSrc: 'https://bicea.org/22/b19a1effe01b0284cd4ee08db74ff0d8',
    minHeightPx: 50,
  },
  'ad-vote-middle': {
    kind: 'native',
    slotId: 'ad-vote-middle',
    key: '2c5c84d408c760dad90ec029421835bd',
    containerId: 'container-2c5c84d408c760dad90ec029421835bd',
    scriptSrc: 'https://bicea.org/21/2c5c84d408c760dad90ec029421835bd',
    minHeightPx: 120,
    fetchPriority: 'high',
  },
  'ad-middle': {
    kind: 'atOptions',
    slotId: 'ad-middle',
    key: '438efdd749e0c3e6b7641d9fc5c7ca35',
    format: 'iframe',
    width: 300,
    height: 250,
    scriptSrc: 'https://bicea.org/22/438efdd749e0c3e6b7641d9fc5c7ca35',
    minHeightPx: 250,
  },
};

export function getAdsterraUnitSpec(
  slotId: AdSlotId,
  overrideUnitId?: string,
): AdsterraUnitSpec | null {
  const base = ACTIVE_ADSTERRA_UNITS[slotId];
  if (!base) return null;

  const trimmed = (overrideUnitId ?? '').trim();
  if (!trimmed || trimmed === base.key) {
    return base;
  }

  if (base.kind === 'native') {
    return {
      ...base,
      key: trimmed,
      containerId: `container-${trimmed}`,
      scriptSrc: `https://bicea.org/21/${trimmed}`,
    };
  }

  return {
    ...base,
    key: trimmed,
    scriptSrc: `https://bicea.org/22/${trimmed}`,
  };
}

/**
 * Merges saved ad slots (from localStorage or Firestore) with DEFAULT_AD_SLOTS so
 * newly activated Adsterra slots automatically upgrade unconfigured 'preview' defaults
 * while respecting explicit Admin overrides (e.g. 'disabled', 'adsense', or custom keys).
 */
export function mergeAdSlotConfigs(
  defaultSlots: AdSlotConfig[],
  savedSlots: Partial<AdSlotConfig>[] | null | undefined,
): AdSlotConfig[] {
  if (!Array.isArray(savedSlots) || savedSlots.length === 0) {
    return defaultSlots;
  }

  const savedById = new Map<string, Partial<AdSlotConfig>>();
  for (const item of savedSlots) {
    if (item && typeof item.id === 'string') {
      savedById.set(item.id, item);
    }
  }

  return defaultSlots.map((def) => {
    const saved = savedById.get(def.id);
    if (!saved) return def;

    const isUnconfiguredPreview =
      saved.network === 'preview' && (!saved.unitId || saved.unitId.trim() === '');

    if (def.network === 'adsterra' && isUnconfiguredPreview && saved.enabled !== false) {
      return def;
    }

    return {
      ...def,
      ...saved,
    } as AdSlotConfig;
  });
}
