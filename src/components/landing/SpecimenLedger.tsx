'use client';

import React, { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion';
import { animate, stagger } from 'animejs';
import { useAnimeScope, MUSEO_SPRING_CLICK } from './useAnimeScope';
import { ArrowUpRightIcon } from './LandingIcons';

type FilterType = 'all' | 'fossil' | 'artifact';

interface LedgerSpecimen {
  index: string;
  accession: string;
  id: string;
  name: string;
  scientificName: string;
  age: string;
  category: 'fossil' | 'artifact';
  location: string;
  image: string;
  alt: string;
}

const SPECIMENS: LedgerSpecimen[] = [
  {
    index: '01',
    accession: 'FMNH PR 2081',
    id: 'trex-sue',
    name: 'Tyrannosaurus rex skull',
    scientificName: 'FMNH PR 2081',
    age: '67.0 Ma',
    category: 'fossil',
    location: 'Field Museum, Chicago',
    image: '/images/editorial/hero-trex-skull.jpg',
    alt: 'Fossilized Tyrannosaurus rex skull mounted on a matte travertine plinth',
  },
  {
    index: '02',
    accession: 'WAM P.91.1',
    id: 'stromatolite-pilbara',
    name: 'Pilbara stromatolite',
    scientificName: 'Dresser Formation chert',
    age: '3.48 Ga',
    category: 'fossil',
    location: 'Western Australian Museum',
    image: '/images/editorial/plate-stromatolite.jpg',
    alt: 'Cross-section of a banded Archean stromatolite chert dome',
  },
  {
    index: '03',
    accession: 'NHMUK I 15159',
    id: 'trilobite-paradoxides',
    name: 'Giant trilobite',
    scientificName: 'Paradoxides davidis',
    age: '505 Ma',
    category: 'fossil',
    location: 'Natural History Museum, London',
    image: '/images/editorial/plate-trilobite.jpg',
    alt: 'Fossilized giant Paradoxides trilobite in dark slate shale',
  },
  {
    index: '04',
    accession: 'NHMUK OR 37001',
    id: 'archaeopteryx-london',
    name: 'Archaeopteryx',
    scientificName: 'Archaeopteryx lithographica',
    age: '150.8 Ma',
    category: 'fossil',
    location: 'Natural History Museum, London',
    image: '/images/editorial/plate-archaeopteryx.jpg',
    alt: 'Solnhofen limestone slab preserving an Archaeopteryx fossil with feathers',
  },
  {
    index: '05',
    accession: 'NAM X 15087',
    id: 'antikythera-mechanism',
    name: 'Antikythera mechanism',
    scientificName: 'Bronze differential gear train',
    age: '2.15 ka',
    category: 'artifact',
    location: 'National Archaeological Museum, Athens',
    image: '/images/editorial/dark-antikythera-macro.jpg',
    alt: 'Corroded ancient bronze astronomical gears on a dark obsidian plinth',
  },
  {
    index: '06',
    accession: 'Südtirol · 1991',
    id: 'otzi-iceman',
    name: 'Ötzi’s copper axe',
    scientificName: 'Flanged copper & yew haft',
    age: '5.30 ka',
    category: 'artifact',
    location: 'South Tyrol Museum of Archaeology',
    image: '/images/editorial/plate-otzi-axe.jpg',
    alt: 'Prehistoric flanged copper axe blade mounted on an aged yew wood haft with leather binding',
  },
];

const FILTERS: { id: FilterType; label: string; count: string }[] = [
  { id: 'all', label: 'All', count: '06' },
  { id: 'fossil', label: 'Fossils', count: '04' },
  { id: 'artifact', label: 'Artifacts', count: '02' },
];

export function SpecimenLedger() {
  const [filter, setFilter] = useState<FilterType>('all');
  const [hovered, setHovered] = useState<LedgerSpecimen | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Zero-rerender pointer-following preview transform anchored cleanly in the middle-right corridor
  const rawY = useMotionValue(0);
  const rawTilt = useMotionValue(0);
  const prevXRef = useRef(0);
  const hasPlacedRef = useRef(false);

  const smoothY = useSpring(rawY, { stiffness: 280, damping: 28, mass: 0.45 });
  const smoothTilt = useSpring(rawTilt, { stiffness: 180, damping: 20 });

  const placePreviewForElement = useCallback(
    (el: HTMLElement | null, immediate = false) => {
      const container = containerRef.current;
      if (!container || !el) return;
      const cRect = container.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      const plateHeight = 225;
      const targetY = Math.max(
        8,
        Math.min(cRect.height - plateHeight - 8, eRect.top - cRect.top + eRect.height / 2 - plateHeight / 2)
      );
      if (immediate || !hasPlacedRef.current) {
        rawY.jump(targetY);
        smoothY.jump(targetY);
        hasPlacedRef.current = true;
      } else {
        rawY.set(targetY);
      }
    },
    [rawY, smoothY]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const container = containerRef.current;
      if (!container || e.pointerType === 'touch') return;
      const rect = container.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const dx = e.clientX - prevXRef.current;
      prevXRef.current = e.clientX;

      const plateHeight = 225;
      const clampedY = Math.max(8, Math.min(rect.height - plateHeight - 8, y - plateHeight / 2));

      if (!hasPlacedRef.current) {
        rawY.jump(clampedY);
        smoothY.jump(clampedY);
        hasPlacedRef.current = true;
      } else {
        rawY.set(clampedY);
      }
      rawTilt.set(Math.max(-4, Math.min(4, dx * 0.16)));
    },
    [rawY, smoothY, rawTilt]
  );

  const visible = filter === 'all' ? SPECIMENS : SPECIMENS.filter((s) => s.category === filter);

  // Scoped Anime.js v4 stagger on filter switch (zero overlap with Framer Motion preview)
  const listAnimRef = useAnimeScope<HTMLUListElement>((_scope, root) => {
    const rows = root.querySelectorAll('li');
    if (rows.length) {
      animate(rows, {
        opacity: [0.35, 1],
        translateY: [10, 0],
        delay: stagger(38),
        duration: 360,
        ease: 'outCubic',
      });
    }
  }, [filter]);

  return (
    <section
      id="collection"
      aria-label="Exhibition specimen index"
      className="scroll-mt-[72px] w-full overflow-x-clip bg-[#EDE9E0] text-[#0A0A0A] px-5 sm:px-8 lg:px-12 py-20 sm:py-28 border-t border-[#0A0A0A]/15"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <h2 className="font-sans text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase tracking-[-0.04em] leading-[0.94] text-[#0A0A0A]">
            Catalogue of Time
          </h2>
          <p className="text-sm sm:text-base text-[#0A0A0A]/68 mt-3 max-w-[48ch]">
            Accession records spanning 3.48 billion years. Hover any row to inspect its plate, or open the full 3D chamber.
          </p>
        </div>

        <div role="tablist" aria-label="Filter specimens" className="flex items-center gap-6 border-b border-[#0A0A0A]/15">
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={(e) => {
                  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    animate(e.currentTarget, { scale: [0.95, 1], ease: MUSEO_SPRING_CLICK() });
                  }
                  setFilter(item.id);
                  setHovered(null);
                  hasPlacedRef.current = false;
                }}
                className={`relative min-h-[44px] pb-2 font-mono text-xs font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'text-[#0A0A0A]' : 'text-[#0A0A0A]/65 hover:text-[#0A0A0A]'
                }`}
              >
                {item.label} <span className="tabular-nums opacity-65">{item.count}</span>
                {active && (
                  <span aria-hidden="true" className="absolute left-0 right-0 -bottom-px h-[2px] bg-[#0A0A0A]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Monumental Hairline Hover-Reveal Index Table */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => {
          setHovered(null);
          rawTilt.set(0);
          hasPlacedRef.current = false;
        }}
        className="relative border-t border-[#0A0A0A]/20"
      >
        {/* Dedicated Open Preview Corridor on XL (never overlaps title, accession ID, or age!) */}
        <AnimatePresence>
          {hovered && (
            <motion.div
              key="floating-plate"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              style={{
                y: smoothY,
                rotate: smoothTilt,
              }}
              className="hidden xl:block pointer-events-none absolute top-0 right-[210px] z-40 w-[264px] aspect-[4/3] bg-[#0A0A0A] border border-[#0A0A0A]/40 shadow-[0_24px_56px_rgba(14,14,14,0.34)] overflow-hidden"
            >
              <div className="absolute inset-0">
                <Image
                  key={hovered.id}
                  src={hovered.image}
                  alt={hovered.alt}
                  fill
                  sizes="300px"
                  className="object-cover"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Ledger Rows */}
        <ul ref={listAnimRef}>
          {visible.map((specimen) => {
            const isHovered = hovered?.id === specimen.id;
            return (
              <li key={specimen.id} className="border-b border-[#0A0A0A]/20">
                <Link
                  href={`/museum/${specimen.id}`}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') {
                      prevXRef.current = e.clientX;
                      placePreviewForElement(e.currentTarget, !hovered);
                      setHovered(specimen);
                    }
                  }}
                  onFocus={(e) => {
                    placePreviewForElement(e.currentTarget, true);
                    setHovered(specimen);
                  }}
                  onBlur={() => {
                    setHovered(null);
                    hasPlacedRef.current = false;
                  }}
                  className={`group grid grid-cols-12 gap-4 items-center py-6 sm:py-8 px-2 sm:px-4 transition-colors duration-200 ${
                    isHovered
                      ? 'bg-[#0A0A0A] text-[#EDE9E0]'
                      : 'bg-transparent text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#EDE9E0]'
                  }`}
                >
                  {/* Number */}
                  <span
                    className={`col-span-2 sm:col-span-1 font-mono text-xs sm:text-sm font-bold tabular-nums ${
                      isHovered ? 'text-[#FFD400]' : 'text-[#0A0A0A]/60 group-hover:text-[#FFD400]'
                    }`}
                  >
                    {specimen.index}
                  </span>

                  {/* Monumental Title + Inline Accession (keeps XL right corridor clear for floating plate) */}
                  <div className="col-span-10 sm:col-span-6 xl:col-span-7 min-w-0">
                    <span className="block font-sans text-[1.45rem] sm:text-3xl xl:text-4xl font-extrabold uppercase tracking-[-0.035em] leading-[1.06] sm:leading-[1.02]">
                      {specimen.name}
                    </span>
                    <span
                      className={`block font-mono text-[11px] mt-1.5 leading-snug ${
                        isHovered ? 'text-[#EDE9E0]/75' : 'text-[#0A0A0A]/65 group-hover:text-[#EDE9E0]/75'
                      }`}
                    >
                      {specimen.scientificName} — {specimen.location}
                    </span>
                    <span
                      className={`hidden xl:inline-flex items-center gap-2 mt-2 font-mono text-[10px] uppercase tracking-[0.16em] ${
                        isHovered ? 'text-[#FFD400]' : 'text-[#0A0A0A]/62'
                      }`}
                    >
                      <span className="font-bold">{specimen.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{specimen.accession}</span>
                    </span>
                  </div>

                  {/* Mobile Compact Thumbnail */}
                  <div className="col-span-12 sm:hidden relative aspect-[16/9] w-full overflow-hidden bg-[#1A1A1A] mt-2">
                    <Image
                      src={specimen.image}
                      alt={specimen.alt}
                      fill
                      loading="lazy"
                      sizes="100vw"
                      className="object-cover"
                    />
                  </div>

                  {/* Category & Accession ID (tablet sm-lg only; XL shows inline under title for clear preview plate space) */}
                  <div className="hidden sm:flex xl:hidden sm:col-span-2 flex-col items-start gap-0.5">
                    <span
                      className={`font-mono text-[10px] font-bold uppercase tracking-[0.2em] ${
                        specimen.category === 'fossil'
                          ? isHovered
                            ? 'text-[#FFD400]'
                            : 'text-[#0A0A0A]/75'
                          : isHovered
                          ? 'text-[#EDE9E0]/80'
                          : 'text-[#0A0A0A]/65'
                      }`}
                    >
                      {specimen.category}
                    </span>
                    <span
                      className={`font-mono text-[10px] tabular-nums tracking-[0.06em] ${
                        isHovered ? 'text-[#EDE9E0]/65' : 'text-[#0A0A0A]/60'
                      }`}
                    >
                      {specimen.accession}
                    </span>
                  </div>

                  {/* Age & Arrow */}
                  <div className="col-span-12 sm:col-span-3 xl:col-span-4 flex items-center justify-between sm:justify-end gap-4">
                    <span
                      className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
                        isHovered ? 'text-[#FFD400]' : 'text-[#0A0A0A] group-hover:text-[#FFD400]'
                      }`}
                    >
                      {specimen.age}
                    </span>
                    <span
                      className={`w-10 h-10 flex items-center justify-center transition-all group-hover:translate-x-1 ${
                        isHovered
                          ? 'bg-[#FFD400] text-[#0A0A0A]'
                          : 'text-[#0A0A0A] group-hover:bg-[#FFD400] group-hover:text-[#0A0A0A]'
                      }`}
                    >
                      <ArrowUpRightIcon className="w-4 h-4" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Directory Footer Link */}
      <div className="mt-12 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#0A0A0A]/60">
          Showing 6 of 44 cataloged records — full filtering and search inside the archive.
        </p>
        <Link
          href="/museum"
          className="inline-flex items-center justify-center gap-3 min-h-[50px] px-7 bg-[#0A0A0A] text-[#EDE9E0] font-mono text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#FFD400] hover:text-[#0A0A0A] transition-colors shrink-0"
        >
          <span>Open all 44 records</span>
          <ArrowUpRightIcon className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}
