'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { animate } from 'animejs';
import { soundEngine } from '@/hooks/useGlobalSound';
import {
  PEDESTAL_SPECIMENS,
  useStageStore,
  type LightingPreset,
  type MaterialMode,
  type PedestalSpecimenId,
} from './stage/stageStore';
import { MUSEO_SPRING_CLICK } from './useAnimeScope';
import { ArrowUpRightIcon, CubeIcon } from './LandingIcons';

const SPECIMEN_ORDER: PedestalSpecimenId[] = ['rosetta-stone', 'trilobite-paradoxides'];
const MATERIAL_OPTIONS: { id: MaterialMode; label: string }[] = [
  { id: 'patina', label: 'Patina' },
  { id: 'clay', label: 'Clay' },
  { id: 'wireframe', label: 'Wireframe' },
];
const LIGHTING_OPTIONS: { id: LightingPreset; label: string }[] = [
  { id: 'rembrandt', label: 'Rembrandt' },
  { id: 'raking', label: 'Raking' },
  { id: 'overhead', label: 'Overhead' },
];

export function ExhibitionPedestal() {
  const activeChapter = useStageStore((s) => s.activeChapter);
  const pedestalSpecimenId = useStageStore((s) => s.pedestalSpecimenId);
  const materialMode = useStageStore((s) => s.materialMode);
  const lightingPreset = useStageStore((s) => s.lightingPreset);
  const orbitTarget = useStageStore((s) => s.orbitTarget);
  const pedestalZoom = useStageStore((s) => s.pedestalZoom);
  const pedestalModelReady = useStageStore((s) => s.pedestalModelReady);
  const webglHealthy = useStageStore((s) => s.webglHealthy);
  const webglRecovering = useStageStore((s) => s.webglRecovering);
  const failedModelIds = useStageStore((s) => s.failedModelIds);

  const setPedestalSpecimenId = useStageStore((s) => s.setPedestalSpecimenId);
  const setMaterialMode = useStageStore((s) => s.setMaterialMode);
  const setLightingPreset = useStageStore((s) => s.setLightingPreset);
  const setOrbitTarget = useStageStore((s) => s.setOrbitTarget);
  const adjustPedestalZoom = useStageStore((s) => s.adjustPedestalZoom);
  const triggerResetOrbit = useStageStore((s) => s.triggerResetOrbit);

  const active = PEDESTAL_SPECIMENS[pedestalSpecimenId];
  const orbitActive = orbitTarget === 'pedestal';
  const zoomPercent = Math.round((1 / pedestalZoom) * 100);
  const showPoster =
    activeChapter !== 'pedestal' ||
    !webglHealthy ||
    !pedestalModelReady ||
    Boolean(failedModelIds[active.id]);

  const pulse = (e: React.PointerEvent<HTMLElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animate(e.currentTarget, { scale: [0.96, 1], ease: MUSEO_SPRING_CLICK() });
  };

  return (
    <section
      id="exhibition"
      aria-label="The Object Theatre — interactive 3D artifact exhibition"
      className="scroll-mt-[72px] w-full overflow-x-clip bg-[#0A0A0A] text-[#EDE9E0] grid grid-cols-1 lg:grid-cols-12 lg:h-[calc(100svh-72px)] lg:min-h-[640px] lg:max-h-[820px] border-t border-white/15"
    >
      {/* Interactive 3D Darkroom Aperture */}
      <div
        data-stage-slot="pedestal"
        className="lg:col-span-7 relative min-h-[380px] sm:min-h-[440px] lg:min-h-0 lg:h-full bg-[#0A0A0A] overflow-hidden border-b lg:border-b-0 lg:border-r border-white/15"
      >
        {/* Static Poster / Error Fallback */}
        <div
          className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ${
            showPoster ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Image
            key={active.poster}
            src={active.poster}
            alt={active.posterAlt}
            fill
            loading="lazy"
            sizes="(max-width: 1024px) 100vw, 58vw"
            className="object-cover"
          />
        </div>

        {/* Atmospheric Darkroom Light Shaft matching active preset (0 extra draw calls) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] transition-all duration-500"
          style={{
            background:
              lightingPreset === 'raking'
                ? 'radial-gradient(ellipse 42% 62% at 80% 52%, rgba(255, 224, 150, 0.16) 0%, rgba(10, 10, 10, 0.08) 52%, rgba(10, 10, 10, 0.94) 100%)'
                : lightingPreset === 'overhead'
                ? 'radial-gradient(ellipse 48% 58% at 50% 24%, rgba(255, 248, 234, 0.16) 0%, rgba(10, 10, 10, 0.08) 52%, rgba(10, 10, 10, 0.94) 100%)'
                : 'radial-gradient(ellipse 44% 58% at 62% 38%, rgba(255, 235, 190, 0.15) 0%, rgba(10, 10, 10, 0.08) 48%, rgba(10, 10, 10, 0.94) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 z-[1]"
          style={{
            background:
              'radial-gradient(ellipse 36% 42% at 50% 85%, rgba(255, 212, 0, 0.05) 0%, rgba(10, 10, 10, 0) 100%)',
          }}
        />

        {/* Corner Registration Crosshairs */}
        <span aria-hidden="true" className="pointer-events-none absolute top-5 left-5 z-20 font-mono text-xs text-white/35">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute top-5 right-5 z-20 font-mono text-xs text-white/35">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-5 left-5 z-20 font-mono text-xs text-white/35">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-5 right-5 z-20 font-mono text-xs text-white/35">+</span>

        {/* Specimen Accession Stamp */}
        <div className="pointer-events-none absolute top-6 left-11 z-20 font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/65">
          {active.accession} · {active.age}
        </div>

        {webglRecovering && (
          <div
            role="status"
            className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 z-20 bg-[#0A0A0A]/92 text-[#FFD400] border border-[#FFD400]/60 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] whitespace-nowrap"
          >
            Restoring 3D — showing archival plate
          </div>
        )}
        {webglHealthy && !pedestalModelReady && !failedModelIds[active.id] && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-[1px] z-20 bg-white/10"
          >
            <div className="h-full w-1/3 bg-[#FFD400] animate-pulse" />
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 z-[15] bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/80 to-transparent"
        />
        <div className="pointer-events-none absolute bottom-4 left-6 right-6 z-20 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.18em]">
          <span className="text-[#EDE9E0]/75">
            {orbitActive ? 'Drag to rotate · Use − / + to zoom · Esc to exit' : 'Select Orbit 360° to inspect surface relief'}
          </span>
          {orbitActive && (
            <span className="bg-[#FFD400] text-[#0A0A0A] px-2.5 py-0.5 font-bold tabular-nums">
              Orbit Active · {zoomPercent}%
            </span>
          )}
        </div>
      </div>

      {/* Swiss Configurator Console */}
      <div className="lg:col-span-5 bg-[#171717]/40 px-5 sm:px-8 lg:px-10 py-10 sm:py-12 lg:py-9 flex flex-col justify-between gap-6">
        <div>
          <h2 className="font-sans text-3xl sm:text-4xl xl:text-5xl font-extrabold uppercase tracking-[-0.04em] leading-[0.94] text-[#EDE9E0] mb-3">
            The Object Theatre
          </h2>
          <p className="text-sm text-[#EDE9E0]/72 leading-relaxed max-w-[42ch] mb-6">
            Switch between museum scans, isolate clay form or wireframe geometry, and change spotlight angle to read carved relief and fossil spines.
          </p>

          {/* Specimen Selector */}
          <div className="mb-5">
            <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#EDE9E0]/50 mb-3">
              Specimen
            </span>
            <div role="tablist" aria-label="Pedestal specimen" className="grid grid-cols-2 border border-white/20 divide-x divide-white/20">
              {SPECIMEN_ORDER.map((id) => {
                const item = PEDESTAL_SPECIMENS[id];
                const isSelected = id === pedestalSpecimenId;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onPointerDown={pulse}
                    onClick={() => {
                      soundEngine.playSelect(0.5);
                      setPedestalSpecimenId(id);
                    }}
                    className={`min-h-[48px] px-3 font-mono text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FFD400] text-[#0A0A0A] font-bold'
                        : 'bg-transparent text-[#EDE9E0]/80 hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Material Surface Mode */}
          <div className="mb-5">
            <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#EDE9E0]/50 mb-3">
              Surface Mode
            </span>
            <div role="group" aria-label="Material surface mode" className="grid grid-cols-3 border border-white/20 divide-x divide-white/20">
              {MATERIAL_OPTIONS.map((opt) => {
                const isSelected = opt.id === materialMode;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onPointerDown={pulse}
                    onClick={() => {
                      soundEngine.playSnap(0.45);
                      setMaterialMode(opt.id);
                    }}
                    className={`min-h-[44px] px-2 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EDE9E0] text-[#0A0A0A] font-bold'
                        : 'bg-transparent text-[#EDE9E0]/72 hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lighting Rig Presets */}
          <div className="mb-5">
            <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#EDE9E0]/50 mb-3">
              Lighting Angle
            </span>
            <div role="group" aria-label="Lighting angle preset" className="grid grid-cols-3 border border-white/20 divide-x divide-white/20">
              {LIGHTING_OPTIONS.map((opt) => {
                const isSelected = opt.id === lightingPreset;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onPointerDown={pulse}
                    onClick={() => {
                      soundEngine.playSnap(0.45);
                      setLightingPreset(opt.id);
                    }}
                    className={`min-h-[44px] px-2 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EDE9E0] text-[#0A0A0A] font-bold'
                        : 'bg-transparent text-[#EDE9E0]/72 hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Specimen Plaque Metadata */}
          <dl className="grid grid-cols-2 gap-3 py-4 border-y border-white/15 font-mono text-[11px]">
            <div>
              <dt className="text-[#EDE9E0]/45 uppercase tracking-[0.16em] mb-1">Material</dt>
              <dd className="text-[#EDE9E0]">{active.material}</dd>
            </div>
            <div>
              <dt className="text-[#EDE9E0]/45 uppercase tracking-[0.16em] mb-1">Dimensions</dt>
              <dd className="text-[#EDE9E0] tabular-nums">{active.dimensions}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[#EDE9E0]/45 uppercase tracking-[0.16em] mb-1">Repository</dt>
              <dd className="text-[#EDE9E0]">{active.institution}</dd>
            </div>
          </dl>
        </div>

        {/* Inspection Actions (balanced 2-row grid on mobile, crisp inline dock on desktop) */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          {webglHealthy && (
            <>
              <button
                type="button"
                onPointerDown={pulse}
                onClick={() => {
                  soundEngine.playToggle(!orbitActive);
                  setOrbitTarget(orbitActive ? 'none' : 'pedestal');
                }}
                aria-pressed={orbitActive}
                className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-4 border font-mono text-xs font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                  orbitActive
                    ? 'bg-[#FFD400] border-[#FFD400] text-[#0A0A0A]'
                    : 'border-white/35 text-[#EDE9E0] hover:border-[#EDE9E0]'
                }`}
              >
                <CubeIcon className="w-4 h-4 shrink-0" />
                <span>{orbitActive ? 'Exit orbit' : 'Orbit 360°'}</span>
              </button>

              {/* Accessible Zoom Controls (keeps native wheel scroll free) */}
              <div role="group" aria-label="Specimen zoom controls" className="grid grid-cols-3 sm:inline-flex border border-white/25 divide-x divide-white/25">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onPointerDown={pulse}
                  onClick={() => {
                    soundEngine.playSnap(0.35);
                    adjustPedestalZoom(0.14);
                  }}
                  className="min-w-[44px] h-[46px] flex items-center justify-center font-mono text-sm text-[#EDE9E0] hover:bg-white/10 cursor-pointer transition-colors"
                >
                  −
                </button>
                <span className="min-w-[48px] h-[46px] flex items-center justify-center font-mono text-[11px] tabular-nums text-[#EDE9E0]/80">
                  {zoomPercent}%
                </span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onPointerDown={pulse}
                  onClick={() => {
                    soundEngine.playSnap(0.35);
                    adjustPedestalZoom(-0.14);
                  }}
                  className="min-w-[44px] h-[46px] flex items-center justify-center font-mono text-sm text-[#EDE9E0] hover:bg-white/10 cursor-pointer transition-colors"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onPointerDown={pulse}
                onClick={() => {
                  soundEngine.playSnap(0.4);
                  triggerResetOrbit();
                }}
                className="inline-flex items-center justify-center min-h-[46px] px-3.5 border border-white/25 font-mono text-[11px] uppercase tracking-[0.14em] text-[#EDE9E0]/85 hover:border-[#FFD400] hover:text-[#FFD400] cursor-pointer transition-colors"
              >
                Reset
              </button>
            </>
          )}

          <Link
            href={`/museum/${active.slug}`}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 bg-[#FFD400] text-[#0A0A0A] font-mono text-xs font-bold uppercase tracking-[0.16em] hover:bg-[#EDE9E0] transition-colors sm:ml-auto"
          >
            <span>Full record</span>
            <ArrowUpRightIcon className="w-4 h-4 shrink-0" />
          </Link>
        </div>
      </div>
    </section>
  );
}
