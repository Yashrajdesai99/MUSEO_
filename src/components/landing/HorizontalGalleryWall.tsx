'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { gsap, useGSAP } from '@/lib/gsap';
import { ArrowUpRightIcon } from './LandingIcons';

interface GalleryPlate {
  index: string;
  accession: string;
  id: string;
  title: string;
  age: string;
  location: string;
  image: string;
  alt: string;
  sizeClass: string;
  aspectClass: string;
  offsetClass: string;
}

const PLATES: GalleryPlate[] = [
  {
    index: '01',
    accession: 'ARC-001',
    id: 'stromatolite-pilbara',
    title: 'Pilbara Stromatolite',
    age: '3.48 Ga',
    location: 'Western Australian Museum',
    image: '/images/editorial/plate-stromatolite.jpg',
    alt: 'Banded Archean stromatolite chert dome showing microbial laminations',
    sizeClass: 'w-[30vw] max-w-[440px] min-w-[330px]',
    aspectClass: 'aspect-[4/3]',
    offsetClass: 'pt-6',
  },
  {
    index: '02',
    accession: 'CMB-002',
    id: 'trilobite-paradoxides',
    title: 'Giant Trilobite',
    age: '505 Ma',
    location: 'Natural History Museum, London',
    image: '/images/editorial/plate-trilobite.jpg',
    alt: 'Fossilized giant Paradoxides trilobite in dark slate shale',
    sizeClass: 'w-[36vw] max-w-[540px] min-w-[380px]',
    aspectClass: 'aspect-[16/11]',
    offsetClass: 'pt-0',
  },
  {
    index: '03',
    accession: 'JUR-003',
    id: 'archaeopteryx-london',
    title: 'Archaeopteryx Slab',
    age: '150.8 Ma',
    location: 'Natural History Museum, London',
    image: '/images/editorial/plate-archaeopteryx.jpg',
    alt: 'Solnhofen limestone slab preserving an articulated Archaeopteryx with feathers',
    sizeClass: 'w-[28vw] max-w-[420px] min-w-[320px]',
    aspectClass: 'aspect-[4/3]',
    offsetClass: 'pt-10',
  },
  {
    index: '04',
    accession: 'CRT-004',
    id: 'trex-sue',
    title: 'Tyrannosaurus rex',
    age: '67.0 Ma',
    location: 'Field Museum, Chicago',
    image: '/images/editorial/hero-trex-dramatic.jpg',
    alt: 'Tyrannosaurus rex skull illuminated under a dark museum spotlight',
    sizeClass: 'w-[38vw] max-w-[560px] min-w-[400px]',
    aspectClass: 'aspect-[16/10]',
    offsetClass: 'pt-2',
  },
  {
    index: '05',
    accession: 'CHL-005',
    id: 'otzi-iceman',
    title: 'Ötzi’s Copper Axe',
    age: '5.30 ka',
    location: 'South Tyrol Museum of Archaeology',
    image: '/images/editorial/plate-otzi-axe.jpg',
    alt: 'Prehistoric flanged copper axe blade mounted on an aged yew wood haft',
    sizeClass: 'w-[29vw] max-w-[430px] min-w-[320px]',
    aspectClass: 'aspect-[4/3]',
    offsetClass: 'pt-8',
  },
  {
    index: '06',
    accession: 'HEL-006',
    id: 'antikythera-mechanism',
    title: 'Antikythera Mechanism',
    age: '2.15 ka',
    location: 'National Archaeological Museum, Athens',
    image: '/images/editorial/dark-antikythera-macro.jpg',
    alt: 'Corroded Hellenistic bronze astronomical differential gear train on obsidian',
    sizeClass: 'w-[35vw] max-w-[520px] min-w-[380px]',
    aspectClass: 'aspect-[4/3]',
    offsetClass: 'pt-0',
  },
];

