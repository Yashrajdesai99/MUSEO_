'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { animate, stagger } from 'animejs';
import { useAppStore } from '@/stores/useAppStore';
import { soundEngine } from '@/hooks/useGlobalSound';
import { useStageStore } from './stage/stageStore';
import { SearchIcon, VolumeOnIcon, VolumeOffIcon, MenuIcon, CloseIcon, ArrowUpRightIcon } from './LandingIcons';
import { MuseoLogo } from '@/components/MuseoLogo';

const CHAPTER_LABELS: Record<string, string> = {
  hero: 'Great Specimen',
  strata: 'Archive of Earth',
  pedestal: 'Object Theatre',
  antikythera: 'Machine of Time',
  orrery: 'Celestial Orrery',
};

const ERA_NAMES = ['Archean', 'Cambrian', 'Jurassic', 'Cretaceous', 'Antiquity'] as const;

const NAV_LINKS = [
  { label: 'Time Machine', href: '/time-machine' },
  { label: 'Collection', href: '/museum' },
  { label: 'Grand Hall', href: '/hall' },
  { label: 'Compare', href: '/compare' },
];

export function LandingNav() {
  const audioMuted = useAppStore((s) => s.audioMuted);
  const toggleStoreAudio = useAppStore((s) => s.toggleAudio);
  const openSearchModal = useAppStore((s) => s.openSearchModal);
  const activeChapter = useStageStore((s) => s.activeChapter);
  const strataEraIndex = useStageStore((s) => s.strataEraIndex);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const mobileNavRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen || !mobileNavRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const links = mobileNavRef.current.querySelectorAll('a');
    if (!links.length) return;
    const anim = animate(links, {
      opacity: [0, 1],
      translateY: [12, 0],
      delay: stagger(40),
      duration: 320,
      ease: 'outCubic',
    });
    return () => {
      anim.pause();
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleToggleAudio = () => {
    const willUnmute = audioMuted;
    toggleStoreAudio();
    soundEngine.setMuted(!willUnmute);
    if (willUnmute) {
      soundEngine.unlockAudio().then(() => {
        soundEngine.playToggle(true);
      });
    }
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 w-full transition-colors duration-200 ${
        scrolled
          ? 'bg-[#0A0A0A] border-b border-white/15'
          : 'bg-gradient-to-b from-[#0A0A0A]/85 via-[#0A0A0A]/30 to-transparent border-b border-transparent'
      }`}
    >
      <div className="w-full px-5 sm:px-8 lg:px-12 h-16 md:h-[72px] flex items-center justify-between gap-6 text-[#EDE9E0]">
        {/* Architectural Wordmark + Live Chapter Indicator */}
        <div className="flex items-center gap-4 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-h-[44px] whitespace-nowrap group shrink-0"
          >
            <MuseoLogo animated size="md" className="transition-transform duration-200 group-hover:scale-105" />
            <span className="font-sans text-base font-extrabold tracking-[0.14em] uppercase text-[#EDE9E0]">
              MUSEO
            </span>
          </Link>
          {scrolled && CHAPTER_LABELS[activeChapter] && (
            <span className="hidden xl:inline-flex items-center gap-2.5 pl-4 border-l border-white/20 font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/68 whitespace-nowrap tabular-nums">
              <span className="w-1.5 h-1.5 bg-[#FFD400]" aria-hidden="true" />
              <span>
                {activeChapter === 'strata'
                  ? `${CHAPTER_LABELS[activeChapter]} · ${ERA_NAMES[strataEraIndex] ?? ''}`
                  : CHAPTER_LABELS[activeChapter]}
              </span>
            </span>
          )}
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-5 xl:gap-7">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="relative py-2 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#EDE9E0]/82 hover:text-[#FFD400] transition-colors whitespace-nowrap group"
            >
              <span>{link.label}</span>
              <span
                aria-hidden="true"
                className="absolute left-0 bottom-0 h-[1px] w-full bg-[#FFD400] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300"
              />
            </Link>
          ))}
        </nav>

        {/* Minimal Utility Rail */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={openSearchModal}
            aria-label="Search specimens"
            title="Search specimens (Cmd/Ctrl + K)"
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
            title={audioMuted ? 'Sound off' : 'Sound on'}
            className={`min-w-[44px] h-11 px-2.5 flex items-center justify-center gap-2 border transition-colors cursor-pointer ${
              audioMuted
                ? 'border-white/20 text-[#EDE9E0]/75 hover:border-[#FFD400] hover:text-[#FFD400]'
                : 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
            }`}
          >
            {audioMuted ? (
              <VolumeOffIcon className="w-4 h-4" />
            ) : (
              <VolumeOnIcon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden w-11 h-11 flex items-center justify-center border border-white/20 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Full-Width Architectural Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0A0A0A] border-b border-white/20 animate-slide-down">
          <nav ref={mobileNavRef} aria-label="Mobile navigation" className="px-5 py-6 flex flex-col divide-y divide-white/12">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[56px] flex items-center justify-between font-sans text-2xl font-extrabold uppercase tracking-tight text-[#EDE9E0] hover:text-[#FFD400] transition-colors"
              >
                <span>{link.label}</span>
                <ArrowUpRightIcon className="w-4 h-4 text-[#FFD400]" />
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
