'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Canvas } from '@react-three/fiber';
import { entities } from '@/data/entities';
import { Specimen3DViewer, LightingPreset } from '@/components/canvas/Specimen3DViewer';
import { useAppStore } from '@/stores/useAppStore';
import { useGlobalSound } from '@/hooks/useGlobalSound';
import { ArrowUpRightIcon } from '@/components/landing/LandingIcons';

interface ChronoComparatorProps {
  initialItem1Id?: string;
  initialItem2Id?: string;
}

const COMPARE_PRESETS = [
  { id: 'apex-script', label: 'T. rex vs Rosetta', a: 'trex-sue', b: 'rosetta-stone' },
  { id: 'life-machine', label: 'Stromatolite vs Antikythera', a: 'stromatolite-pilbara', b: 'antikythera-mechanism' },
  { id: 'wings-seas', label: 'Archaeopteryx vs Trilobite', a: 'archaeopteryx-london', b: 'trilobite-paradoxides' },
  { id: 'ice-giants', label: 'Smilodon vs Mammoth', a: 'smilodon-la-brea', b: 'mammoth-lyuba' },
] as const;

const MIN_LOG_Y = Math.log10(1_000);
const MAX_LOG_Y = Math.log10(4_540_000_000);

function ageToLogPercent(years: number): number {
  const clamped = Math.max(1_000, Math.min(4_540_000_000, years));
  // Left = 4.54 Ga (0%), Right = Present (100%)
  const frac = (Math.log10(clamped) - MIN_LOG_Y) / (MAX_LOG_Y - MIN_LOG_Y);
  return Math.round((1 - frac) * 1000) / 10;
}

function formatYears(years: number): string {
  if (years >= 1_000_000_000) return `${(years / 1_000_000_000).toFixed(2)} Ga ago`;
  if (years >= 1_000_000) return `${(years / 1_000_000).toFixed(1)} Ma ago`;
  if (years >= 1_000) return `${(years / 1_000).toFixed(0)} ka ago`;
  return `${years.toLocaleString()} yrs ago`;
}

