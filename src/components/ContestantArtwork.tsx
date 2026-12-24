import { Camera, Gamepad2, Music, PawPrint, Shirt, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CategoryId } from '../types';
import { isSafeImageUrl } from '../utils/votingLogic';

interface ContestantArtworkProps {
  name: string;
  category: Exclude<CategoryId, 'all'>;
  photoUrl: string | null;
  slotNumber: number;
  isOpenSlot: boolean;
  openSlotLabel?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

const CATEGORY_GRADIENTS: Record<Exclude<CategoryId, 'all'>, string> = {
  'open-entry': 'from-[#221a0b] via-[#12112a] to-[#070912]',
  'cutest-pets': 'from-[#23190b] via-[#131120] to-[#080a14]',
  'best-creators': 'from-[#1f1035] via-[#0d1024] to-[#070912]',
  streetwear: 'from-[#0d1b38] via-[#0a0f22] to-[#060812]',
  photography: 'from-[#1f1826] via-[#0e1120] to-[#060812]',
  gaming: 'from-[#0d223f] via-[#151031] to-[#060812]',
  talent: 'from-[#261a0e] via-[#171128] to-[#070912]',
};

const CATEGORY_ACCENT: Record<Exclude<CategoryId, 'all'>, string> = {
  'open-entry': '#f7dfa3',
  'cutest-pets': '#e8c373',
  'best-creators': '#a78bfa',
  streetwear: '#60a5fa',
  photography: '#f5d08a',
  gaming: '#818cf8',
  talent: '#e8c373',
};

function CategoryIcon({ category, className = 'w-8 h-8' }: { category: Exclude<CategoryId, 'all'>; className?: string }) {
  switch (category) {
    case 'open-entry':
      return <Sparkles className={className} />;
    case 'cutest-pets':
      return <PawPrint className={className} />;
    case 'best-creators':
      return <Sparkles className={className} />;
    case 'streetwear':
      return <Shirt className={className} />;
    case 'photography':
      return <Camera className={className} />;
    case 'gaming':
      return <Gamepad2 className={className} />;
    case 'talent':
      return <Music className={className} />;
  }
}

export function ContestantArtwork({
  name,
  category,
  photoUrl,
  slotNumber,
  isOpenSlot,
  openSlotLabel = 'Open Slot',
  className = '',
  loading = 'lazy',
}: ContestantArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canRenderPhoto = !isOpenSlot && photoUrl && isSafeImageUrl(photoUrl) && !imgFailed;

  useEffect(() => {
    setImgFailed(false);
    const el = imgRef.current;
    setImgLoaded(Boolean(el && el.complete && el.naturalWidth > 0));
  }, [photoUrl]);

  if (canRenderPhoto) {
    return (
      <div className={`relative h-full w-full overflow-hidden ${!imgLoaded ? 'skeleton-shimmer' : 'bg-[#080c17]'}`}>
        <img
          ref={imgRef}
          src={photoUrl}
          alt={`${name} — VoteVibeLive contestant`}
          loading={loading}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover object-top transition-opacity duration-300 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          } ${className}`}
        />
      </div>
    );
  }

  const accent = CATEGORY_ACCENT[category];

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br ${CATEGORY_GRADIENTS[category]} ${className}`}
    >
      {/* Subtle bespoke architectural vector motif */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        viewBox="0 0 320 400"
        fill="none"
      >
        <circle cx="160" cy="185" r="96" stroke={accent} strokeWidth="0.8" strokeDasharray="4 6" />
        <circle cx="160" cy="185" r="134" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7" />
        <line x1="20" y1="312" x2="300" y2="312" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        <path d="M60 110 L160 55 L260 110" stroke={accent} strokeOpacity="0.45" strokeWidth="1" />
      </svg>

      <div
        className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04]"
        style={{ color: accent }}
      >
        <CategoryIcon category={category} className="w-7 h-7" />
      </div>

      <div className="relative z-10 mt-4 text-center px-4">
        <div className="font-mono-num text-xs tracking-widest text-slate-400">
          {String(slotNumber).padStart(2, '0')} / 15
        </div>
        <div className="mt-1 font-display text-base font-semibold text-white/90">
          {isOpenSlot ? openSlotLabel : name}
        </div>
      </div>
    </div>
  );
}
