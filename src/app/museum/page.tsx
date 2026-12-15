'use client';

import { useMemo, useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useMuseumStore } from '@/stores/useMuseumStore';
import { useCollectorStore } from '@/stores/useCollectorStore';
import { useAppStore } from '@/stores/useAppStore';
import { entities } from '@/data/entities';
import { EntityCard } from '@/components/EntityCard';
import { matchesCategoryTab, GalleryTab, isFossil } from '@/types/museum';
import { useGlobalSound } from '@/hooks/useGlobalSound';
import { getSpecimenPlate, formatShortAge } from '@/lib/specimenPlates';
import { ArrowUpRightIcon, SearchIcon, CubeIcon } from '@/components/landing/LandingIcons';

const TABS: GalleryTab[] = [
  'All Items',
  'Fossils & Paleontology',
  'Ancient Artifacts',
  'Relics & Antiquities',
];
const MAX_YEARS = 4_500_000_000;

const ERA_PRESETS = [
  { id: 'all', label: 'All Eras', minYears: 0, maxYears: MAX_YEARS },
  { id: 'precambrian', label: 'Precambrian', minYears: 541_000_000, maxYears: MAX_YEARS },
  { id: 'mesozoic', label: 'Mesozoic', minYears: 66_000_000, maxYears: 252_000_000 },
  { id: 'pleistocene', label: 'Ice Age', minYears: 11_700, maxYears: 2_580_000 },
  { id: 'antiquity', label: 'Antiquity', minYears: 0, maxYears: 11_700 },
] as const;

type EraPresetId = (typeof ERA_PRESETS)[number]['id'];

const FEATURED_IDS = ['trex-sue', 'antikythera-mechanism'] as const;

function sliderToYears(position: number): number {
  const minLog = Math.log10(2_000);
  const maxLog = Math.log10(MAX_YEARS);
  return Math.round(Math.pow(10, minLog + position * (maxLog - minLog)));
}

function yearsToSlider(years: number): number {
  const minLog = Math.log10(2_000);
  const maxLog = Math.log10(MAX_YEARS);
  return (Math.log10(Math.max(years, 2_000)) - minLog) / (maxLog - minLog);
}

function formatYearsAgo(years: number): string {
  if (years >= MAX_YEARS) return 'All eras · 4.54 Ga';
  if (years >= 1_000_000_000) return `< ${(years / 1_000_000_000).toFixed(2)} Ga`;
  if (years >= 1_000_000) return `< ${(years / 1_000_000).toFixed(0)} Ma`;
  if (years >= 1_000) return `< ${(years / 1_000).toFixed(0)} ka`;
  return `< ${years.toLocaleString()} yrs`;
}

const TRACK_MARKS = [
  { years: 2_000, label: '2k' },
  { years: 10_000, label: '10k' },
  { years: 100_000, label: '100k' },
  { years: 10_000_000, label: '10 Ma' },
  { years: 100_000_000, label: '100 Ma' },
  { years: 1_000_000_000, label: '1 Ga' },
  { years: MAX_YEARS, label: '4.5 Ga' },
];

