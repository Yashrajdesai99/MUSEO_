'use client';

import React, { useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { animate } from 'animejs';
import { soundEngine } from '@/hooks/useGlobalSound';
import { useStageStore } from './stage/stageStore';
import { GEAR_KINEMATICS_META } from './stage/AntikytheraGearTrain';
import { MUSEO_SPRING_CLICK } from './useAnimeScope';
import { ArrowUpRightIcon, CubeIcon } from './LandingIcons';

function getPatinaState(years: number) {
  if (years < 150) {
    return {
      key: 'fresh',
      stage: 'Fresh cast bronze',
      swatch: '#B97834',
      compounds: 'Cu (88%), Sn (12%)',
      integrity: 99,
      note: 'A thin protective cuprite film forms over newly cast gear teeth.',
    };
  }
  if (years < 600) {
    return {
      key: 'marine',
      stage: 'Marine submersion patina',
      swatch: '#6E7A56',
      compounds: 'CuCl, CuCO₃ (malachite)',
      integrity: 74,
      note: 'Seawater chlorides react with copper to grow an olive-green crust.',
    };
  }
  if (years < 1400) {
    return {
      key: 'concretion',
      stage: 'Deep-sea concretion',
      swatch: '#466A5E',
      compounds: 'Cu₂(OH)₃Cl, CaCO₃',
      integrity: 48,
      note: 'Calcified sediment shells bind adjacent wheels into solid blocks.',
    };
  }
  return {
    key: 'mineralized',
    stage: 'Mineralized bronze',
    swatch: '#2E594F',
    compounds: 'Paratacamite, SnO₂',
    integrity: 26,
    note: 'Most free metal has mineralized into brittle teal-green corrosion layers.',
  };
}

export function BronzeInstrument() {
  const activeChapter = useStageStore((s) => s.activeChapter);
  const years = useStageStore((s) => s.corrosionYears);
  const setYears = useStageStore((s) => s.setCorrosionYears);
  const gearExploded = useStageStore((s) => s.gearExploded);
  const setGearExploded = useStageStore((s) => s.setGearExploded);
  const orbitTarget = useStageStore((s) => s.orbitTarget);
  const setOrbitTarget = useStageStore((s) => s.setOrbitTarget);
  const webglHealthy = useStageStore((s) => s.webglHealthy);

  const badgeRef = useRef<HTMLSpanElement>(null);
  const prevPhaseRef = useRef<string>('marine');

  const patina = getPatinaState(years);
  const activeBars = Math.round((patina.integrity / 100) * 20);
  const orbitActive = orbitTarget === 'antikythera';
  const showPoster = activeChapter !== 'antikythera' || !webglHealthy;

  // Subtle Anime.js v4 mechanical detent kick when crossing a chemical phase threshold
  useEffect(() => {
    if (prevPhaseRef.current === patina.key) return;
    prevPhaseRef.current = patina.key;
    if (!badgeRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animate(badgeRef.current, {
      scale: [0.94, 1],
      ease: MUSEO_SPRING_CLICK(),
    });
  }, [patina.key]);

  return (
    <section
      aria-label="The Machine of Time — bronze oxidation simulation and kinematic gear study"
      className="w-full overflow-x-clip bg-[#0A0A0A] text-[#EDE9E0] grid grid-cols-1 lg:grid-cols-12 lg:h-[calc(100svh-72px)] lg:min-h-[640px] lg:max-h-[820px] border-t border-white/12"
    >
      {/* Seamless Obsidian 3D Procedural Gear Train Aperture (sticky on mobile while scrubbing slider) */}
      <div
        data-stage-slot="antikythera"
        className="sticky top-16 z-10 lg:relative lg:top-auto lg:z-auto lg:col-span-6 h-[36vh] min-h-[250px] max-h-[320px] lg:h-full lg:min-h-0 lg:max-h-none bg-[#0A0A0A] overflow-hidden border-b lg:border-b-0 border-white/12"
      >
        {/* Static Macro Fallback (shown when WebGL unavailable or scrolled off this chapter) */}
        <div
          className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ${
            showPoster ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Image
            src="/images/editorial/dark-antikythera-macro.jpg"
            alt="Corroded Hellenistic bronze astronomical differential gear train illuminated on matte black obsidian"
            fill
            loading="lazy"
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-20 z-10 bg-gradient-to-l from-[#0A0A0A] to-transparent"
        />

        <div className="pointer-events-none absolute top-4 left-5 lg:top-5 lg:left-6 z-20 bg-[#0A0A0A]/82 px-2.5 py-1 border border-white/10 font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/78">
          Kinematic study · m={GEAR_KINEMATICS_META.module} · α={GEAR_KINEMATICS_META.pressureAngleDeg}°
        </div>

        {/* Educational Exploded Callout Annotations */}
        {gearExploded && (
          <div className="pointer-events-none absolute left-5 lg:left-6 bottom-14 z-20 flex flex-col gap-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/85 bg-[#0A0A0A]/80 px-2.5 py-2 border border-white/12">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#FFD400]" />
              <span>G1 · 48T Primary Drive</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 border border-[#FFD400]" />
              <span>G2 / G2p · 24T / 16T Compound</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#EDE9E0]/75" />
              <span>Ring / Planet · 64T / 16T Willis</span>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-4 left-5 lg:left-6 right-5 lg:right-6 z-20 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2.5 bg-[#0A0A0A]/90 border border-white/20 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em]">
            <span
              aria-hidden="true"
              className="w-3 h-3 border border-white/40"
              style={{ backgroundColor: patina.swatch }}
            />
            <span className="tabular-nums">{patina.swatch}</span>
          </div>
          {orbitActive && (
            <span className="bg-[#FFD400] text-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
              Drag to orbit · Esc to exit
            </span>
          )}
        </div>
      </div>

      {/* Precision Dark-Mode Instrument Console */}
      <div className="lg:col-span-6 bg-[#171717]/35 px-5 sm:px-8 lg:px-12 py-10 sm:py-12 lg:py-9 flex flex-col justify-between gap-5">
        <div>
          <h2 className="font-sans text-3xl sm:text-4xl xl:text-5xl font-extrabold uppercase tracking-[-0.04em] leading-[0.94] text-[#EDE9E0] mb-3">
            The Machine of Time
          </h2>
          <p className="text-sm text-[#EDE9E0]/72 leading-relaxed max-w-[48ch] mb-4">
            An interactive kinematic study inspired by the Antikythera main drive train — meshing external pair ({GEAR_KINEMATICS_META.externalPairRatio}) and stationary internal epicyclic ring ({GEAR_KINEMATICS_META.internalPlanetaryRatio}).
          </p>

          {/* Explicit Documented vs. Illustrative Historical Distinction */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 border border-white/15 bg-[#0A0A0A]/70 mb-5 text-[11px] font-mono">
            <div>
              <dt className="uppercase tracking-[0.18em] text-[#FFD400] mb-1">Documented evidence</dt>
              <dd className="text-[#EDE9E0]/78 leading-relaxed">
                82 surviving bronze fragments (c. 1st–2nd c. BCE, Athens) with triangular teeth and Greek inscriptions.
              </dd>
            </div>
            <div>
              <dt className="uppercase tracking-[0.18em] text-[#EDE9E0]/65 mb-1">Illustrative model</dt>
              <dd className="text-[#EDE9E0]/72 leading-relaxed">
                Simplified procedural gear ratios &amp; corrosion shader — not an exact fragment replica.
              </dd>
            </div>
          </dl>

          <div className="flex items-baseline justify-between mb-1">
            <label
              htmlFor="bronze-instrument-slider"
              className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#EDE9E0]/72"
            >
              Submersion elapsed
            </label>
            <span
              ref={badgeRef}
              className="inline-block font-mono text-lg font-bold text-[#FFD400] tabular-nums"
            >
              +{years.toLocaleString()} YRS
            </span>
          </div>

          <input
            id="bronze-instrument-slider"
            type="range"
            min={0}
            max={2000}
            step={25}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="w-full slider-on-dark mb-3"
          />

          {/* Assembly View & 3D Orbit Controls */}
          {webglHealthy && (
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div role="group" aria-label="Gear assembly mode" className="grid grid-cols-2 border border-white/20 divide-x divide-white/20">
                <button
                  type="button"
                  aria-pressed={!gearExploded}
                  onClick={(e) => {
                    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                      animate(e.currentTarget, { scale: [0.96, 1], ease: MUSEO_SPRING_CLICK() });
                    }
                    soundEngine.playToggle(false);
                    setGearExploded(false);
                  }}
                  className={`min-h-[44px] px-4 font-mono text-[11px] uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                    !gearExploded
                      ? 'bg-[#EDE9E0] text-[#0A0A0A] font-bold'
                      : 'text-[#EDE9E0]/75 hover:bg-white/10'
                  }`}
                >
                  Assembled
                </button>
                <button
                  type="button"
                  aria-pressed={gearExploded}
                  onClick={(e) => {
                    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                      animate(e.currentTarget, { scale: [0.96, 1], ease: MUSEO_SPRING_CLICK() });
                    }
                    soundEngine.playToggle(true);
                    setGearExploded(true);
                  }}
                  className={`min-h-[44px] px-4 font-mono text-[11px] uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                    gearExploded
                      ? 'bg-[#FFD400] text-[#0A0A0A] font-bold'
                      : 'text-[#EDE9E0]/75 hover:bg-white/10'
                  }`}
                >
                  Exploded
                </button>
              </div>

              <button
                type="button"
                aria-pressed={orbitActive}
                onClick={(e) => {
                  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    animate(e.currentTarget, { scale: [0.96, 1], ease: MUSEO_SPRING_CLICK() });
                  }
                  soundEngine.playToggle(!orbitActive);
                  setOrbitTarget(orbitActive ? 'none' : 'antikythera');
                }}
                className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 border font-mono text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                  orbitActive
                    ? 'bg-[#FFD400] border-[#FFD400] text-[#0A0A0A]'
                    : 'border-white/30 text-[#EDE9E0] hover:border-[#EDE9E0]'
                }`}
              >
                <CubeIcon className="w-4 h-4 shrink-0" />
                <span>{orbitActive ? 'Exit orbit' : 'Orbit 360°'}</span>
              </button>
            </div>
          )}

          {/* 20-Segment Calibrated Metal Readout */}
          <div className="mb-5">
            <div className="flex items-baseline justify-between font-mono text-[11px] uppercase tracking-[0.18em] mb-2">
              <span className="text-[#EDE9E0]/65">Metallic core integrity</span>
              <span className="text-[#EDE9E0] font-bold tabular-nums">{patina.integrity}%</span>
            </div>
            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' }}
              aria-hidden="true"
            >
              {Array.from({ length: 20 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-4 transition-colors duration-150 ${
                    i < activeBars
                      ? patina.integrity > 60
                        ? 'bg-[#FFD400]'
                        : patina.integrity > 35
                        ? 'bg-[#E0701A]'
                        : 'bg-[#B3261E]'
                      : 'bg-white/10'
                  }`}
                />
              ))}
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-white/15">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/50 mb-1.5">
                Surface state
              </dt>
              <dd className="font-sans text-base font-bold text-[#EDE9E0]">{patina.stage}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/50 mb-1.5">
                Dominant phase
              </dt>
              <dd className="font-mono text-sm font-bold text-[#FFD400]">{patina.compounds}</dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-5">
          <p className="text-xs sm:text-sm text-[#EDE9E0]/65 max-w-[36ch] leading-relaxed">
            {patina.note}
          </p>
          <Link
            href="/museum/antikythera-mechanism"
            className="inline-flex items-center justify-center gap-2.5 min-h-[50px] px-6 bg-[#FFD400] text-[#0A0A0A] font-mono text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#EDE9E0] transition-colors shrink-0"
          >
            <span>Inspect in 3D</span>
            <ArrowUpRightIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
