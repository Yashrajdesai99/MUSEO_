'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { gsap, useGSAP, MUSEO_EASE } from '@/lib/gsap';
import { ArrowUpRightIcon, ArrowRightIcon } from './LandingIcons';

const WINGS = [
  {
    code: 'WING A',
    title: 'Evolution',
    description: 'Rotate through planetary stages from molten crust to present continents in the 3D globe room.',
    href: '/evolution',
    image: '/images/editorial/wing-earth-globe.jpg',
    alt: 'Sculpted geological Earth relief globe illuminated inside a darkened concrete museum gallery',
  },
  {
    code: 'WING B',
    title: 'The Hall',
    description: 'Walk through the marble rotunda and examine plinth-mounted specimens up close.',
    href: '/hall',
    image: '/images/editorial/gallery-grand-hall.jpg',
    alt: 'Sunlit neoclassical travertine museum hall with tall arched colonnades',
  },
  {
    code: 'WING C',
    title: 'Compare',
    description: 'Place any two specimens side by side to compare scale, material, and age.',
    href: '/compare',
    image: '/images/editorial/wing-compare-lab.jpg',
    alt: 'Fossil ammonite cross-section, brass vernier calipers, and ancient bronze gear on black basalt',
  },
];

export function ArchitecturalWings() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const headerItems = gsap.utils.toArray<HTMLElement>('.wings-header-reveal');
      if (headerItems.length) {
        gsap.fromTo(
          headerItems,
          { y: 24 },
          {
            y: 0,
            duration: 0.65,
            stagger: 0.06,
            ease: MUSEO_EASE,
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }

      const cards = gsap.utils.toArray<HTMLElement>('.wings-card');
      if (cards.length) {
        gsap.fromTo(
          cards,
          { clipPath: 'inset(8% 0% 0% 0%)', y: 30 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            y: 0,
            duration: 0.82,
            stagger: 0.1,
            ease: MUSEO_EASE,
            scrollTrigger: {
              trigger: cards[0],
              start: 'top 86%',
              once: true,
            },
          }
        );
      }

      // Smooth scrubbed vertical image parallax inside every wing portal
      const parallaxImgs = gsap.utils.toArray<HTMLElement>('.wings-parallax-bg');
      parallaxImgs.forEach((bg) => {
        gsap.fromTo(
          bg,
          { yPercent: -6, scale: 1.08 },
          {
            yPercent: 6,
            scale: 1.02,
            ease: 'none',
            scrollTrigger: {
              trigger: bg.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Interactive museum wings"
      className="w-full overflow-x-clip bg-[#0A0A0A] text-[#EDE9E0] border-t border-white/15"
    >
      {/* Calm Architectural Decompression Band */}
      <div className="w-full px-5 sm:px-8 lg:px-12 py-20 sm:py-28 border-b border-white/15 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <h2 className="wings-header-reveal font-sans text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase tracking-[-0.045em] leading-[0.92] text-[#EDE9E0] max-w-[14ch]">
          Discovery Wings
        </h2>
        <p className="wings-header-reveal font-sans text-sm sm:text-base text-[#EDE9E0]/65 leading-relaxed max-w-[44ch]">
          Beyond this index lie three spatial rooms — built for quiet study across planetary evolution, classical gallery halls, and side-by-side material comparison.
        </p>
      </div>

      <div className="w-full grid grid-cols-1 md:grid-cols-3 md:divide-x md:divide-white/15">
        {WINGS.map((wing) => (
          <Link
            key={wing.href}
            href={wing.href}
            className="wings-card group relative min-h-[54vh] md:min-h-[68vh] flex flex-col justify-between p-6 sm:p-8 lg:p-10 overflow-hidden bg-[#0A0A0A] border-b md:border-b-0 border-white/15 last:border-b-0 will-change-[transform,clip-path,opacity]"
          >
            {/* Full-Bleed Atmospheric Photography with GSAP Parallax */}
            <div className="wings-parallax-bg absolute -inset-y-[8%] inset-x-0 will-change-transform">
              <Image
                src={wing.image}
                alt={wing.alt}
                fill
                loading="eager"
                sizes="(max-width: 768px) 100vw, 34vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
              />
            </div>

            {/* High-Contrast Architectural Scrim */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/92 via-[#0A0A0A]/42 to-[#0A0A0A]/55 group-hover:via-[#0A0A0A]/28 transition-colors duration-500"
            />

            {/* Top Label */}
            <div className="relative z-10 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-[#EDE9E0]/85">
              <span>{wing.code}</span>
              <span className="w-9 h-9 flex items-center justify-center border border-white/30 group-hover:border-[#FFD400] group-hover:bg-[#FFD400] group-hover:text-[#0A0A0A] transition-colors">
                <ArrowUpRightIcon className="w-4 h-4" />
              </span>
            </div>

            {/* Bottom Title & Slide-Up Action */}
            <div className="relative z-10">
              <h3 className="font-sans text-3xl sm:text-4xl font-extrabold uppercase tracking-[-0.035em] leading-[0.95] text-[#EDE9E0] mb-3 group-hover:text-[#FFD400] transition-colors">
                {wing.title}
              </h3>
              <p className="text-sm text-[#EDE9E0]/78 leading-relaxed max-w-[34ch] mb-5">
                {wing.description}
              </p>
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD400]">
                <span>Enter wing</span>
                <ArrowRightIcon className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
