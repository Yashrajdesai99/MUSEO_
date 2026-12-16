'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { TIME_MACHINE_ERAS } from './timeMachineData';
import type { EarthViewMode, TimeMachineStageMode } from './TimeMachineEarthCanvas';
import {
  ORRERY_ATTRIBUTION,
  ORRERY_PLANETS,
  ORRERY_POSTER_URL,
  ORRERY_SPEED_PRESETS,
  type OrreryPlanetId,
} from '@/components/landing/stage/orreryData';
import { getSpecimenPlate } from '@/lib/specimenPlates';
import { getEntityById } from '@/data/entities';
import { isFossil, isCulturalArtifact } from '@/types/museum';
import { getMuseumProvenance } from '@/utils/museumLinks';
import { gsap, useGSAP, MUSEO_EASE } from '@/lib/gsap';
import { scrollToTarget } from '@/lib/lenis';
import { ArrowUpRightIcon, ArrowRightIcon } from '@/components/landing/LandingIcons';

const TimeMachineEarthCanvas = dynamic(
  () => import('./TimeMachineEarthCanvas').then((m) => m.TimeMachineEarthCanvas),
  { ssr: false }
);

const VOYAGE_MS = 5800;

const VIEW_MODES: { id: EarthViewMode; label: string }[] = [
  { id: 'natural', label: 'Natural' },
  { id: 'thermal', label: 'Thermal' },
  { id: 'biosphere', label: 'Biosphere' },
];