export function ChronoComparator({
  initialItem1Id = 'trex-sue',
  initialItem2Id = 'rosetta-stone',
}: ChronoComparatorProps) {
  const [item1Id, setItem1Id] = useState<string>(initialItem1Id);
  const [item2Id, setItem2Id] = useState<string>(initialItem2Id);
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('dramatic');
  const [syncRotate, setSyncRotate] = useState<boolean>(true);
  const [explodedView, setExplodedView] = useState<boolean>(false);
  const [showAnnotations, setShowAnnotations] = useState<boolean>(false);

  const { playClick } = useGlobalSound();
  const performanceMode = useAppStore((s) => s.performanceMode);
  const isHighQ = performanceMode === 'high';

  const entity1 = useMemo(() => entities.find((e) => e.id === item1Id) || entities[0], [item1Id]);
  const entity2 = useMemo(() => entities.find((e) => e.id === item2Id) || entities[1], [item2Id]);

  const older = entity1.yearsAgo >= entity2.yearsAgo ? entity1 : entity2;
  const newer = entity1.yearsAgo < entity2.yearsAgo ? entity1 : entity2;
  const timeDelta = older.yearsAgo - newer.yearsAgo;

  const pos1 = ageToLogPercent(entity1.yearsAgo);
  const pos2 = ageToLogPercent(entity2.yearsAgo);
  const spanLeft = Math.min(pos1, pos2);
  const spanWidth = Math.max(0.5, Math.abs(pos2 - pos1));

  const ageRatio = newer.yearsAgo > 0 ? Math.round(older.yearsAgo / newer.yearsAgo) : 0;

  const handleSwap = () => {
    playClick();
    setItem1Id(item2Id);
    setItem2Id(item1Id);
  };

  return (
    <div className="w-full space-y-6">
      {/* 1-Click Curated Pairings */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/45 mr-2">
          Curated Pairings
        </span>
        {COMPARE_PRESETS.map((preset) => {
          const active =
            (item1Id === preset.a && item2Id === preset.b) ||
            (item1Id === preset.b && item2Id === preset.a);
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                playClick();
                setItem1Id(preset.a);
                setItem2Id(preset.b);
              }}
              className={`min-h-[36px] px-3.5 border font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                active
                  ? 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
                  : 'border-white/15 bg-[#111113] text-[#EDE9E0]/75 hover:border-[#FFD400] hover:text-[#FFD400]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Selector Rail */}
      <div className="bg-[#171717]/40 border border-white/15 p-5 sm:p-6 flex flex-col md:flex-row md:items-end gap-4">
        <div className="flex-1 min-w-0">
          <label htmlFor="compare-alpha" className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFD400] mb-2">
            Specimen 01
          </label>
          <select
            id="compare-alpha"
            value={item1Id}
            onChange={(e) => setItem1Id(e.target.value)}
            className="w-full bg-[#0A0A0A] border border-white/20 text-[#EDE9E0] px-3.5 py-3 text-xs font-mono uppercase tracking-[0.08em] focus:border-[#FFD400] focus:outline-none cursor-pointer"
          >
            {entities.map((e) => (
              <option key={e.id} value={e.id} disabled={e.id === item2Id}>
                {e.name} ({e.periodLabel})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleSwap}
          className="min-h-[44px] px-5 bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0] font-mono text-xs font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer shrink-0"
          title="Swap specimens"
        >
          Swap ⇄
        </button>

        <div className="flex-1 min-w-0">
          <label htmlFor="compare-beta" className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#EDE9E0]/65 mb-2">
            Specimen 02
          </label>
          <select
            id="compare-beta"
            value={item2Id}
            onChange={(e) => setItem2Id(e.target.value)}
            className="w-full bg-[#0A0A0A] border border-white/20 text-[#EDE9E0] px-3.5 py-3 text-xs font-mono uppercase tracking-[0.08em] focus:border-[#FFD400] focus:outline-none cursor-pointer"
          >
            {entities.map((e) => (
              <option key={e.id} value={e.id} disabled={e.id === item1Id}>
                {e.name} ({e.periodLabel})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Temporal Delta Strip, Log Timeline & Controls */}
      <div className="bg-[#0A0A0A] border border-white/15 p-5 sm:p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#EDE9E0]/50 mb-1">
                Temporal Separation Delta
              </span>
              <span className="font-sans text-2xl sm:text-3xl font-extrabold uppercase tracking-[-0.03em] text-[#FFD400] tabular-nums">
                {formatYears(timeDelta).replace(' ago', '')}
              </span>
            </div>
            {ageRatio >= 2 && (
              <div className="border-l border-white/15 pl-5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/45 mb-1">
                  Age Multiplier
                </span>
                <span className="font-mono text-lg font-bold text-[#EDE9E0] tabular-nums">
                  {ageRatio.toLocaleString()}× older
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center border border-white/20 divide-x divide-white/20 font-mono text-[10px]">
              {(['dramatic', 'museum', 'uv', 'xray'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    playClick();
                    setLightingPreset(preset);
                  }}
                  aria-pressed={lightingPreset === preset}
                  className={`min-h-[38px] px-3 uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                    lightingPreset === preset
                      ? 'bg-[#FFD400] text-[#0A0A0A] font-bold'
                      : 'text-[#EDE9E0]/70 hover:bg-white/10'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                playClick();
                setSyncRotate((v) => !v);
              }}
              aria-pressed={syncRotate}
              className={`min-h-[38px] px-3.5 border font-mono text-[10px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                syncRotate
                  ? 'border-[#EDE9E0] bg-[#EDE9E0] text-[#0A0A0A]'
                  : 'border-white/20 text-[#EDE9E0]/70 hover:border-[#EDE9E0]'
              }`}
            >
              {syncRotate ? 'Sync Spin' : 'Independent'}
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                setExplodedView((v) => !v);
              }}
              aria-pressed={explodedView}
              className={`min-h-[38px] px-3.5 border font-mono text-[10px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                explodedView
                  ? 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
                  : 'border-white/20 text-[#EDE9E0]/70 hover:border-[#FFD400]'
              }`}
            >
              Exploded
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                setShowAnnotations((v) => !v);
              }}
              aria-pressed={showAnnotations}
              className={`min-h-[38px] px-3.5 border font-mono text-[10px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                showAnnotations
                  ? 'border-[#EDE9E0] bg-[#EDE9E0] text-[#0A0A0A]'
                  : 'border-white/20 text-[#EDE9E0]/70 hover:border-[#EDE9E0]'
              }`}
            >
              Labels
            </button>
          </div>
        </div>

        {/* Visual Logarithmic Deep-Time Scale */}
        <div className="pt-5 border-t border-white/10">
          <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-[#EDE9E0]/45 mb-2.5">
            <span>4.54 Ga · Origin</span>
            <span>Logarithmic Deep-Time Axis</span>
            <span>1 ka · Present</span>
          </div>
          <div className="relative h-8 flex items-center">
            <div className="w-full h-[2px] bg-white/15 relative">
              {/* Highlighted temporal separation span */}
              <div
                aria-hidden="true"
                style={{ left: `${spanLeft}%`, width: `${spanWidth}%` }}
                className="absolute -top-[1px] h-[4px] bg-[#FFD400]/55"
              />
              {/* Specimen 01 Marker */}
              <div
                style={{ left: `${pos1}%` }}
                title={`01 · ${entity1.name} (${formatYears(entity1.yearsAgo)})`}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              >
                <span className="w-3 h-3 bg-[#FFD400] border border-[#0A0A0A] block" />
              </div>
              {/* Specimen 02 Marker */}
              <div
                style={{ left: `${pos2}%` }}
                title={`02 · ${entity2.name} (${formatYears(entity2.yearsAgo)})`}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              >
                <span className="w-3 h-3 bg-[#EDE9E0] border border-[#0A0A0A] block" />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums mt-1">
            <span className="text-[#FFD400] flex items-center gap-2">
              <span className="w-2 h-2 bg-[#FFD400] inline-block" />
              <span>01 · {entity1.name} ({formatYears(entity1.yearsAgo)})</span>
            </span>
            <span className="text-[#EDE9E0]/75 flex items-center gap-2">
              <span className="w-2 h-2 bg-[#EDE9E0] inline-block" />
              <span>02 · {entity2.name} ({formatYears(entity2.yearsAgo)})</span>
            </span>
          </div>
        </div>
      </div>

      {/* Dual 3D WebGL Chambers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 border border-white/15 divide-y lg:divide-y-0 lg:divide-x divide-white/15">
        {[
          { entity: entity1, tag: '01', accent: true },
          { entity: entity2, tag: '02', accent: false },
        ].map(({ entity, tag, accent }) => (
          <div
            key={`${tag}-${entity.id}`}
            className="group bg-[#0B0B0D] flex flex-col justify-between h-[470px] relative p-4 overflow-hidden"
          >
            {/* Subtle optical L-bracket registration ticks */}
            <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 w-3 h-3 border-t border-l border-white/25 z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 w-3 h-3 border-t border-r border-white/25 z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 w-3 h-3 border-b border-l border-white/25 z-20" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 w-3 h-3 border-b border-r border-white/25 z-20" />

            <div className="relative z-20 flex items-center justify-between gap-3 w-full pointer-events-none px-1">
              <div className="flex items-center gap-2 min-w-0 font-mono text-[10px] uppercase tracking-[0.16em]">
                <span
                  className={`px-2 py-1 font-bold shrink-0 ${
                    accent ? 'bg-[#FFD400] text-[#0A0A0A]' : 'bg-[#EDE9E0] text-[#0A0A0A]'
                  }`}
                >
                  {tag}
                </span>
                <span className="text-[#EDE9E0] font-bold truncate">{entity.name}</span>
              </div>
              <Link
                href={`/museum/${entity.id}`}
                onClick={() => playClick()}
                className="pointer-events-auto inline-flex items-center gap-1 min-h-[34px] px-3 border border-white/25 bg-[#0A0A0A]/90 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[10px] uppercase tracking-[0.14em] shrink-0 transition-colors"
              >
                <span>Dossier</span>
                <ArrowUpRightIcon className="w-3 h-3" />
              </Link>
            </div>

            <div className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing">
              <Canvas
                camera={{ position: [0, 0, 6], fov: 42 }}
                dpr={isHighQ ? [1, 1.5] : [1, 1]}
                gl={{ antialias: true }}
              >
                <Specimen3DViewer
                  entity={entity}
                  lightingPreset={lightingPreset}
                  autoRotate={syncRotate}
                  explodedView={explodedView}
                  showAnnotations={showAnnotations}
                  enablePostprocessing={false}
                />
              </Canvas>
            </div>

            <div className="relative z-20 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/60 pointer-events-none pt-3 px-1 border-t border-white/10">
              <span>{entity.periodLabel}</span>
              <span className="hidden sm:inline text-[#EDE9E0]/35 group-hover:text-[#EDE9E0]/65 transition-colors">
                Drag to orbit · Scroll to zoom
              </span>
              <span className={`tabular-nums ${accent ? 'text-[#FFD400]' : 'text-[#EDE9E0]'}`}>
                {formatYears(entity.yearsAgo)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Side-by-Side Comparison Ledger */}
      <div className="bg-[#EDE9E0] text-[#0A0A0A] p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[#0A0A0A]/20 mb-6">
          <h2 className="font-sans text-2xl sm:text-3xl font-extrabold uppercase tracking-[-0.035em] text-[#0A0A0A]">
            Comparison Ledger
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#0A0A0A]/55 tabular-nums">
            Older · {older.name}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#0A0A0A]/30">
                <th className="py-3 pr-4 uppercase tracking-[0.16em] text-[#0A0A0A]/50 text-[10px] w-1/5">Metric</th>
                <th className="py-3 px-4 uppercase tracking-[0.12em] text-[#0A0A0A] font-bold w-2/5">{entity1.name}</th>
                <th className="py-3 pl-4 uppercase tracking-[0.12em] text-[#0A0A0A] font-bold w-2/5">{entity2.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0A0A0A]/15">
              <tr>
                <td className="py-3.5 pr-4 uppercase text-[10px] tracking-[0.14em] text-[#0A0A0A]/55">Age</td>
                <td className="py-3.5 px-4 font-bold tabular-nums">{formatYears(entity1.yearsAgo)}</td>
                <td className="py-3.5 pl-4 font-bold tabular-nums">{formatYears(entity2.yearsAgo)}</td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 uppercase text-[10px] tracking-[0.14em] text-[#0A0A0A]/55">Period</td>
                <td className="py-3.5 px-4 font-bold">{entity1.periodLabel}</td>
                <td className="py-3.5 pl-4 font-bold">{entity2.periodLabel}</td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 uppercase text-[10px] tracking-[0.14em] text-[#0A0A0A]/55">Category</td>
                <td className="py-3.5 px-4">{entity1.category}</td>
                <td className="py-3.5 pl-4">{entity2.category}</td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 uppercase text-[10px] tracking-[0.14em] text-[#0A0A0A]/55">Material</td>
                <td className="py-3.5 px-4">{entity1.material || 'Permineralized natural matrix'}</td>
                <td className="py-3.5 pl-4">{entity2.material || 'Permineralized natural matrix'}</td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 uppercase text-[10px] tracking-[0.14em] text-[#0A0A0A]/55">Repository</td>
                <td className="py-3.5 px-4">{entity1.currentLocation}</td>
                <td className="py-3.5 pl-4">{entity2.currentLocation}</td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 uppercase text-[10px] tracking-[0.14em] text-[#0A0A0A]/55">Dimensions</td>
                <td className="py-3.5 px-4 tabular-nums">{entity1.dimensions || 'Archival standard'}</td>
                <td className="py-3.5 pl-4 tabular-nums">{entity2.dimensions || 'Archival standard'}</td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 uppercase text-[10px] tracking-[0.14em] text-[#0A0A0A]/55">Condition</td>
                <td className="py-3.5 px-4">{entity1.condition || 'Preserved'}</td>
                <td className="py-3.5 pl-4">{entity2.condition || 'Preserved'}</td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 uppercase text-[10px] tracking-[0.14em] text-[#0A0A0A]/55 align-top">Significance</td>
                <td className="py-3.5 px-4 font-sans text-xs text-[#0A0A0A]/78 leading-relaxed">{entity1.significance}</td>
                <td className="py-3.5 pl-4 font-sans text-xs text-[#0A0A0A]/78 leading-relaxed">{entity2.significance}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
