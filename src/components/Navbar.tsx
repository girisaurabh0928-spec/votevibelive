import { Globe, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { TranslationDict } from '../data/translations';
import type { Language } from '../types';

interface NavbarProps {
  copy: TranslationDict;
  lang: Language;
  onToggleLang: () => void;
  onOpenUpload: () => void;
  onOpenAdmin: () => void;
}

export function Navbar({ copy, lang, onToggleLang, onOpenUpload, onOpenAdmin }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '#categories', label: copy.nav.categories },
    { href: '#podium', label: copy.nav.podium },
    { href: '#leaderboard', label: copy.nav.leaderboard },
    { href: '#rules', label: copy.nav.rules },
  ];

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-3 sm:px-6">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 rounded-2xl border border-white/10 bg-[#060914]/96 px-4 sm:px-6 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.88)] backdrop-blur-md">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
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
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            aria-label={`Switch language to ${lang === 'en' ? 'Hindi' : 'English'}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#e8c373]/50 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="h-3.5 w-3.5 text-[#e8c373]" aria-hidden="true" />
            <span>{copy.nav.langToggle}</span>
          </button>

          <button
            type="button"
            onClick={onOpenUpload}
            className="hidden sm:inline-flex items-center rounded-lg bg-gradient-to-r from-[#e8c373] to-[#f4dfa8] px-4 py-1.5 text-xs font-bold text-[#140e04] shadow-[0_8px_24px_-8px_rgba(232,195,115,0.65)] hover:brightness-105 transition whitespace-nowrap shrink-0"
          >
            {copy.nav.enterFree}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? copy.nav.menuClose : copy.nav.menuOpen}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] p-2 text-slate-200 hover:text-white"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden mx-auto mt-2 max-w-6xl rounded-2xl border border-white/10 bg-[#080c17]/96 p-4 shadow-2xl"
        >
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={handleLinkClick}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/[0.06] hover:text-white"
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
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-white/[0.06] hover:text-[#f7dfa3]"
            >
              {copy.nav.admin}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenUpload();
              }}
              className="mt-2 rounded-lg bg-gradient-to-r from-[#e8c373] to-[#f4dfa8] px-4 py-2.5 text-sm font-bold text-[#140e04]"
            >
              {copy.nav.enterFree}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