export function TimeMachineExperience() {
  const [eraIdx, setEraIdx] = useState(0);
  const [selectedSpecimenId, setSelectedSpecimenId] = useState<string>(TIME_MACHINE_ERAS[0].specimens[0]?.id ?? '');
  const [stageMode, setStageMode] = useState<TimeMachineStageMode>('earth');
  const [viewMode, setViewMode] = useState<EarthViewMode>('natural');
  const [zoomOffset, setZoomOffset] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [earthReady, setEarthReady] = useState(false);
  const [orreryReady, setOrreryReady] = useState(false);
  const [orreryPlaying, setOrreryPlaying] = useState(true);
  const [orrerySpeed, setOrrerySpeed] = useState<number>(1);
  const [orrerySelectedPlanet, setOrrerySelectedPlanet] = useState<OrreryPlanetId>('earth');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [voyageProgress, setVoyageProgress] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const era = TIME_MACHINE_ERAS[eraIdx];
  const isOrrery = stageMode === 'orrery';
  const isHybridPlate = !isOrrery && era.visualType === 'hybrid-plate';
  const activePlanet =
    ORRERY_PLANETS.find((p) => p.id === orrerySelectedPlanet) || ORRERY_PLANETS[2];

  // Scoped GSAP ScrollTrigger choreography on deep-time bar & dossier milestones
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const line = pageRef.current?.querySelector('.tm-milestone-line');
      if (line) {
        gsap.fromTo(
          line,
          { scaleY: 0 },
          {
            scaleY: 1,
            transformOrigin: 'top',
            ease: 'none',
            scrollTrigger: {
              trigger: line.parentElement,
              start: 'top 78%',
              end: 'bottom 68%',
              scrub: 0.45,
            },
          }
        );
      }

      const cards = gsap.utils.toArray<HTMLElement>('.tm-milestone-card');
      if (cards.length) {
        gsap.fromTo(
          cards,
          { x: 22 },
          {
            x: 0,
            duration: 0.58,
            stagger: 0.08,
            ease: MUSEO_EASE,
            scrollTrigger: {
              trigger: cards[0],
              start: 'top 88%',
              once: true,
            },
          }
        );
      }
    },
    { scope: pageRef, dependencies: [eraIdx], revertOnUpdate: true }
  );

  // Sync active dossier specimen whenever era changes
  useEffect(() => {
    setSelectedSpecimenId(era.specimens[0]?.id ?? '');
  }, [era]);

  const activeEntity = selectedSpecimenId ? getEntityById(selectedSpecimenId) : undefined;
  const activeProv = activeEntity ? getMuseumProvenance(activeEntity.currentLocation, activeEntity.id) : null;
  const activeDiscoverer = activeEntity
    ? isFossil(activeEntity)
      ? activeEntity.excavatedBy
      : activeEntity.discoverer
    : undefined;
  const activeSite = activeEntity
    ? activeEntity.placeOfDiscovery || (isCulturalArtifact(activeEntity) ? activeEntity.origin : undefined) || 'Archival field locality'
    : 'Archival field locality';

  // Honor reduced motion & read optional ?era=<id> deep-link on initial mount
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setMotionEnabled(!mq.matches);
    const onMq = (e: MediaQueryListEvent) => setMotionEnabled(!e.matches);
    mq.addEventListener('change', onMq);

    const params = new URLSearchParams(window.location.search);
    const reqEra = params.get('era');
    if (reqEra) {
      const idx = TIME_MACHINE_ERAS.findIndex((item) => item.id === reqEra);
      if (idx >= 0) setEraIdx(idx);
    }
    if (params.get('view') === 'orrery') {
      setStageMode('orrery');
    }

    return () => mq.removeEventListener('change', onMq);
  }, []);

  // Auto-Voyage smooth timer with live cadmium-yellow progress bar
  useEffect(() => {
    if (!isPlaying) {
      setVoyageProgress(0);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(1, elapsed / VOYAGE_MS);
      setVoyageProgress(pct);
      if (pct >= 1) {
        setEraIdx((curr) => (curr + 1) % TIME_MACHINE_ERAS.length);
      } else {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, eraIdx]);

  // Keyboard shortcuts: Left/Right arrows, 1–7 direct jump, Space toggles auto-voyage, Esc pauses
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        if (stageMode === 'orrery') {
          setOrrerySelectedPlanet((curr) => {
            const i = ORRERY_PLANETS.findIndex((p) => p.id === curr);
            return ORRERY_PLANETS[(i + 1) % ORRERY_PLANETS.length].id;
          });
        } else {
          setIsPlaying(false);
          setEraIdx((i) => Math.min(TIME_MACHINE_ERAS.length - 1, i + 1));
        }
      } else if (e.key === 'ArrowLeft') {
        if (stageMode === 'orrery') {
          setOrrerySelectedPlanet((curr) => {
            const i = ORRERY_PLANETS.findIndex((p) => p.id === curr);
            return ORRERY_PLANETS[(i - 1 + ORRERY_PLANETS.length) % ORRERY_PLANETS.length].id;
          });
        } else {
          setIsPlaying(false);
          setEraIdx((i) => Math.max(0, i - 1));
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        if (stageMode === 'orrery') setOrreryPlaying((p) => !p);
        else setIsPlaying((p) => !p);
      } else if (e.key === 'Escape') {
        setIsPlaying(false);
        setZoomOffset(0);
      } else if (e.key >= '1' && e.key <= '7') {
        setIsPlaying(false);
        setStageMode('earth');
        setEraIdx(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stageMode]);

  const selectEra = useCallback((idx: number) => {
    setIsPlaying(false);
    setStageMode('earth');
    setEraIdx(Math.max(0, Math.min(TIME_MACHINE_ERAS.length - 1, idx)));
    if (railRef.current) {
      const btn = railRef.current.children[idx] as HTMLElement | undefined;
      btn?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, []);

  const handleEarthReady = useCallback(() => {
    setEarthReady(true);
  }, []);

  const handleOrreryReady = useCallback(() => {
    setOrreryReady(true);
  }, []);

  return (
    <div ref={pageRef} className="min-h-screen w-full bg-[#0A0A0A] text-[#EDE9E0] pt-16 md:pt-[72px] overflow-x-hidden">
      <div className="sr-only" aria-live="polite">
        Era {era.index} of 7: {era.title}, {era.dateRange}.
      </div>

      {/* ─── FULL-BLEED OBSIDIAN ORBITAL OBSERVATORY ─── */}
      <section
        aria-label="Interactive planetary Time Machine stage"
        className="relative w-full h-auto lg:h-[calc(100vh-72px)] min-h-[calc(100svh-64px)] lg:min-h-[640px] lg:max-h-[860px] overflow-hidden bg-[#0A0A0A] border-b border-white/15 flex flex-col justify-between"
      >
        {/* Subtle 3D-Scene-Keyed Atmospheric Backlight (behind canvas) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 transition-all duration-1000 ease-out"
          style={{
            background: `radial-gradient(ellipse 52% 68% at 72% 48%, rgba(${era.sceneGlowRgb}, 0.24) 0%, rgba(${era.sceneGlowRgb}, 0.06) 40%, #0A0A0A 74%)`,
          }}
        />

        {/* 1px Swiss Architectural Crosshair Registration Marks (0px sharp geometry) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] hidden sm:block">
          <div className="absolute top-6 left-6 w-6 h-6 border-t border-l border-white/25" />
          <div className="absolute top-6 right-6 w-6 h-6 border-t border-r border-white/25" />
          <div className="absolute bottom-[90px] left-6 w-6 h-6 border-b border-l border-white/20" />
          <div className="absolute bottom-[90px] right-6 w-6 h-6 border-b border-r border-white/20" />
        </div>

        {/* High-Resolution Static Poster + Sharp Square Reticle while 3D scene initializes */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 inset-x-0 h-[440px] lg:inset-0 lg:h-auto z-[8] transition-opacity duration-700 ${
            (isOrrery ? orreryReady : earthReady) ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <Image
            src={isOrrery ? ORRERY_POSTER_URL : era.image}
            alt=""
            fill
            loading="eager"
            sizes="100vw"
            className="object-cover opacity-35"
          />
          <div className="absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-[18%]">
            <div className="relative w-52 h-52 lg:w-56 lg:h-56 border border-white/20 bg-[#0A0A0A]/55 flex flex-col items-center justify-center gap-2">
              <span className="w-2 h-2 bg-[#FFD400]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#EDE9E0]/80">
                {isOrrery ? 'Initializing Orrery' : 'Initializing Globe'}
              </span>
            </div>
          </div>
        </div>

        {/* Single Persistent Interactive 3D Planetary / Solar Orrery Canvas (dedicated unobstructed mobile aperture above copy, full-bleed on desktop) */}
        <div className="order-2 relative w-full h-[300px] sm:h-[360px] lg:order-none lg:absolute lg:inset-0 lg:h-full z-10 cursor-grab active:cursor-grabbing shrink-0">
          <TimeMachineEarthCanvas
            stageMode={stageMode}
            earthEra={era.earthEra}
            showClouds={era.showClouds}
            showCityLights={era.showCityLights}
            mode={viewMode}
            cameraDistance={era.cameraDistance}
            cameraTilt={era.cameraTilt}
            sceneTint={era.sceneTint}
            moonDistance={era.moonDistance}
            moonScale={era.moonScale}
            debrisIntensity={era.debrisIntensity}
            zoomOffset={zoomOffset}
            motionEnabled={motionEnabled}
            orreryPlaying={orreryPlaying}
            orrerySpeed={orrerySpeed}
            orrerySelectedPlanet={orrerySelectedPlanet}
            fallbackImage={isOrrery ? ORRERY_POSTER_URL : era.image}
            fallbackAlt={
              isOrrery
                ? 'Brass and mahogany mechanical solar system orrery with eight orbiting planets'
                : era.imageAlt
            }
            onEarthReady={handleEarthReady}
            onOrreryReady={handleOrreryReady}
          />
        </div>

        {/* Directional Contrast Scrims (desktop only — mobile separates canvas & copy cleanly!) */}
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute inset-0 z-[12] bg-gradient-to-r from-[#0A0A0A]/94 via-[#0A0A0A]/36 to-transparent"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute inset-x-0 bottom-0 h-44 z-[12] bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/75 to-transparent"
        />

        {/* Framed 0px Exhibition Plate Overlay for Human History Eras (keeps live night-lights Earth behind) */}
        <AnimatePresence mode="wait" initial={false}>
          {isHybridPlate && (
            <motion.div
              key={`plate-${era.id}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="hidden sm:block pointer-events-none absolute right-6 lg:right-[8%] xl:right-[10%] top-1/2 -translate-y-1/2 z-[15] w-[240px] lg:w-[290px] xl:w-[320px]"
            >
              <div className="bg-[#0A0A0A] border border-white/25 p-2">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#171717]">
                  <Image
                    src={era.image}
                    alt={era.imageAlt}
                    fill
                    loading="eager"
                    sizes="320px"
                    className="object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-transparent to-transparent"
                  />
                  <div className="absolute bottom-3 left-3 right-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]">
                    <span className="block text-[#FFD400] mb-0.5 tabular-nums">
                      Archival Plate · {era.anchorDate}
                    </span>
                    <span className="font-sans text-xs font-semibold normal-case tracking-normal text-[#EDE9E0]">
                      {era.plateCaption ?? era.specimens[0]?.label}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── Top Bar Controls (all >= 44×44px per MUSEO rules) ─── */}
        <div className="order-1 lg:order-none relative z-20 w-full px-5 sm:px-8 lg:px-14 pt-5 sm:pt-7 pb-2 lg:pb-0 flex flex-wrap items-center justify-between gap-2.5 lg:gap-3 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-[#FFD400] tabular-nums">
              {isOrrery ? 'SOLAR SYSTEM ORRERY · 08 TRACKS' : `THE TIME MACHINE · ${era.index} / 07`}
            </span>
            <span
              className={`font-mono text-[10px] uppercase tracking-[0.2em] px-2.5 py-1 border ${
                !isOrrery && era.domain === 'Geological Time'
                  ? 'border-white/25 bg-[#0A0A0A] text-[#EDE9E0]/82'
                  : 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A] font-bold'
              }`}
            >
              {isOrrery ? 'Heliocentric' : era.domain}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
            {/* Primary Earth Globe vs Solar Orrery Switch */}
            <div
              role="group"
              aria-label="Observatory 3D view"
              className="flex border border-white/25 bg-[#0A0A0A]"
            >
              <button
                type="button"
                aria-pressed={!isOrrery}
                onClick={() => {
                  setStageMode('earth');
                  setZoomOffset(0);
                }}
                className={`min-h-[44px] px-3 sm:px-3.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                  !isOrrery
                    ? 'bg-[#FFD400] text-[#0A0A0A] font-bold'
                    : 'text-[#EDE9E0]/78 hover:text-[#FFD400]'
                }`}
              >
                Earth Globe
              </button>
              <button
                type="button"
                aria-pressed={isOrrery}
                onClick={() => {
                  setIsPlaying(false);
                  setStageMode('orrery');
                  setZoomOffset(0);
                }}
                className={`min-h-[44px] px-3 sm:px-3.5 border-l border-white/20 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                  isOrrery
                    ? 'bg-[#FFD400] text-[#0A0A0A] font-bold'
                    : 'text-[#EDE9E0]/78 hover:text-[#FFD400]'
                }`}
              >
                Solar Orrery
              </button>
            </div>

            {isOrrery ? (
              <div
                role="group"
                aria-label="Orrery speed multiplier"
                className="flex border border-white/20 bg-[#0A0A0A]"
              >
                {ORRERY_SPEED_PRESETS.map((preset) => {
                  const active = orrerySpeed === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setOrrerySpeed(preset)}
                      className={`min-h-[44px] min-w-[44px] px-2.5 font-mono text-[10px] tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EDE9E0] text-[#0A0A0A] font-bold'
                          : 'text-[#EDE9E0]/75 hover:text-[#FFD400]'
                      }`}
                    >
                      {preset}×
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                role="group"
                aria-label="Planetary visualization mode"
                className="flex border border-white/20 bg-[#0A0A0A]"
              >
                {VIEW_MODES.map((m) => {
                  const active = viewMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setViewMode(m.id)}
                      className={`min-h-[44px] px-3 sm:px-3.5 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFD400] text-[#0A0A0A] font-bold'
                          : 'text-[#EDE9E0]/75 hover:text-[#FFD400]'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="hidden sm:flex border border-white/20 bg-[#0A0A0A]">
              <button
                type="button"
                aria-label={isOrrery ? 'Zoom closer to orrery' : 'Zoom closer to Earth'}
                onClick={() => setZoomOffset((z) => Math.max(-1.05, z - 0.35))}
                className="w-11 h-11 font-mono text-base text-[#EDE9E0] hover:text-[#FFD400] cursor-pointer transition-colors"
              >
                +
              </button>
              <button
                type="button"
                aria-label={isOrrery ? 'Zoom out from orrery' : 'Zoom out from Earth'}
                onClick={() => setZoomOffset((z) => Math.min(1.1, z + 0.35))}
                className="w-11 h-11 border-l border-white/20 font-mono text-base text-[#EDE9E0] hover:text-[#FFD400] cursor-pointer transition-colors"
              >
                −
              </button>
            </div>
          </div>
        </div>

        {/* ─── Hero Editorial Overlay Copy (Swiss-Bauhaus Geist Display) ─── */}
        <div className="order-3 lg:order-none relative z-20 w-full px-5 sm:px-8 lg:px-14 pt-3 pb-5 lg:py-0 lg:my-auto max-lg:bg-[#0A0A0A] max-lg:border-t max-lg:border-white/12 pointer-events-none">
          <div className="max-w-[460px]">
            <AnimatePresence mode="wait" initial={false}>
              {isOrrery ? (
                <motion.div
                  key="orrery-hero"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <span aria-hidden="true" className="w-5 h-[2px] bg-[#FFD400]" />
                    <span className="font-mono text-xs sm:text-[13px] font-bold uppercase tracking-[0.2em] text-[#FFD400] tabular-nums">
                      Harmonic 1 : 2 : 4 … 128
                    </span>
                  </div>

                  <h1 className="font-sans text-[clamp(2.4rem,5vw,4.35rem)] font-extrabold uppercase tracking-[-0.045em] leading-[0.9] text-[#EDE9E0] mb-4">
                    Solar Orrery
                  </h1>

                  <p className="font-sans text-base sm:text-lg font-semibold text-[#EDE9E0]/92 leading-snug mb-2 max-w-[42ch]">
                    {activePlanet.name} · {activePlanet.periodLabel} · {activePlanet.distanceAU}
                  </p>

                  <p className="font-sans text-sm text-[#EDE9E0]/72 leading-relaxed max-w-[44ch] mb-4 hidden sm:block">
                    {activePlanet.note}
                  </p>

                  <div
                    role="group"
                    aria-label="Highlight planetary orbit in orrery"
                    className="pointer-events-auto grid grid-cols-4 border border-white/20 bg-[#0A0A0A]/90 divide-x divide-y divide-white/12 mb-4"
                  >
                    {ORRERY_PLANETS.map((planet) => {
                      const active = planet.id === activePlanet.id;
                      return (
                        <button
                          key={planet.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setOrrerySelectedPlanet(planet.id)}
                          className={`min-h-[44px] px-2 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                            active
                              ? 'bg-[#FFD400] text-[#0A0A0A] font-bold'
                              : 'text-[#EDE9E0]/78 hover:text-[#FFD400]'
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
                </motion.div>
              ) : (
                <motion.div
                  key={era.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <span aria-hidden="true" className="w-5 h-[2px] bg-[#FFD400]" />
                    <span className="font-mono text-xs sm:text-[13px] font-bold uppercase tracking-[0.2em] text-[#FFD400] tabular-nums">
                      {era.dateRange}
                    </span>
                  </div>

                  <h1 className="font-sans text-[clamp(2.5rem,5.4vw,4.6rem)] font-extrabold uppercase tracking-[-0.045em] leading-[0.9] text-[#EDE9E0] mb-4">
                    {era.title}
                  </h1>

                  <p className="font-sans text-base sm:text-lg font-semibold text-[#EDE9E0]/92 leading-snug mb-2.5 max-w-[42ch]">
                    {era.headline}
                  </p>

                  <p className="font-sans text-sm text-[#EDE9E0]/72 leading-relaxed max-w-[44ch] mb-6 hidden sm:block">
                    {era.summary}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Primary Stage Navigation & Playback Control (all >= 44px) */}
            {isOrrery ? (
              <div className="pointer-events-auto flex flex-wrap items-center gap-2 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => setOrreryPlaying((p) => !p)}
                  aria-pressed={orreryPlaying}
                  className="min-h-[44px] px-4 sm:px-5 bg-[#FFD400] text-[#0A0A0A] font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] hover:bg-[#EDE9E0] transition-colors cursor-pointer inline-flex items-center gap-2 shrink-0"
                >
                  <span aria-hidden="true" className="text-[10px]">
                    {orreryPlaying ? '❚❚' : '▶'}
                  </span>
                  <span>{orreryPlaying ? 'Pause Orbits' : 'Play Orbits'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStageMode('earth');
                    setZoomOffset(0);
                  }}
                  className="min-h-[44px] px-4 border border-white/20 bg-[#0A0A0A] font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] transition-colors cursor-pointer shrink-0"
                >
                  ← Return to Earth
                </button>
              </div>
            ) : (
              <div className="pointer-events-auto flex items-center gap-2 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-pressed={isPlaying}
                  className="min-h-[44px] px-4 sm:px-5 bg-[#FFD400] text-[#0A0A0A] font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] hover:bg-[#EDE9E0] transition-colors cursor-pointer inline-flex items-center gap-2 shrink-0"
                >
                  <span aria-hidden="true" className="text-[10px]">
                    {isPlaying ? '❚❚' : '▶'}
                  </span>
                  <span>{isPlaying ? 'Pause' : 'Play Voyage'}</span>
                </button>

                <button
                  type="button"
                  disabled={eraIdx === 0}
                  onClick={() => selectEra(eraIdx - 1)}
                  aria-label="Previous era"
                  className="min-h-[44px] min-w-[44px] px-3 sm:px-4 border border-white/20 bg-[#0A0A0A] font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer shrink-0"
                >
                  ← <span className="hidden sm:inline">Earlier</span>
                </button>

                <button
                  type="button"
                  disabled={eraIdx === TIME_MACHINE_ERAS.length - 1}
                  onClick={() => selectEra(eraIdx + 1)}
                  aria-label="Next era"
                  className="min-h-[44px] min-w-[44px] px-3 sm:px-4 border border-white/20 bg-[#0A0A0A] font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer shrink-0"
                >
                  <span className="hidden sm:inline">Later</span> →
                </button>
              </div>
            )}

            <p className="hidden lg:block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/60 mt-4 whitespace-nowrap">
              {isOrrery ? (
                <>
                  Drag to orbit ·{' '}
                  <a
                    href={ORRERY_ATTRIBUTION.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="pointer-events-auto underline underline-offset-2 hover:text-[#FFD400]"
                  >
                    “{ORRERY_ATTRIBUTION.title}” by {ORRERY_ATTRIBUTION.author}
                  </a>{' '}
                  ({ORRERY_ATTRIBUTION.license})
                </>
              ) : (
                'Drag to spin · Keys ← → · 1–7 · Space to play · Esc to reset'
              )}
            </p>
          </div>
        </div>

        {/* ─── Bottom Orbital Telemetry Console ─── */}
        <div className="order-4 lg:order-none relative z-20 w-full bg-[#0A0A0A] border-t border-white/15 px-5 sm:px-8 lg:px-14 pt-3.5 pb-16 lg:py-3.5">
          {isOrrery ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-6">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/58 mb-0.5">
                  Selected Body
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#FFD400]">
                  {activePlanet.name}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/58 mb-0.5">
                  Orbital Period
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                  {activePlanet.periodLabel}
                </span>
              </div>
              <div className="hidden sm:block">
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/58 mb-0.5">
                  Mean Distance
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                  {activePlanet.distanceAU}
                </span>
              </div>
              <div className="hidden sm:block">
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/58 mb-0.5">
                  Diameter
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                  {activePlanet.diameterKm}
                </span>
              </div>
              <div className="hidden lg:block">
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/58 mb-0.5">
                  Gear Harmonic
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                  {activePlanet.turnsPerLoop} rev / loop · {orrerySpeed}×
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-6">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/58 mb-0.5">
                  Surface Temp
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                  {era.telemetry.surfaceTemp}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/58 mb-0.5">
                  Atmospheric O₂
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                  {era.telemetry.oxygen}
                </span>
              </div>
              <div className="hidden sm:block">
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/58 mb-0.5">
                  Length of Day
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                  {era.telemetry.dayLength}
                </span>
              </div>
              <div className="hidden sm:block">
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/58 mb-0.5">
                  Moon Distance
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                  {era.telemetry.moonDistanceKm}
                </span>
              </div>
              <div className="hidden lg:block">
                <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/58 mb-0.5">
                  Dominant Life
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#FFD400]">
                  {era.telemetry.lifeForm}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ─── PROPORTIONAL 4.54 Ga DEEP TIME RULER & 7-ERA SCRUBBER ─── */}
      <section
        aria-label="Proportional deep time ruler and era selector"
        className="relative px-5 sm:px-8 lg:px-14 py-10 bg-[#171717] border-b border-white/15"
      >
        {isPlaying && (
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 h-[2px] bg-[#FFD400]"
            style={{ width: `${voyageProgress * 100}%` }}
          />
        )}

        <div className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 font-mono text-[10px] uppercase tracking-[0.2em]">
            <span className="text-[#EDE9E0]/72">
              True-Scale 4.54-Billion-Year Bar
            </span>
            <span className="text-[#FFD400] font-bold tabular-nums">
              {era.title} = {era.durationLabel}
            </span>
          </div>

          <div className="w-full h-7 flex border border-white/20 bg-[#0A0A0A] overflow-hidden">
            {TIME_MACHINE_ERAS.map((item, idx) => {
              const active = idx === eraIdx;
              const isMicro = item.durationPct < 0.5;
              return (
                <button
                  key={`bar-${item.id}`}
                  type="button"
                  onClick={() => selectEra(idx)}
                  aria-label={`Jump to ${item.title} (${item.durationLabel})`}
                  title={`${item.title}: ${item.durationLabel}`}
                  className="relative h-full transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#FFD400]"
                  style={{
                    width: isMicro ? undefined : `${item.durationPct}%`,
                    minWidth: isMicro ? '10px' : undefined,
                    flexShrink: isMicro ? 0 : undefined,
                    backgroundColor: active ? '#FFD400' : item.sceneTint,
                    opacity: active ? 1 : 0.42,
                    borderRight: idx < TIME_MACHINE_ERAS.length - 1 ? '1px solid #0A0A0A' : undefined,
                  }}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-2 font-mono text-[10px] text-[#EDE9E0]/68 tabular-nums">
            <span>4.54 Ga · Birth of Earth</span>
            <span className="hidden sm:inline">Precambrian = 76.2% of Earth history</span>
            <span className="text-[#FFD400]">Early Humans 0.08% · Civilizations 0.0002%</span>
          </div>
        </div>

        <div className="mb-3">
          <label htmlFor="time-machine-scrubber" className="sr-only">
            Scrub across the seven eras of Earth and human history
          </label>
          <input
            id="time-machine-scrubber"
            type="range"
            min={0}
            max={TIME_MACHINE_ERAS.length - 1}
            step={1}
            value={eraIdx}
            onChange={(e) => selectEra(Number(e.target.value))}
            className="w-full slider-on-dark cursor-pointer"
          />
        </div>

        <div ref={railRef} className="flex overflow-x-auto hide-scrollbar gap-2 pb-1">
          {TIME_MACHINE_ERAS.map((item, idx) => {
            const active = idx === eraIdx;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectEra(idx)}
                className={`relative flex-1 min-w-[148px] min-h-[78px] p-4 border text-left transition-colors cursor-pointer flex flex-col justify-between overflow-hidden ${
                  active
                    ? 'bg-[#FFD400] border-[#FFD400] text-[#0A0A0A]'
                    : 'bg-[#0A0A0A] border-white/15 text-[#EDE9E0] hover:border-[#FFD400]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] gap-2 tabular-nums">
                  <span className={active ? 'text-[#0A0A0A] font-bold' : 'text-[#FFD400] font-bold'}>
                    {item.index}
                  </span>
                  <span className={active ? 'text-[#0A0A0A]/80 font-semibold' : 'text-[#EDE9E0]/62'}>
                    {item.anchorDate}
                  </span>
                </div>
                <span className="font-sans text-base font-extrabold uppercase tracking-[-0.02em] leading-tight">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ─── CURATORIAL ERA DOSSIER & REAL MUSEUM SPECIMENS ─── */}
      <section aria-label="Curatorial era dossier and museum records" className="px-5 sm:px-8 lg:px-14 py-14 sm:py-20 bg-[#0A0A0A]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 pb-14 border-b border-white/15">
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FFD400] mb-3">
              Curatorial Dossier · {era.domain}
            </p>
            <h2 className="font-sans text-4xl sm:text-5xl font-extrabold uppercase tracking-[-0.04em] leading-[0.94] text-[#EDE9E0] mb-5">
              {era.title}
            </h2>
            <p className="font-sans text-sm sm:text-base text-[#EDE9E0]/75 leading-relaxed mb-8 max-w-[54ch]">
              {era.summary}
            </p>

            <div className="border-t border-white/15 pt-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#EDE9E0]/62 mb-4">
                Key Planetary Developments
              </p>
              <ul className="space-y-3 font-sans text-sm text-[#EDE9E0]/88">
                {era.keyDevelopments.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span aria-hidden="true" className="w-1.5 h-1.5 mt-2 bg-[#FFD400] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#EDE9E0]/62 mb-5">
              Landmark Milestones · {era.dateRange}
            </p>
            <div className="relative pl-6 space-y-5">
              <span
                aria-hidden="true"
                className="tm-milestone-line absolute left-0 inset-y-0 w-px bg-white/25 will-change-transform"
              />
              {era.milestones.map((m) => (
                <div key={m.title} className="tm-milestone-card relative bg-[#171717] border border-white/15 p-5 sm:p-6">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[29px] top-7 w-2.5 h-2.5 bg-[#FFD400] border border-[#0A0A0A]"
                  />
                  <span className="block font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD400] tabular-nums mb-1.5">
                    {m.date}
                  </span>
                  <h3 className="font-sans text-xl sm:text-2xl font-extrabold uppercase tracking-[-0.025em] text-[#EDE9E0] leading-tight mb-2">
                    {m.title}
                  </h3>
                  <p className="font-sans text-sm text-[#EDE9E0]/75 leading-relaxed">
                    {m.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-12 sm:pt-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#FFD400] mb-2">
                Archived Specimens From This Era
              </p>
              <h3 className="font-sans text-3xl sm:text-4xl font-extrabold uppercase tracking-[-0.035em] text-[#EDE9E0]">
                Inspect Real Cataloged Evidence
              </h3>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {era.relatedRoute && (
                <Link
                  href={era.relatedRoute.href}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 bg-[#FFD400] text-[#0A0A0A] font-mono text-[11px] font-bold uppercase tracking-[0.16em] hover:bg-[#EDE9E0] transition-colors"
                >
                  <span>{era.relatedRoute.label}</span>
                  <ArrowRightIcon className="w-4 h-4" />
                </Link>
              )}
              <Link
                href="/museum"
                className="inline-flex items-center gap-2 min-h-[44px] px-5 border border-white/20 text-[#EDE9E0] font-mono text-[11px] uppercase tracking-[0.16em] hover:border-[#FFD400] hover:text-[#FFD400] transition-colors"
              >
                <span>Browse All 44 Records</span>
                <ArrowUpRightIcon className="w-3.5 h-3.5 text-[#FFD400]" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {era.specimens.map((sp) => {
              const plate = getSpecimenPlate(sp.id);
              const isSelected = sp.id === selectedSpecimenId;
              return (
                <button
                  key={sp.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedSpecimenId(sp.id);
                    window.requestAnimationFrame(() => {
                      scrollToTarget('#era-artifact-dossier', { offset: -88, duration: 0.9 });
                    });
                  }}
                  className={`group flex flex-col border text-left transition-colors overflow-hidden cursor-pointer ${
                    isSelected
                      ? 'border-[#FFD400] bg-[#171717]'
                      : 'border-white/15 bg-[#171717]/75 hover:border-[#FFD400]'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full bg-[#0A0A0A] border-b border-white/15 overflow-hidden">
                    {plate ? (
                      <Image
                        src={plate}
                        alt={sp.label}
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col justify-between p-5">
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FFD400]">
                          Archival Folio · {sp.category}
                        </span>
                        <span className="font-sans text-3xl font-extrabold tracking-[-0.03em] text-[#EDE9E0] tabular-nums leading-none">
                          {sp.age}
                        </span>
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/75 via-transparent to-transparent"
                    />
                    {isSelected && (
                      <span className="absolute top-2.5 left-2.5 bg-[#FFD400] text-[#0A0A0A] font-mono text-[9px] font-bold uppercase tracking-[0.18em] px-2 py-0.5">
                        Viewing Dossier
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex items-end justify-between gap-3 flex-1 w-full">
                    <div className="min-w-0">
                      <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#FFD400] tabular-nums mb-1">
                        {sp.category} · {sp.age}
                      </span>
                      <span className="block font-sans text-lg font-extrabold uppercase tracking-[-0.02em] leading-tight text-[#EDE9E0] group-hover:text-[#FFD400] transition-colors">
                        {sp.label}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#EDE9E0]/65 shrink-0">
                      {isSelected ? 'Open ↓' : 'Read'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Inline Complete Artifact Field Dossier (Real Location · Discoverer · Story · What You Have To Know) */}
          {activeEntity && activeProv && (
            <div
              id="era-artifact-dossier"
              className="scroll-mt-[88px] mt-8 border border-[#FFD400]/65 bg-[#171717] p-6 sm:p-8 lg:p-10"
            >
              {/* Dossier Header */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-white/15 mb-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] mb-2">
                    <span className="bg-[#FFD400] text-[#0A0A0A] px-2 py-0.5">
                      Field Dossier
                    </span>
                    <span className="text-[#EDE9E0]/75">{activeEntity.category}</span>
                    <span className="text-[#EDE9E0]/45 tabular-nums">· {activeProv.catalogId}</span>
                  </div>
                  <h4 className="font-sans text-3xl sm:text-4xl font-extrabold uppercase tracking-[-0.035em] leading-[0.95] text-[#EDE9E0]">
                    {activeEntity.name}
                  </h4>
                  {activeEntity.hook && (
                    <p className="font-sans text-sm sm:text-base font-medium text-[#EDE9E0]/85 mt-2 max-w-[60ch]">
                      {activeEntity.hook}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    href={`/museum/${activeEntity.id}`}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 bg-[#FFD400] text-[#0A0A0A] font-mono text-[11px] font-bold uppercase tracking-[0.16em] hover:bg-[#EDE9E0] transition-colors"
                  >
                    <span>Open Full 3D Dossier</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/compare?item1=${activeEntity.id}`}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-white/20 bg-[#0A0A0A] text-[#EDE9E0] font-mono text-[11px] uppercase tracking-[0.14em] hover:border-[#FFD400] hover:text-[#FFD400] transition-colors"
                  >
                    <span>Compare 3D</span>
                    <ArrowUpRightIcon className="w-3.5 h-3.5 text-[#FFD400]" />
                  </Link>
                </div>
              </div>

              {/* 4-Cell Key Facts Grid: Where Found / Who Discovered / When / Real Location Today */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-white/15 bg-[#0A0A0A] divide-y sm:divide-y-0 sm:divide-x divide-white/15 mb-8">
                <div className="p-4">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FFD400] mb-1.5">
                    Where Found
                  </dt>
                  <dd className="font-sans text-sm font-semibold text-[#EDE9E0] leading-snug">
                    {activeSite}
                  </dd>
                </div>
                <div className="p-4">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FFD400] mb-1.5">
                    {isFossil(activeEntity) ? 'Excavated / Discovered By' : 'Discovered By'}
                  </dt>
                  <dd className="font-sans text-sm font-semibold text-[#EDE9E0] leading-snug">
                    {activeDiscoverer || 'Historical archive'}
                  </dd>
                </div>
                <div className="p-4">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FFD400] mb-1.5">
                    When Found
                  </dt>
                  <dd className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                    {activeEntity.discoveryDate || 'Historical record'}
                  </dd>
                </div>
                <div className="p-4">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FFD400] mb-1.5">
                    Real Location Today
                  </dt>
                  <dd className="font-sans text-sm font-semibold text-[#EDE9E0] leading-snug">
                    {activeProv.institutionName}
                    <span className="block font-mono text-[10px] text-[#EDE9E0]/65 mt-0.5">
                      {activeProv.cityCountry}
                    </span>
                  </dd>
                </div>
              </dl>

              {/* Story + What You Have To Know */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
                <div className="lg:col-span-6 space-y-5">
                  <div>
                    <h5 className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#EDE9E0]/65 mb-2.5">
                      The Story
                    </h5>
                    <p className="font-sans text-sm sm:text-base text-[#EDE9E0]/84 leading-relaxed">
                      {activeEntity.story || activeEntity.significance}
                    </p>
                  </div>

                  {activeEntity.whyItMatters && (
                    <div className="border-l-2 border-[#FFD400] bg-[#0A0A0A] p-4 sm:p-5">
                      <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFD400] mb-1.5">
                        Why It Matters
                      </span>
                      <p className="font-sans text-sm text-[#EDE9E0]/88 leading-relaxed">
                        {activeEntity.whyItMatters}
                      </p>
                    </div>
                  )}

                  {/* Quick Technical Metadata */}
                  <dl className="grid grid-cols-2 gap-4 pt-4 border-t border-white/15 font-mono text-xs">
                    {activeEntity.material && (
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/55 mb-0.5">Material</dt>
                        <dd className="text-[#EDE9E0] font-semibold">{activeEntity.material}</dd>
                      </div>
                    )}
                    {activeEntity.dimensions && (
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/55 mb-0.5">Dimensions</dt>
                        <dd className="text-[#EDE9E0] font-semibold tabular-nums">{activeEntity.dimensions}</dd>
                      </div>
                    )}
                    {activeEntity.condition && (
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/55 mb-0.5">Condition</dt>
                        <dd className="text-[#EDE9E0] font-semibold">{activeEntity.condition}</dd>
                      </div>
                    )}
                    {activeEntity.source && (
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/55 mb-0.5">Source</dt>
                        <dd className="text-[#EDE9E0] font-semibold">{activeEntity.source}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="lg:col-span-6 space-y-5">
                  {activeEntity.facts && activeEntity.facts.length > 0 && (
                    <div>
                      <h5 className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFD400] mb-3">
                        What You Have To Know
                      </h5>
                      <ol className="space-y-2.5">
                        {activeEntity.facts.map((fact, idx) => (
                          <li key={idx} className="flex items-start gap-3 bg-[#0A0A0A] border border-white/12 p-3.5">
                            <span className="font-mono text-[10px] font-bold bg-[#FFD400] text-[#0A0A0A] px-1.5 py-0.5 tabular-nums shrink-0">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="font-sans text-xs sm:text-sm text-[#EDE9E0]/88 leading-relaxed">
                              {fact}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* Official Museum & Map Links */}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <a
                      href={activeProv.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-[#FFD400] text-[#FFD400] hover:bg-[#FFD400] hover:text-[#0A0A0A] font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors"
                    >
                      <span>{activeProv.shortName} Archive</span>
                      <ArrowUpRightIcon className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${activeProv.institutionName} ${activeProv.cityCountry}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-white/20 bg-[#0A0A0A] text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors"
                    >
                      <span>Museum Map</span>
                      <ArrowUpRightIcon className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeSite)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-white/20 bg-[#0A0A0A] text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors"
                    >
                      <span>Find-Site Map</span>
                      <ArrowUpRightIcon className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
