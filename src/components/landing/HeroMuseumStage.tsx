'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { animate, stagger } from 'animejs';
import { gsap, useGSAP } from '@/lib/gsap';
import { soundEngine } from '@/hooks/useGlobalSound';
import { HERO_SPECIMENS, useStageStore } from './stage/stageStore';
import { useAnimeScope, MUSEO_SPRING_CLICK } from './useAnimeScope';
import { ArrowUpRightIcon, CubeIcon } from './LandingIcons';

export function HeroMuseumStage() {
  const activeChapter = useStageStore((s) => s.activeChapter);
  const heroSpecimenId = useStageStore((s) => s.heroSpecimenId);
  const orbitTarget = useStageStore((s) => s.orbitTarget);
  const heroModelReady = useStageStore((s) => s.heroModelReady);
  const webglHealthy = useStageStore((s) => s.webglHealthy);
  const webglRecovering = useStageStore((s) => s.webglRecovering);
  const failedModelIds = useStageStore((s) => s.failedModelIds);

  const setHeroSpecimenId = useStageStore((s) => s.setHeroSpecimenId);
  const setOrbitTarget = useStageStore((s) => s.setOrbitTarget);

  const active =
    HERO_SPECIMENS.find((s) => s.id === heroSpecimenId) || HERO_SPECIMENS[0];
  const orbitActive = orbitTarget === 'hero';
  const showPoster =
    activeChapter !== 'hero' || !webglHealthy || !heroModelReady || Boolean(failedModelIds[active.id]);

  // Scoped Anime.js v4 arrival choreography (bypassed cleanly under reduced motion)
  const heroAnimRef = useAnimeScope<HTMLElement>((_scope, root) => {
    const lines = root.querySelectorAll('.hero-line-inner');
    const meta = root.querySelectorAll('.hero-meta-stagger');
    const rule = root.querySelector('.hero-rule-draw');

    if (lines.length) {
      animate(lines, {
        translateY: ['105%', '0%'],
        duration: 620,
        delay: stagger(75),
        ease: 'outExpo',
      });
    }
    if (rule) {
      animate(rule, {
        scaleX: [0, 1],
        duration: 580,
        ease: 'outExpo',
      });
    }
    if (meta.length) {
      animate(meta, {
        opacity: [0, 1],
        translateY: [10, 0],
        delay: stagger(55, { start: 180 }),
        duration: 440,
        ease: 'outCubic',
      });
    }
  }, []);

  // Scoped GSAP ScrollTrigger exit parallax (outer wrapper only — disjoint from Anime.js arrival elements)
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const root = heroAnimRef.current;
      if (!root) return;
      const foreground = root.querySelector<HTMLElement>('.hero-scroll-parallax');
      if (foreground) {
        gsap.to(foreground, {
          yPercent: -10,
          opacity: 0.35,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    },
    { scope: heroAnimRef }
  );

  const handleSelectSpecimen = (id: (typeof HERO_SPECIMENS)[number]['id']) => {
    if (id === heroSpecimenId) return;
    soundEngine.playSelect(0.55);
    setHeroSpecimenId(id);
  };

  const handlePulseButton = (e: React.PointerEvent<HTMLElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animate(e.currentTarget, {
      scale: [0.97, 1],
      ease: MUSEO_SPRING_CLICK(),
    });
  };

  return (
    <section
      ref={heroAnimRef}
      data-stage-slot="hero"
      aria-label="Museo Deep Time interactive 3D exhibition"
      className="relative w-full h-[100svh] min-h-[680px] max-h-[1080px] bg-[#0A0A0A] text-[#EDE9E0] overflow-hidden"
    >
      {/* Instant LCP Static Poster (remains visible on load, WebGL error, or reduced-motion fallback) */}
      <div
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500"
        style={{ opacity: showPoster ? 1 : 0 }}
      >
        <Image
          key={active.poster}
          src={active.poster}
          alt={active.posterAlt}
          fill
          loading="eager"
          sizes="(max-width: 1024px) 100vw, 100vw"
          className="object-cover object-center lg:object-[70%_center]"
        />
      </div>

      {/* Subtle Fluted Museum Hall Depth (pure CSS — zero draw calls) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(237, 233, 224, 0.018) 0px, rgba(237, 233, 224, 0.018) 1px, transparent 1px, transparent 96px)',
          maskImage: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.85) 35%, rgba(0,0,0,0.3) 85%, transparent 100%)',
        }}
      />

      {/* Subtle Halogen Overhead Shaft & Architectural Chamber Depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse 38% 58% at 69% 36%, rgba(255, 224, 155, 0.16) 0%, rgba(10, 10, 10, 0.12) 44%, rgba(10, 10, 10, 0.96) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse 26% 12% at 69% 74%, rgba(255, 212, 0, 0.06) 0%, rgba(10, 10, 10, 0) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 z-[1] bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/75 to-transparent"
      />

      {/* Quiet hairline status for initial 3D load or WebGL recovery (never a blocking preloader) */}
      {webglRecovering && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] bg-[#0A0A0A] text-[#FFD400] border border-[#FFD400]/60 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em]"
        >
          Restoring 3D context — viewing archival plate
        </div>
      )}
      {webglHealthy && !heroModelReady && !failedModelIds[active.id] && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[72px] inset-x-0 h-[1px] z-30 overflow-hidden bg-white/10"
        >
          <div className="h-full w-1/3 bg-[#FFD400] animate-pulse" />
        </div>
      )}

      {/* Architectural Registration Hairlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-y-0 left-12 w-px bg-white/[0.06] z-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-y-0 right-12 w-px bg-white/[0.06] z-20"
      />

      {/* Minimal Optical L-Bracket Corner Ticks (No Boxy Wireframe Rectangle) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute left-[45%] right-[14%] top-[14%] bottom-[22%] z-20"
      >
        <span className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#FFD400]/75" />
        <span className="absolute top-0 right-0 w-3 h-3 border-t border-r border-white/35" />
        <span className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-white/35" />
        <span className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#FFD400]/75" />

        <div className="hero-meta-stagger inline-flex items-center gap-2.5 absolute -top-6 left-0 bg-[#0A0A0A]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/85">
          <span className="w-1.5 h-1.5 bg-[#FFD400] shrink-0" />
          <span>{active.annotations.upper}</span>
        </div>

        <div className="hero-meta-stagger flex items-center justify-between gap-4 absolute -bottom-7 left-0 right-0 font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/75">
          <div className="inline-flex items-center gap-2.5 bg-[#0A0A0A]/85 px-2 py-0.5">
            <span className="w-1.5 h-1.5 border border-[#FFD400] shrink-0" />
            <span>{active.annotations.lower}</span>
          </div>
          <div className="inline-flex items-center gap-2 bg-[#0A0A0A]/85 px-2 py-0.5 text-[#EDE9E0]/70 tabular-nums">
            <span className="inline-block w-8 h-px bg-[#EDE9E0]/55" />
            <span>{active.id === 'trex-sue' ? '1.5 m' : active.id === 'rosetta-stone' ? '1.12 m' : '0.21 m'}</span>
          </div>
        </div>
      </div>

      {/* Right-Edge Minimal Specimen Switcher Rail */}
      <div
        role="tablist"
        aria-label="Hero 3D exhibition specimens"
        className="hidden md:flex flex-col gap-1 absolute right-5 sm:right-8 lg:right-12 top-1/2 -translate-y-1/2 z-30 bg-[#0A0A0A]/80 border border-white/10 py-1.5 px-1"
      >
        {HERO_SPECIMENS.map((item) => {
          const isSelected = item.id === active.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onPointerDown={handlePulseButton}
              onClick={() => handleSelectSpecimen(item.id)}
              className={`group flex items-center justify-end gap-3 min-h-[44px] px-2 font-mono text-[11px] uppercase tracking-[0.18em] transition-colors cursor-pointer ${
                isSelected ? 'text-[#FFD400]' : 'text-[#EDE9E0]/50 hover:text-[#EDE9E0]'
              }`}
            >
              <span className="transition-transform duration-200 group-hover:-translate-x-1">
                {item.shortLabel}
              </span>
              <span
                aria-hidden="true"
                className={`h-px transition-all duration-300 ${
                  isSelected
                    ? 'w-8 bg-[#FFD400]'
                    : 'w-3 bg-white/30 group-hover:w-6 group-hover:bg-[#EDE9E0]'
                }`}
              />
              <span className="tabular-nums">{item.index}</span>
            </button>
          );
        })}
      </div>

      {/* Monumental Foreground Typography & Controls */}
      <div className="hero-scroll-parallax pointer-events-none relative z-20 h-full w-full px-5 sm:px-8 lg:px-12 pt-24 pb-7 flex flex-col justify-between will-change-transform">
        {/* Top Provenance Line */}
        <div>
          <div className="hero-rule-draw origin-left h-px w-full bg-white/15 mb-4" />
          <div className="hero-meta-stagger flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#EDE9E0]/70">
            <span>{active.title}</span>
            <span className="tabular-nums text-[#FFD400]">{active.age}</span>
          </div>
        </div>

        {/* Bottom Monumental Lockup */}
        <div className="w-full">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-6 border-b border-white/15">
            <div>
              <h1 className="font-sans font-extrabold uppercase tracking-[-0.06em] leading-[0.82] text-[#EDE9E0] text-[clamp(3.2rem,11.8vw,11rem)]">
                <span className="block overflow-hidden">
                  <span className="hero-line-inner block">DEEP</span>
                </span>
                <span className="block overflow-hidden">
                  <span className="hero-line-inner block">
                    TIME<span className="text-[#FFD400]">.</span>
                  </span>
                </span>
              </h1>
              <p className="hero-meta-stagger mt-5 sm:mt-6 font-sans text-sm sm:text-base lg:text-lg text-[#EDE9E0]/78 leading-snug max-w-[44ch]">
                Forty-four fossils and ancient instruments spanning 4.54 billion years. Lit in real time and free in your browser.
              </p>
            </div>

            {/* Razor Architectural Actions */}
            <div className="hero-meta-stagger pointer-events-auto flex flex-nowrap sm:flex-wrap items-center gap-2.5 sm:gap-3 shrink-0 w-full sm:w-auto">
              <Link
                href="/museum"
                onPointerDown={handlePulseButton}
                className="group flex-1 sm:flex-none inline-flex items-center justify-center gap-2 sm:gap-3 min-h-[48px] sm:min-h-[52px] px-4 sm:px-7 bg-[#FFD400] text-[#0A0A0A] font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] sm:tracking-[0.18em] hover:bg-[#EDE9E0] transition-colors whitespace-nowrap"
              >
                <span>Enter archive</span>
                <ArrowUpRightIcon className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
              </Link>

              {webglHealthy && (
                <button
                  type="button"
                  onPointerDown={handlePulseButton}
                  onClick={() => {
                    soundEngine.playToggle(!orbitActive);
                    setOrbitTarget(orbitActive ? 'none' : 'hero');
                  }}
                  aria-pressed={orbitActive}
                  aria-label={orbitActive ? 'Exit 3D orbit' : 'Orbit specimen 360 degrees'}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[48px] sm:min-h-[52px] px-4 sm:px-6 border font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] sm:tracking-[0.18em] transition-colors cursor-pointer whitespace-nowrap ${
                    orbitActive
                      ? 'border-[#FFD400] text-[#0A0A0A] bg-[#FFD400]'
                      : 'border-white/35 text-[#EDE9E0] bg-[#0A0A0A]/80 hover:border-[#EDE9E0] hover:bg-[#EDE9E0]/10'
                  }`}
                >
                  <CubeIcon className="w-4 h-4 shrink-0" />
                  <span>{orbitActive ? 'Exit orbit' : 'Orbit 360°'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile Thumb-Zone Switcher + Bottom Coordinates */}
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#EDE9E0]/55">
            <div className="flex items-center gap-4 truncate">
              <span className="tabular-nums">{active.coordinates}</span>
              <span className="hidden sm:inline text-white/25">/</span>
              <span className="hidden sm:inline truncate">{active.institution}</span>
            </div>

            <div
              role="tablist"
              aria-label="Mobile specimen switcher"
              className="pointer-events-auto flex md:hidden items-center gap-2 overflow-x-auto hide-scrollbar"
            >
              {HERO_SPECIMENS.map((item) => {
                const isSelected = item.id === active.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectSpecimen(item.id)}
                    className={`min-h-[44px] px-3.5 border font-mono text-[11px] uppercase tracking-wider shrink-0 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A] font-bold'
                        : 'border-white/25 text-[#EDE9E0]/80'
                    }`}
                  >
                    {item.index} {item.shortLabel}
                  </button>
                );
              })}
            </div>

            <span className="hidden md:inline text-[#EDE9E0]/70">
              {orbitActive ? 'Drag specimen to rotate · Esc to exit' : 'Scroll to descend ↓'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
