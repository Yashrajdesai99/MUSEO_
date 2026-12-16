'use client';

import React, { useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { animate } from 'animejs';
import { soundEngine } from '@/hooks/useGlobalSound';
import { useStageStore } from './stage/stageStore';
import {
  ORRERY_ATTRIBUTION,
  ORRERY_PLANETS,
  ORRERY_POSTER_URL,
  ORRERY_SPEED_PRESETS,
} from './stage/orreryData';
import { MUSEO_SPRING_CLICK } from './useAnimeScope';
import { ArrowRightIcon, CubeIcon } from './LandingIcons';

export function OrrerySection() {
  const activeChapter = useStageStore((s) => s.activeChapter);
  const playing = useStageStore((s) => s.orreryPlaying);
  const speed = useStageStore((s) => s.orrerySpeed);
  const selectedPlanetId = useStageStore((s) => s.orrerySelectedPlanet);
  const orbitTarget = useStageStore((s) => s.orbitTarget);
  const webglHealthy = useStageStore((s) => s.webglHealthy);
  const orreryModelReady = useStageStore((s) => s.orreryModelReady);
  const failedModelIds = useStageStore((s) => s.failedModelIds);

  const setPlaying = useStageStore((s) => s.setOrreryPlaying);
  const setSpeed = useStageStore((s) => s.setOrrerySpeed);
  const setSelectedPlanet = useStageStore((s) => s.setOrrerySelectedPlanet);
  const setOrbitTarget = useStageStore((s) => s.setOrbitTarget);

  const plaqueRef = useRef<HTMLDivElement>(null);
  const selectedPlanet =
    ORRERY_PLANETS.find((p) => p.id === selectedPlanetId) || ORRERY_PLANETS[2];
  const orbitActive = orbitTarget === 'orrery';
  const showPoster =
    activeChapter !== 'orrery' ||
    !webglHealthy ||
    !orreryModelReady ||
    Boolean(failedModelIds['orrery']);

  // Subtle Anime.js v4 mechanical detent on planet selection change
  const prevPlanetRef = useRef(selectedPlanet.id);
  useEffect(() => {
    if (prevPlanetRef.current === selectedPlanet.id) return;
    prevPlanetRef.current = selectedPlanet.id;
    if (!plaqueRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animate(plaqueRef.current, {
      opacity: [0.65, 1],
      translateY: [5, 0],
      duration: 240,
      ease: 'outCubic',
    });
  }, [selectedPlanet.id]);

  const handlePulse = (e: React.PointerEvent<HTMLElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animate(e.currentTarget, {
      scale: [0.97, 1],
      ease: MUSEO_SPRING_CLICK(),
    });
  };

  return (
    <section
      id="orrery"
      aria-label="The Celestial Orrery — interactive animated solar system mechanism"
      className="scroll-mt-[72px] w-full overflow-x-clip bg-[#0A0A0A] text-[#EDE9E0] grid grid-cols-1 lg:grid-cols-12 lg:h-[calc(100svh-72px)] lg:min-h-[660px] lg:max-h-[840px] border-t border-white/12"
    >
      {/* Left Precision Instrument Console */}
      <div className="order-2 lg:order-1 lg:col-span-5 bg-[#171717]/35 px-5 sm:px-8 lg:px-11 py-9 sm:py-11 lg:py-8 flex flex-col justify-between gap-5 border-t lg:border-t-0 lg:border-r border-white/12">
        <div>
          <p className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-[#FFD400] mb-2.5">
            Heliocentric Clockwork · 8 Planets · Live 3D
          </p>
          <h2 className="font-sans text-3xl sm:text-4xl xl:text-[2.8rem] font-extrabold uppercase tracking-[-0.04em] leading-[0.94] text-[#EDE9E0] mb-3">
            The Celestial Orrery
          </h2>
          <p className="text-sm text-[#EDE9E0]/72 leading-relaxed max-w-[44ch] mb-5">
            From Antikythera bronze epicycles to brass tripod planetaria — an animated mechanical solar system driven in exact binary harmonic ratios across eight planetary arms.
          </p>

          {/* Active Planet Telemetry Plaque */}
          <div
            ref={plaqueRef}
            className="border border-white/15 bg-[#0A0A0A] p-4 mb-3.5"
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 shrink-0 border border-white/30"
                  style={{ backgroundColor: selectedPlanet.swatch }}
                />
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FFD400] tabular-nums">
                  Track {selectedPlanet.order} · {selectedPlanet.nodeName}
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/60 tabular-nums">
                {selectedPlanet.turnsPerLoop} rev / loop
              </span>
            </div>

            <h3 className="font-sans text-lg font-extrabold uppercase tracking-[-0.02em] text-[#EDE9E0] mb-1">
              {selectedPlanet.name}
            </h3>
            <p className="text-xs text-[#EDE9E0]/70 leading-relaxed mb-3">
              {selectedPlanet.note}
            </p>

            <div className="grid grid-cols-3 border-t border-white/12 pt-2.5 gap-2 font-mono text-[10px] tabular-nums">
              <div>
                <span className="block uppercase tracking-[0.14em] text-[#EDE9E0]/52 mb-0.5">
                  Orbit
                </span>
                <span className="text-[#EDE9E0] font-bold">{selectedPlanet.periodLabel}</span>
              </div>
              <div>
                <span className="block uppercase tracking-[0.14em] text-[#EDE9E0]/52 mb-0.5">
                  Distance
                </span>
                <span className="text-[#EDE9E0] font-bold">{selectedPlanet.distanceAU}</span>
              </div>
              <div>
                <span className="block uppercase tracking-[0.14em] text-[#EDE9E0]/52 mb-0.5">
                  Diameter
                </span>
                <span className="text-[#EDE9E0] font-bold">{selectedPlanet.diameterKm}</span>
              </div>
            </div>
          </div>

          {/* 8-Planet Track Selector (all >= 44px tap targets) */}
          <div
            role="group"
            aria-label="Highlight planetary orbit track"
            className="grid grid-cols-4 border border-white/15 bg-[#0A0A0A] divide-x divide-y divide-white/12 mb-4"
          >
            {ORRERY_PLANETS.map((planet) => {
              const active = planet.id === selectedPlanet.id;
              return (
                <button
                  key={planet.id}
                  type="button"
                  aria-pressed={active}
                  onPointerDown={handlePulse}
                  onClick={() => {
                    soundEngine.playSelect(0.5);
                    setSelectedPlanet(planet.id);
                  }}
                  className={`min-h-[44px] px-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    active
                      ? 'bg-[#FFD400] text-[#0A0A0A] font-bold'
                      : 'text-[#EDE9E0]/78 hover:text-[#FFD400] hover:bg-[#171717]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 shrink-0"
                    style={{ backgroundColor: active ? '#0A0A0A' : planet.swatch }}
                  />
                  <span className="truncate">{planet.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Playback, Orbit Speed & Actions */}
        <div className="flex flex-col gap-3 pt-3 border-t border-white/12">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={playing}
              onPointerDown={handlePulse}
              onClick={() => {
                soundEngine.playToggle(!playing);
                setPlaying(!playing);
              }}
              className="min-h-[44px] px-4 bg-[#FFD400] text-[#0A0A0A] font-mono text-[10px] font-bold uppercase tracking-[0.16em] hover:bg-[#EDE9E0] transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>

            <div
              role="group"
              aria-label="Orrery playback speed"
              className="flex border border-white/20 bg-[#0A0A0A]"
            >
              {ORRERY_SPEED_PRESETS.map((preset) => {
                const active = speed === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      soundEngine.playClick(0.4);
                      setSpeed(preset);
                    }}
                    className={`min-h-[44px] min-w-[44px] px-2.5 font-mono text-[10px] tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EDE9E0] text-[#0A0A0A] font-bold'
                        : 'text-[#EDE9E0]/72 hover:text-[#FFD400]'
                    }`}
                  >
                    {preset}×
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={orbitActive}
                onPointerDown={handlePulse}
                onClick={() => {
                  soundEngine.playToggle(!orbitActive);
                  setOrbitTarget(orbitActive ? 'none' : 'orrery');
                }}
                className={`min-h-[44px] px-4 border font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer inline-flex items-center gap-2 ${
                  orbitActive
                    ? 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
                    : 'border-white/20 bg-[#0A0A0A] text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400]'
                }`}
              >
                <CubeIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{orbitActive ? 'Exit Orbit (Esc)' : 'Inspect 3D'}</span>
              </button>

              <Link
                href="/time-machine?view=orrery"
                className="min-h-[44px] px-4 border border-white/20 bg-[#0A0A0A] font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] transition-colors inline-flex items-center gap-2"
              >
                <span>Open in Time Machine</span>
                <ArrowRightIcon className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </div>
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#EDE9E0]/48">
            3D Model:{' '}
            <a
              href={ORRERY_ATTRIBUTION.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-[#FFD400] transition-colors"
            >
              “{ORRERY_ATTRIBUTION.title}” by {ORRERY_ATTRIBUTION.author}
            </a>{' '}
            ({ORRERY_ATTRIBUTION.license})
          </p>
        </div>
      </div>

      {/* Right Seamless Obsidian Persistent 3D Stage Aperture (no stacking context so z-[5] Canvas paints above bg/poster & below z-20 badges on mobile AND desktop) */}
      <div
        data-stage-slot="orrery"
        className="order-1 lg:order-2 relative z-auto lg:col-span-7 h-[310px] sm:h-[360px] lg:h-full lg:min-h-0 lg:max-h-none bg-[#0A0A0A] overflow-hidden"
      >
        {/* Static high-resolution poster fallback */}
        <div
          className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ${
            showPoster ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Image
            src={ORRERY_POSTER_URL}
            alt="Brass and mahogany mechanical solar system orrery with eight orbiting planets illuminated on matte obsidian"
            fill
            loading="lazy"
            sizes="(max-width: 1024px) 100vw, 58vw"
            className="object-cover"
          />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 w-20 z-10 bg-gradient-to-r from-[#0A0A0A] to-transparent"
        />

        <div className="pointer-events-none absolute top-4 right-5 lg:top-5 lg:right-6 z-20 bg-[#0A0A0A]/85 px-2.5 py-1 border border-white/12 font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/80 tabular-nums">
          Harmonic 1 : 2 : 4 … 128 · {speed}×
        </div>

        <div className="pointer-events-none absolute bottom-4 left-5 lg:left-6 right-5 lg:right-6 z-20 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 bg-[#0A0A0A]/88 border border-white/18 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em]">
            <span
              aria-hidden="true"
              className="w-2 h-2 shrink-0"
              style={{ backgroundColor: selectedPlanet.swatch }}
            />
            <span className="text-[#EDE9E0] tabular-nums">
              {selectedPlanet.name} · {selectedPlanet.distanceAU}
            </span>
          </div>
          {orbitActive && (
            <span className="bg-[#FFD400] text-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
              Drag to orbit · Esc to exit
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