export default function MuseumPage() {
  const {
    searchQuery,
    activeTab,
    sortBy,
    setSearchQuery,
    setActiveTab,
    setSortBy,
    resetFilters,
  } = useMuseumStore();

  const { openEntityModal } = useAppStore();
  const { playClick, playSelect } = useGlobalSound();
  const { stamps, init: initCollector } = useCollectorStore();
  const [mounted, setMounted] = useState(false);
  const [onlyStamped, setOnlyStamped] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'ledger'>('grid');
  const [eraPreset, setEraPreset] = useState<EraPresetId>('all');
  const [sliderPos, setSliderPos] = useState<number>(1);
  const maxYearsAgo = sliderToYears(sliderPos);

  useEffect(() => {
    setMounted(true);
    initCollector();
  }, [initCollector]);

  const stampCount = mounted ? stamps.length : 0;
  const fossilCount = useMemo(() => entities.filter((e) => isFossil(e)).length, []);
  const artifactCount = entities.length - fossilCount;

  const featuredEntities = useMemo(
    () => FEATURED_IDS.map((id) => entities.find((e) => e.id === id)).filter((e): e is (typeof entities)[number] => Boolean(e)),
    []
  );

  const activeEraWindow = useMemo(
    () => ERA_PRESETS.find((p) => p.id === eraPreset) ?? ERA_PRESETS[0],
    [eraPreset]
  );

  const filtered = useMemo(() => {
    return entities
      .filter((e) => matchesCategoryTab(e, activeTab))
      .filter((e) => (onlyStamped ? stamps.includes(e.id) : true))
      .filter((e) => e.yearsAgo <= maxYearsAgo)
      .filter((e) =>
        eraPreset === 'all'
          ? true
          : e.yearsAgo >= activeEraWindow.minYears && e.yearsAgo <= activeEraWindow.maxYears
      )
      .filter((e) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        const speciesMatch = isFossil(e) ? e.species.toLowerCase().includes(q) : false;
        return (
          e.name.toLowerCase().includes(q) ||
          e.significance.toLowerCase().includes(q) ||
          e.currentLocation.toLowerCase().includes(q) ||
          e.periodLabel.toLowerCase().includes(q) ||
          speciesMatch
        );
      })
      .sort((a, b) => {
        if (sortBy === 'oldest') return b.yearsAgo - a.yearsAgo;
        if (sortBy === 'newest') return a.yearsAgo - b.yearsAgo;
        return a.name.localeCompare(b.name);
      });
  }, [activeTab, onlyStamped, stamps, searchQuery, sortBy, maxYearsAgo, eraPreset, activeEraWindow]);

  const handleResetAll = useCallback(() => {
    playClick();
    resetFilters();
    setSliderPos(1);
    setEraPreset('all');
    setOnlyStamped(false);
  }, [resetFilters, playClick]);

  const hasActiveFilter =
    Boolean(searchQuery) ||
    sliderPos < 0.999 ||
    eraPreset !== 'all' ||
    activeTab !== 'All Items' ||
    onlyStamped;

  return (
    <main className="w-full min-h-screen bg-[#0A0A0A] text-[#EDE9E0] pt-28 sm:pt-32 px-5 sm:px-8 lg:px-12 pb-24">
      <div className="w-full">
        {/* Monumental Archive Header */}
        <header className="pb-10 border-b border-white/15 mb-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#FFD400] mb-4">
                <span className="w-1.5 h-1.5 bg-[#FFD400]" />
                <span className="tabular-nums">
                  Permanent Archive · {entities.length} Cataloged Records · {fossilCount} Fossils · {artifactCount} Artifacts
                </span>
              </div>
              <h1 className="font-sans text-[clamp(2.8rem,7vw,6.2rem)] font-extrabold uppercase tracking-[-0.05em] leading-[0.88] text-[#EDE9E0]">
                Collection
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/hall"
                onClick={() => playClick()}
                className="inline-flex items-center gap-2 min-h-[46px] px-5 border border-white/25 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[11px] font-bold uppercase tracking-[0.16em] transition-colors"
              >
                <span>Grand Hall</span>
                <ArrowUpRightIcon className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/compare"
                onClick={() => playClick()}
                className="inline-flex items-center gap-2 min-h-[46px] px-5 border border-white/25 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[11px] font-bold uppercase tracking-[0.16em] transition-colors"
              >
                <span>Compare 3D</span>
                <ArrowUpRightIcon className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/profile"
                onClick={() => playClick()}
                className="inline-flex items-center gap-2 min-h-[46px] px-5 bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0] font-mono text-[11px] font-bold uppercase tracking-[0.16em] transition-colors tabular-nums"
              >
                <span>Passport [{stampCount}/{entities.length}]</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Featured Exhibition Plates Strip (shown when unfiltered for immediate focal impact) */}
        {!hasActiveFilter && featuredEntities.length > 0 && (
          <section aria-label="Featured exhibitions" className="grid grid-cols-1 lg:grid-cols-2 border border-white/15 divide-y lg:divide-y-0 lg:divide-x divide-white/15 mb-10">
            {featuredEntities.map((item, idx) => {
              const plate = getSpecimenPlate(item.id);
              return (
                <article
                  key={item.id}
                  onClick={() => openEntityModal(item.id)}
                  className="group relative min-h-[250px] sm:min-h-[280px] overflow-hidden cursor-pointer flex flex-col justify-between p-6 sm:p-8 bg-[#121214]"
                >
                  {plate && (
                    <Image
                      src={plate}
                      alt={`${item.name} featured exhibition plate`}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover opacity-55 transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/55 to-[#0A0A0A]/30"
                  />

                  <div className="relative z-10 flex items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.2em]">
                    <span className="bg-[#FFD400] text-[#0A0A0A] px-2 py-0.5 font-bold">
                      Highlight 0{idx + 1}
                    </span>
                    <span className="text-[#EDE9E0]/75 tabular-nums">
                      {formatShortAge(item.yearsAgo, item.ageMa)}
                    </span>
                  </div>

                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-16">
                    <div className="min-w-0">
                      <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#FFD400] mb-1.5">
                        {item.periodLabel}
                      </span>
                      <h2 className="font-sans text-2xl sm:text-3xl font-extrabold uppercase tracking-[-0.035em] text-[#EDE9E0] leading-none mb-2">
                        {item.name}
                      </h2>
                      <p className="font-sans text-xs text-[#EDE9E0]/70 max-w-md line-clamp-1">
                        {item.hook || item.significance}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEntityModal(item.id);
                        }}
                        className="min-h-[38px] px-3.5 bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0] font-mono text-[10px] font-bold uppercase tracking-[0.16em] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <CubeIcon className="w-3.5 h-3.5" />
                        <span>3D</span>
                      </button>
                      <Link
                        href={`/museum/${item.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          playClick();
                        }}
                        className="min-h-[38px] px-3.5 border border-white/30 bg-[#0A0A0A]/80 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[10px] font-bold uppercase tracking-[0.16em] inline-flex items-center gap-1 transition-colors"
                      >
                        <span>Dossier</span>
                        <ArrowUpRightIcon className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Architectural Filter Console (1px hairlines, 0px corners) */}
        <section aria-label="Filter collection" className="bg-[#171717]/40 border border-white/15 p-5 sm:p-6 mb-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="relative flex-1 flex items-center border border-white/20 bg-[#0A0A0A] focus-within:border-[#FFD400] transition-colors">
              <SearchIcon className="w-4 h-4 text-[#EDE9E0]/50 ml-3.5 shrink-0" />
              <input
                type="text"
                placeholder="Search species, eras, artifacts, museums..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent px-3 py-3 text-xs font-mono text-[#EDE9E0] placeholder:text-[#EDE9E0]/35 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setSearchQuery('');
                  }}
                  aria-label="Clear search"
                  className="px-3.5 py-3 text-[#EDE9E0]/60 hover:text-[#FFD400] font-mono text-xs cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <label htmlFor="archive-sort" className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/55">
                Sort
              </label>
              <select
                id="archive-sort"
                value={sortBy}
                onChange={(e) => {
                  playClick();
                  setSortBy(e.target.value as 'oldest' | 'newest' | 'name');
                }}
                className="bg-[#0A0A0A] border border-white/20 text-[#EDE9E0] px-3.5 py-3 text-xs font-mono uppercase tracking-[0.12em] focus:border-[#FFD400] focus:outline-none cursor-pointer"
              >
                <option value="oldest">Oldest first</option>
                <option value="newest">Newest first</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>
          </div>

          {/* 1-Click Era Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/45 mr-2">
              Era Jump
            </span>
            {ERA_PRESETS.map((preset) => {
              const active = eraPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    playClick();
                    setEraPreset(preset.id);
                    if (preset.id !== 'all') setSliderPos(1);
                  }}
                  className={`min-h-[34px] px-3 border font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    active
                      ? 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
                      : 'border-white/15 bg-[#0A0A0A] text-[#EDE9E0]/70 hover:border-[#FFD400] hover:text-[#FFD400]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Logarithmic Geological Range */}
          <div className="pt-5 border-t border-white/10">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] mb-4">
              <span className="text-[#EDE9E0]/55">Geological depth filter</span>
              <span className="text-[#FFD400] font-bold tabular-nums">{formatYearsAgo(maxYearsAgo)}</span>
            </div>

            <input
              type="range"
              min="0"
              max="1000"
              step="1"
              value={Math.round(sliderPos * 1000)}
              onChange={(e) => {
                setEraPreset('all');
                setSliderPos(Number(e.target.value) / 1000);
              }}
              className="w-full slider-on-dark"
              aria-label="Filter by era (logarithmic timescale)"
            />

            <div className="relative mt-3 h-5 hidden sm:block">
              {TRACK_MARKS.map(({ years, label }) => {
                const pos = yearsToSlider(years) * 100;
                return (
                  <button
                    key={years}
                    type="button"
                    onClick={() => {
                      playClick();
                      setEraPreset('all');
                      setSliderPos(yearsToSlider(years));
                    }}
                    style={{ left: `${pos}%` }}
                    className="absolute -translate-x-1/2 top-0 font-mono text-[9px] uppercase tracking-wider text-[#EDE9E0]/45 hover:text-[#FFD400] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Hairline Category Tabs, Stamped Toggle & Grid/Ledger Switch */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 mb-10">
          <div role="tablist" aria-label="Specimen categories" className="flex items-center gap-6 overflow-x-auto hide-scrollbar">
            {TABS.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    playSelect();
                    setActiveTab(tab);
                  }}
                  className={`relative min-h-[48px] font-mono text-[11px] font-bold uppercase tracking-[0.16em] whitespace-nowrap transition-colors cursor-pointer ${
                    active ? 'text-[#FFD400]' : 'text-[#EDE9E0]/55 hover:text-[#EDE9E0]'
                  }`}
                >
                  {tab}
                  {active && (
                    <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-[2px] bg-[#FFD400]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/45 tabular-nums mr-1">
              {filtered.length} shown
            </span>

            <div className="inline-flex border border-white/20 divide-x divide-white/20 font-mono text-[10px]">
              {(['grid', 'ledger'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={viewMode === mode}
                  onClick={() => {
                    playClick();
                    setViewMode(mode);
                  }}
                  className={`min-h-[38px] px-3 uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    viewMode === mode
                      ? 'bg-[#EDE9E0] text-[#0A0A0A] font-bold'
                      : 'text-[#EDE9E0]/65 hover:text-[#EDE9E0]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                playClick();
                setOnlyStamped((v) => !v);
              }}
              aria-pressed={onlyStamped}
              className={`min-h-[38px] px-3.5 border font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap ${
                onlyStamped
                  ? 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
                  : 'border-white/20 text-[#EDE9E0]/75 hover:border-[#FFD400] hover:text-[#FFD400]'
              }`}
            >
              Stamped ({stampCount})
            </button>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetAll}
                className="min-h-[38px] px-3.5 border border-white/20 font-mono text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/65 hover:border-[#EDE9E0] hover:text-[#EDE9E0] cursor-pointer transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Specimens Grid OR Compact Museum Ledger Index */}
        {filtered.length === 0 ? (
          <div className="py-24 px-6 text-center border border-white/15 bg-[#171717]/30">
            <h2 className="font-sans text-3xl sm:text-4xl font-extrabold uppercase tracking-[-0.035em] text-[#EDE9E0] mb-3">
              No matching records
            </h2>
            <p className="font-sans text-sm text-[#EDE9E0]/60 max-w-md mx-auto mb-8">
              Adjust your search terms, era preset, or geological depth filter to return to the full archive.
            </p>
            <button
              type="button"
              onClick={handleResetAll}
              className="min-h-[46px] px-6 bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0] font-mono text-xs font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((entity, idx) => (
              <EntityCard key={entity.id} entity={entity} index={idx} />
            ))}
          </div>
        ) : (
          <div className="border border-white/15 overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-white/15 bg-[#171717]/60 text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/55">
                  <th className="py-3.5 px-4 font-bold">#</th>
                  <th className="py-3.5 px-4 font-bold">Specimen</th>
                  <th className="py-3.5 px-4 font-bold hidden md:table-cell">Type</th>
                  <th className="py-3.5 px-4 font-bold hidden lg:table-cell">Period</th>
                  <th className="py-3.5 px-4 font-bold">Age</th>
                  <th className="py-3.5 px-4 font-bold hidden xl:table-cell">Repository</th>
                  <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filtered.map((entity, idx) => {
                  const seq = String(idx + 1).padStart(2, '0');
                  const isStamped = mounted && stamps.includes(entity.id);
                  return (
                    <tr
                      key={entity.id}
                      onClick={() => openEntityModal(entity.id)}
                      className="group hover:bg-[#171717]/75 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 text-[#FFD400] font-bold tabular-nums">{seq}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-sans text-sm font-bold uppercase tracking-[-0.015em] text-[#EDE9E0] group-hover:text-[#FFD400] transition-colors">
                            {entity.name}
                          </span>
                          {isStamped && (
                            <span className="bg-[#FFD400] text-[#0A0A0A] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em]">
                              Stamped
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell text-[#EDE9E0]/55 uppercase text-[10px] tracking-[0.14em]">
                        {isFossil(entity) ? 'Fossil' : 'Artifact'}
                      </td>
                      <td className="py-3.5 px-4 hidden lg:table-cell text-[#EDE9E0]/65 text-[11px]">
                        {entity.periodLabel}
                      </td>
                      <td className="py-3.5 px-4 text-[#FFD400] tabular-nums text-[11px] whitespace-nowrap">
                        {formatShortAge(entity.yearsAgo, entity.ageMa)}
                      </td>
                      <td className="py-3.5 px-4 hidden xl:table-cell text-[#EDE9E0]/50 text-[11px] max-w-[260px] truncate">
                        {entity.currentLocation}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEntityModal(entity.id);
                            }}
                            className="min-h-[32px] px-2.5 bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0] text-[10px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                          >
                            3D
                          </button>
                          <Link
                            href={`/museum/${entity.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              playClick();
                            }}
                            className="min-h-[32px] px-2.5 border border-white/20 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] text-[10px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1 transition-colors"
                          >
                            <span>Open</span>
                            <ArrowUpRightIcon className="w-3 h-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
