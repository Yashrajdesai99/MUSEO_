'use client';

import React, { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAppStore } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useGlobalSound, soundEngine } from '@/hooks/useGlobalSound';
import { MuseumReelModal } from '@/components/showreel/MuseumReelModal';
import { MuseoLogo } from '@/components/MuseoLogo';
import {
  SearchIcon,
  VolumeOnIcon,
  VolumeOffIcon,
  MenuIcon,
  CloseIcon,
} from '@/components/landing/LandingIcons';

interface NavLinkItem {
  label: string;
  href: string;
  key: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { label: 'Time Machine', href: '/time-machine', key: '1' },
  { label: 'Collection', href: '/museum', key: '2' },
  { label: 'Grand Hall', href: '/hall', key: '3' },
  { label: 'Compare', href: '/compare', key: '4' },
];

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reelOpen, setReelOpen] = useState(false);

  const user = useAuthStore((s) => s.user);
  const { playClick, playToggle } = useGlobalSound();
  const { audioMuted, toggleAudio, openSearchModal } = useAppStore();

  const routerRef = useRef(router);
  routerRef.current = router;
  const playClickRef = useRef(playClick);
  playClickRef.current = playClick;

  // Global keyboard shortcuts (1-4 switch wings)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Time Machine owns number keys 1-7 for era switching
      if (window.location.pathname.startsWith('/time-machine')) return;
      const matched = NAV_LINKS.find((item) => item.key === e.key);
      if (matched) {
        playClickRef.current();
        routerRef.current.push(matched.href);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    document.body.style.overflow = 'hidden';
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onEsc);
    };
  }, [mobileMenuOpen]);

  // Landing uses LandingNav; Login has its own full-bleed portal chrome
  if (pathname === '/' || pathname === '/login') return null;

  const isLinkActive = (href: string) => pathname?.startsWith(href);

  const handleToggleAudio = () => {
    const willUnmute = audioMuted;
    toggleAudio();
    soundEngine.setMuted(!willUnmute);
    if (willUnmute) {
      soundEngine.unlockAudio().then(() => soundEngine.playToggle(true));
    } else {
      playToggle(false);
    }
  };

  return (
    <>
      <header
        role="banner"
        className="fixed top-0 inset-x-0 z-[9995] w-full bg-[#0A0A0A] border-b border-white/15 select-none"
      >
        <div className="w-full px-5 sm:px-8 lg:px-12 h-16 md:h-[72px] flex items-center justify-between gap-6 text-[#EDE9E0]">
          {/* Architectural Brand Mark */}
          <Link
            href="/"
            onClick={playClick}
            className="flex items-center gap-2.5 min-h-[44px] whitespace-nowrap group shrink-0"
            aria-label="MUSEO Home"
          >
            <MuseoLogo size="sm" className="transition-transform duration-200 group-hover:scale-105" />
            <span className="font-sans text-base font-extrabold tracking-[0.14em] uppercase text-[#EDE9E0]">
              MUSEO
            </span>
          </Link>

          {/* Primary Navigation — Signature Experiences + Core Museum Wings */}
          <nav aria-label="Museum wings" className="hidden lg:flex items-center gap-5 xl:gap-7">
            {NAV_LINKS.map((item) => {
              const active = isLinkActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={playClick}
                  className={`relative py-2 font-mono text-[11px] font-medium uppercase tracking-[0.2em] transition-colors whitespace-nowrap group ${
                    active ? 'text-[#FFD400]' : 'text-[#EDE9E0]/78 hover:text-[#FFD400]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 bottom-0 h-[1px] w-full bg-[#FFD400] origin-left transition-transform duration-300 ${
                      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Minimal Utility Rail */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                playClick();
                openSearchModal();
              }}
              aria-label="Search specimens"
              title="Search archive (Cmd/Ctrl + K)"
              className="min-w-[44px] h-11 px-2.5 flex items-center justify-center gap-2 text-[#EDE9E0]/85 hover:text-[#FFD400] border border-white/20 hover:border-[#FFD400] transition-colors cursor-pointer"
            >
              <SearchIcon className="w-4 h-4" />
              <span className="hidden lg:inline font-mono text-[10px] uppercase tracking-[0.18em]">
                Search
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleAudio}
              aria-label={audioMuted ? 'Enable ambient sound' : 'Mute ambient sound'}
              aria-pressed={!audioMuted}
              className={`min-w-[44px] h-11 px-2.5 flex items-center justify-center border transition-colors cursor-pointer ${
                audioMuted
                  ? 'border-white/20 text-[#EDE9E0]/75 hover:border-[#FFD400] hover:text-[#FFD400]'
                  : 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
              }`}
            >
              {audioMuted ? <VolumeOffIcon className="w-4 h-4" /> : <VolumeOnIcon className="w-4 h-4" />}
            </button>

            <Link
              href="/profile"
              onClick={playClick}
              className={`hidden sm:inline-flex items-center justify-center h-11 px-4 border font-mono text-[10px] font-bold uppercase tracking-[0.18em] transition-colors whitespace-nowrap ${
                pathname === '/profile'
                  ? 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
                  : 'border-white/25 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400]'
              }`}
            >
              {user ? 'Passport' : 'Pass'}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="lg:hidden w-11 h-11 flex items-center justify-center border border-white/20 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Architectural Mobile Drawer (0px geometry) */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed top-16 inset-x-0 bottom-0 z-[9994] bg-[#0A0A0A] border-t border-white/15 flex flex-col justify-between p-5">
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-white/12">
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`min-h-[60px] flex items-center justify-between font-sans text-2xl font-extrabold uppercase tracking-tight transition-colors ${
                    active ? 'text-[#FFD400]' : 'text-[#EDE9E0] hover:text-[#FFD400]'
                  }`}
                >
                  <span>{link.label}</span>
                  <span className="font-mono text-xs text-[#FFD400]">↗</span>
                </Link>
              );
            })}
            <Link
              href="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[60px] flex items-center justify-between font-sans text-2xl font-extrabold uppercase tracking-tight text-[#EDE9E0] hover:text-[#FFD400] transition-colors"
            >
              <span>Passport</span>
              <span className="font-mono text-xs text-[#FFD400]">↗</span>
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              playClick();
              setReelOpen(true);
            }}
            className="w-full min-h-[52px] border border-white/25 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-xs font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer"
          >
            Curatorial Reel
          </button>
        </div>
      )}

      {reelOpen && <MuseumReelModal isOpen={reelOpen} onClose={() => setReelOpen(false)} />}
    </>
  );
}
