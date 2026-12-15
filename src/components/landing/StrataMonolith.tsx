'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { useStageStore } from './stage/stageStore';
import { ArrowUpRightIcon } from './LandingIcons';

interface EraStop {
  num: string;
  id: string;
  label: string;
  age: string;
  headline: string;
  summary: string;
  specimenName: string;
  specimenSlug: string;
  atmosphere: string;
  oxygen: string;
  repository: string;
  image: string;
  alt: string;
}

const ERAS: EraStop[] = [
  {
    num: '01',
    id: 'archean',
    label: 'Archean',
    age: '3.48 Ga',
    headline: 'First microbial reefs',
    summary:
      'Shallow volcanic basins host layered cyanobacterial mats that slowly release free oxygen into early iron-rich seas.',
    specimenName: 'Pilbara stromatolite',
    specimenSlug: 'stromatolite-pilbara',
    atmosphere: 'CO₂ / N₂ dominant',
    oxygen: '< 0.1%',
    repository: 'Western Australian Museum',
    image: '/images/editorial/plate-stromatolite.jpg',
    alt: 'Banded Archean stromatolite chert dome showing concentric microbial laminations',
  },
  {
    num: '02',
    id: 'cambrian',
    label: 'Cambrian',
    age: '505 Ma',
    headline: 'Armored life fills the seas',
    summary:
      'Mineralized exoskeletons, jointed limbs, and compound optics diversify rapidly across warm coastal shelves.',
    specimenName: 'Giant trilobite',
    specimenSlug: 'trilobite-paradoxides',
    atmosphere: 'Warm greenhouse seas',
    oxygen: '~12%',
    repository: 'Natural History Museum, London',
    image: '/images/editorial/plate-trilobite.jpg',
    alt: 'Fossilized giant Paradoxides trilobite embedded in dark slate shale',
  },
  {
    num: '03',
    id: 'jurassic',
    label: 'Jurassic',
    age: '150.8 Ma',
    headline: 'Feathered dinosaurs take wing',
    summary:
      'Fine lagoon limestone preserves asymmetrical flight feathers alongside teeth, clawed digits, and a bony tail.',
    specimenName: 'Archaeopteryx',
    specimenSlug: 'archaeopteryx-london',
    atmosphere: 'Subtropical lagoon islands',
    oxygen: '~22%',
    repository: 'Natural History Museum, London',
    image: '/images/editorial/plate-archaeopteryx.jpg',
    alt: 'Solnhofen limestone slab preserving an articulated Archaeopteryx fossil with feathers',
  },
  {
    num: '04',
    id: 'cretaceous',
    label: 'Cretaceous',
    age: '67.0 Ma',
    headline: 'Peak of the giant theropods',
    summary:
      'Bone-crushing predators patrol North American floodplains shortly before the Chicxulub impact reshapes the biosphere.',
    specimenName: 'Tyrannosaurus rex',
    specimenSlug: 'trex-sue',
    atmosphere: 'Late Cretaceous greenhouse',
    oxygen: '~25%',
    repository: 'Field Museum, Chicago',
    image: '/images/editorial/hero-strata-core.jpg',
    alt: 'Stratified sedimentary geological rock core sample showing the dark K–Pg boundary layer',
  },
  {
    num: '05',
    id: 'antiquity',
    label: 'Antiquity',
    age: '2.15 ka',
    headline: 'Bronze sky calculators',
    summary:
      'Hellenistic engineers assemble interlocking bronze gears to compute solar eclipses, lunar anomalies, and planetary cycles.',
    specimenName: 'Antikythera mechanism',
    specimenSlug: 'antikythera-mechanism',
    atmosphere: 'Modern Holocene climate',
    oxygen: '21%',
    repository: 'National Archaeological Museum, Athens',
    image: '/images/editorial/dark-antikythera-macro.jpg',
    alt: 'Corroded ancient Hellenistic bronze astronomical gears resting on black obsidian',
  },
];