export function HorizontalGalleryWall() {
  const wrapperRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [activeNum, setActiveNum] = useState('01');

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const wrapper = wrapperRef.current;
        const viewport = viewportRef.current;
        const track = trackRef.current;
        if (!wrapper || !viewport || !track) return;

        const getPanDistance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

        // Velocity-reactive micro-skew via gsap.quickTo (silky oiled-rail gallery feel)
        const skewTo = gsap.quickTo(track, 'skewX', {
          duration: 0.45,
          ease: 'power3.out',
        });

        let resetTimer: number | null = null;
        let lastIdx = -1;

        const panTween = gsap.to(track, {
          x: () => -getPanDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: wrapper,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.45,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const clamped = Math.max(-2.2, Math.min(2.2, self.getVelocity() / -950));
              skewTo(clamped);
              if (resetTimer !== null) window.clearTimeout(resetTimer);
              resetTimer = window.setTimeout(() => skewTo(0), 110);

              if (progressBarRef.current) {
                gsap.set(progressBarRef.current, { scaleX: Math.max(0.06, self.progress) });
              }
              const idx = Math.min(PLATES.length - 1, Math.floor(self.progress * PLATES.length));
              if (idx !== lastIdx) {
                lastIdx = idx;
                setActiveNum(String(idx + 1).padStart(2, '0'));
              }
            },
          },
        });

        // Subtle inner-image horizontal counter-parallax inside each gliding gallery frame
        const innerImgs = gsap.utils.toArray<HTMLElement>('.gallery-plate-inner');
        innerImgs.forEach((img) => {
          gsap.fromTo(
            img,
            { xPercent: -5 },
            {
              xPercent: 5,
              ease: 'none',
              scrollTrigger: {
                trigger: img,
                containerAnimation: panTween,
                start: 'left right',
                end: 'right left',
                scrub: true,
              },
            }
          );
        });

        return () => {
          if (resetTimer !== null) window.clearTimeout(resetTimer);
          skewTo(0);
        };
      });

      return () => mm.revert();
    },
    { scope: wrapperRef }
  );

  return (
    <section
      ref={wrapperRef}
      aria-label="Curated exhibition wall"
      className="relative w-full bg-[#0A0A0A] text-[#EDE9E0] lg:h-[270vh]"
    >
      {/* Desktop Sticky Cinema Gallery Wall */}
      <div className="hidden lg:flex sticky top-0 h-screen w-full flex-col justify-between overflow-hidden pt-24 pb-10">
        {/* Top Architectural Title Strip */}
        <div className="w-full px-12 flex items-end justify-between gap-8">
          <h2 className="font-sans text-5xl xl:text-6xl font-extrabold uppercase tracking-[-0.045em] leading-[0.9] text-[#EDE9E0]">
            A World of Discoveries
          </h2>
          <div className="flex flex-col items-end gap-2">
            <span className="font-mono text-xs font-bold tracking-[0.2em] text-[#FFD400] tabular-nums">
              PLATE {activeNum} / 0{PLATES.length}
            </span>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#EDE9E0]/60 max-w-[38ch] text-right">
              Scroll downward to walk the gallery wall — six cataloged plates from microbial chert to bronze computation.
            </p>
          </div>
        </div>

        {/* Horizontal Exhibition Track */}
        <div ref={viewportRef} className="w-full overflow-hidden pl-12">
          <div
            ref={trackRef}
            className="flex items-start gap-8 xl:gap-10 w-max pr-12 will-change-transform"
          >
            {PLATES.map((plate) => (
              <Link
                key={plate.id}
                href={`/museum/${plate.id}`}
                className={`group relative flex flex-col shrink-0 ${plate.sizeClass} ${plate.offsetClass}`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/60 pb-3 border-b border-white/15 mb-4">
                  <span className="tabular-nums flex items-center gap-2.5">
                    <span className="text-[#FFD400] font-bold">{plate.index}</span>
                    <span className="text-white/40">{plate.accession}</span>
                  </span>
                  <span className="tabular-nums">{plate.age}</span>
                </div>

                <div className={`relative ${plate.aspectClass} w-full overflow-hidden bg-[#171717]`}>
                  <div className="gallery-plate-inner absolute -inset-x-[7%] inset-y-0 will-change-transform">
                    <Image
                      src={plate.image}
                      alt={plate.alt}
                      fill
                      loading="eager"
                      sizes="34vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                    />
                  </div>
                  <div className="absolute inset-0 bg-[#0A0A0A]/0 group-hover:bg-[#0A0A0A]/20 transition-colors duration-300" />
                  <span className="absolute bottom-4 right-4 w-11 h-11 bg-[#FFD400] text-[#0A0A0A] flex items-center justify-center translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                    <ArrowUpRightIcon className="w-5 h-5" />
                  </span>
                </div>

                <div className="pt-4 flex items-baseline justify-between gap-4">
                  <h3 className="font-sans text-2xl font-bold uppercase tracking-[-0.03em] text-[#EDE9E0] group-hover:text-[#FFD400] transition-colors truncate">
                    {plate.title}
                  </h3>
                </div>
                <p className="font-mono text-[11px] text-[#EDE9E0]/65 mt-1 truncate">
                  {plate.location}
                </p>
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom Calibrated Timeline Ruler */}
        <div className="w-full px-12">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/68 mb-2.5 tabular-nums">
            <span>3.48 GA — Archean</span>
            <span>2.15 KA — Hellenistic Antiquity</span>
          </div>
          <div className="relative w-full h-[2px] bg-white/15 overflow-hidden">
            <div
              ref={progressBarRef}
              className="absolute inset-0 origin-left bg-[#FFD400] will-change-transform"
              style={{ transform: 'scaleX(0.06)' }}
            />
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Horizontal Snap Gallery */}
      <div className="lg:hidden px-5 sm:px-8 py-20 overflow-x-clip">
        <div className="mb-8">
          <h2 className="font-sans text-4xl sm:text-5xl font-extrabold uppercase tracking-[-0.04em] leading-[0.92] text-[#EDE9E0]">
            A World of Discoveries
          </h2>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#EDE9E0]/60 mt-3">
            Swipe to walk the exhibition wall.
          </p>
        </div>

        <div className="flex gap-5 overflow-x-auto snap-x snap-mandatory hide-scrollbar -mx-5 px-5 sm:-mx-8 sm:px-8 pb-2">
          {PLATES.map((plate) => (
            <Link
              key={plate.id}
              href={`/museum/${plate.id}`}
              className="snap-start shrink-0 w-[82vw] max-w-[380px] flex flex-col"
            >
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-[#EDE9E0]/60 pb-2.5 border-b border-white/15 mb-3">
                <span className="tabular-nums text-[#FFD400]">{plate.index}</span>
                <span className="tabular-nums">{plate.age}</span>
              </div>
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#171717]">
                <Image
                  src={plate.image}
                  alt={plate.alt}
                  fill
                  loading="lazy"
                  sizes="82vw"
                  className="object-cover"
                />
              </div>
              <div className="pt-3 flex items-center justify-between gap-3">
                <h3 className="font-sans text-xl font-bold uppercase tracking-tight text-[#EDE9E0] truncate">
                  {plate.title}
                </h3>
                <ArrowUpRightIcon className="w-4 h-4 text-[#FFD400] shrink-0" />
              </div>
              <p className="font-mono text-[10px] text-[#EDE9E0]/68 mt-0.5 truncate">
                {plate.location}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
