import { Camera, Crown, Globe, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { TranslationDict } from '../data/translations';
import type { Language } from '../types';
import { formatPrizeLabel } from '../utils/votingLogic';

interface NavbarProps {
  copy: TranslationDict;
  lang: Language;
  prizeAmountUsd?: number;
  onToggleLang: () => void;
  onOpenUpload: () => void;
  onOpenAdmin: () => void;
  onNavigateSection?: (hash: string) => void;
}

export function Navbar({
  copy,
  lang,
  prizeAmountUsd = 100,
  onToggleLang,
  onOpenUpload,
  onOpenAdmin,
  onNavigateSection,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const prizeLabel = formatPrizeLabel(prizeAmountUsd, lang);

  const navLinks = [
    { href: '#categories', label: copy.nav.categories },
    { href: '#podium', label: copy.nav.podium },
    { href: '#leaderboard', label: copy.nav.leaderboard },
    { href: '#rules', label: copy.nav.rules },
  ];

  const handleLinkClick = (href: string) => {
    setMobileOpen(false);
    onNavigateSection?.(href);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-3 sm:px-6">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 rounded-2xl border border-white/10 bg-[#060914]/96 px-4 sm:px-6 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.88)] backdrop-blur-md">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={() => handleLinkClick('#top')}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-[#f7dfa3] transition-colors"
        >
          {copy.brand}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => handleLinkClick(item.href)}
              className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors"
            >
              {item.label}
            </a>
          ))}
          <button
            type="button"
            onClick={onOpenAdmin}
            className="whitespace-nowrap shrink-0 py-1 text-slate-300 hover:text-[#f7dfa3] transition-colors"
          >
            {copy.nav.admin}
          </button>
        </nav>

        {/* Zone 3: Language Switcher + Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            aria-label={`Switch language to ${lang === 'en' ? 'Hindi' : 'English'}`}
            className="tap-spring inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#e8c373]/50 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="h-3.5 w-3.5 text-[#e8c373]" aria-hidden="true" />
            <span className="inline-flex items-center gap-1">
              <span className={lang === 'en' ? 'font-bold text-[#f7dfa3]' : 'text-slate-400'}>EN</span>
              <span className="text-slate-500" aria-hidden="true">/</span>
              <span className={lang === 'hi' ? 'font-bold text-[#f7dfa3]' : 'text-slate-400'}>हिंदी</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenUpload}
            className="btn-participate tap-spring hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <Crown className="h-3.5 w-3.5 stroke-[2.4] text-[#080502]" />
              <Camera className="h-3.5 w-3.5 stroke-[2.4] text-[#080502]" />
            </span>
            <span>
              {copy.nav.enterFree}
              <span className="hidden lg:inline"> • {prizeLabel}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? copy.nav.menuClose : copy.nav.menuOpen}
            className="tap-spring inline-flex md:hidden min-h-[48px] min-w-[48px] items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-slate-200 hover:text-white"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden mx-auto mt-2 max-w-6xl rounded-2xl border border-white/10 bg-[#080c17]/98 p-4 shadow-2xl"
        >
          <div className="flex flex-col gap-1.5">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => handleLinkClick(item.href)}
                className="tap-spring flex min-h-[48px] items-center rounded-lg px-3.5 text-sm font-medium text-slate-200 hover:bg-white/[0.06] hover:text-white"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAdmin();
              }}
              className="tap-spring flex min-h-[48px] items-center rounded-lg px-3.5 text-left text-sm font-medium text-slate-200 hover:bg-white/[0.06] hover:text-[#f7dfa3]"
            >
              {copy.nav.admin}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenUpload();
              }}
              className="btn-participate tap-spring mt-2 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold"
            >
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <Crown className="h-4 w-4 stroke-[2.4] text-[#080502]" />
                <Camera className="h-4 w-4 stroke-[2.4] text-[#080502]" />
              </span>
              <span>{copy.nav.enterFree} • {prizeLabel}</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