export function StrataMonolith() {
  const activeChapter = useStageStore((s) => s.activeChapter);
  const selectedIndex = useStageStore((s) => s.strataEraIndex);
  const setSelectedIndex = useStageStore((s) => s.setStrataEraIndex);
  const webglHealthy = useStageStore((s) => s.webglHealthy);
  const strataModelReady = useStageStore((s) => s.strataModelReady);
  const failedModelIds = useStageStore((s) => s.failedModelIds);

  const current = ERAS[selectedIndex] || ERAS[3];
  const showPoster =
    activeChapter !== 'strata' ||
    !webglHealthy ||
    !strataModelReady ||
    Boolean(failedModelIds['kpg-boundary-core']);

  return (
    <section
      id="timeline"
      aria-label="The Archive of Earth — interactive five-era geological atlas"
      className="scroll-mt-[72px] w-full overflow-x-clip bg-[#EDE9E0] text-[#0A0A0A] grid grid-cols-1 lg:grid-cols-12 min-h-[80vh]"
    >
      {/* Left 3D Geological Core Aperture (fallback shutter plate when loading/off/error) */}
      <div
        data-stage-slot="strata"
        className="lg:col-span-6 relative aspect-[4/3] lg:aspect-auto lg:min-h-[82vh] bg-[#0A0A0A] overflow-hidden"
      >
        <div
          className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-700 ${
            showPoster ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ clipPath: 'inset(0% 0% 100% 0%)', scale: 1.05 }}
              animate={{ clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }}
              exit={{ opacity: 0.4, transition: { duration: 0.14 } }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 will-change-[clip-path,transform]"
            >
              <Image
                src={current.image}
                alt={current.alt}
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-40 z-10 bg-gradient-to-t from-[#0A0A0A]/85 to-transparent"
        />
        <div className="pointer-events-none absolute bottom-6 left-6 right-6 z-20 flex items-end justify-between gap-4 font-mono text-xs text-[#EDE9E0]">
          <div>
            <span className="block text-[10px] uppercase tracking-[0.22em] text-[#FFD400] mb-1 tabular-nums">
              Era {current.num} / 05 · Living Earth
            </span>
            <span className="font-sans text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
              {current.age} ago
            </span>
          </div>
          <span className="text-[11px] uppercase tracking-[0.18em] text-[#EDE9E0]/80 tabular-nums">
            O₂ {current.oxygen}
          </span>
        </div>
      </div>

      {/* Right Full-Height Swiss Architectural Era Ledger */}
      <div className="lg:col-span-6 flex flex-col justify-between px-5 sm:px-8 lg:px-14 py-16 sm:py-20 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <h2 className="font-sans text-4xl sm:text-5xl font-extrabold uppercase tracking-[-0.04em] leading-[0.94] text-[#0A0A0A]">
            Archive of Earth
          </h2>
          <div className="flex items-center gap-6">
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.2em] text-[#0A0A0A]/65 tabular-nums">
              4.54 Ga Timeline
            </span>
            <Link
              href="/evolution"
              className="inline-flex items-center gap-2 min-h-[44px] font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#0A0A0A] border-b border-[#0A0A0A] hover:text-[#0A0A0A]/70 transition-colors"
            >
              <span>Launch 3D globe</span>
              <ArrowUpRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Hairline Era Accordion Selector */}
        <div className="border-t border-[#0A0A0A]/20 divide-y divide-[#0A0A0A]/20">
          {ERAS.map((era, idx) => {
            const active = idx === selectedIndex;
            return (
              <div key={era.id}>
                <button
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  aria-expanded={active}
                  className="w-full py-5 flex items-baseline justify-between gap-4 text-left group cursor-pointer"
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span
                      className={`font-mono text-xs tabular-nums transition-colors ${
                        active ? 'text-[#0A0A0A] font-bold' : 'text-[#0A0A0A]/58 group-hover:text-[#0A0A0A]'
                      }`}
                    >
                      {era.num}
                    </span>
                    <span
                      className={`font-sans text-2xl sm:text-3xl font-extrabold uppercase tracking-[-0.03em] truncate transition-colors ${
                        active ? 'text-[#0A0A0A]' : 'text-[#0A0A0A]/62 group-hover:text-[#0A0A0A]'
                      }`}
                    >
                      {era.label}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 transition-colors ${
                      active ? 'bg-[#FFD400] text-[#0A0A0A] px-2 py-0.5 font-bold' : 'text-[#0A0A0A]/65'
                    }`}
                  >
                    {era.age}
                  </span>
                </button>

                <div className="accordion-body" data-open={active ? 'true' : 'false'}>
                  <div className="accordion-inner">
                    <div className="pb-6 pl-8 sm:pl-9">
                      <p className="font-sans text-sm sm:text-base font-semibold text-[#0A0A0A] mb-1.5">
                        {era.headline}
                      </p>
                      <p className="text-sm text-[#0A0A0A]/72 leading-relaxed max-w-[52ch] mb-4">
                        {era.summary}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[#0A0A0A]/60">
                        <span>{era.atmosphere} · {era.repository}</span>
                        <Link
                          href={`/museum/${era.specimenSlug}`}
                          className="inline-flex items-center gap-1.5 min-h-[44px] font-bold text-[#0A0A0A] bg-[#FFD400] px-4 py-2 hover:bg-[#0A0A0A] hover:text-[#FFD400] transition-colors"
                        >
                          <span>Open {era.specimenName}</span>
                          <ArrowUpRightIcon className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Minimal Strata Fader */}
        <div className="pt-8">
          <label htmlFor="strata-monolith-slider" className="sr-only">
            Scrub geological era
          </label>
          <input
            id="strata-monolith-slider"
            type="range"
            min={0}
            max={ERAS.length - 1}
            step={1}
            value={selectedIndex}
            onChange={(e) => setSelectedIndex(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>
    </section>
  );
}
