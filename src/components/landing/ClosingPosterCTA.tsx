'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useScroll, useTransform } from 'framer-motion';
import { animate } from 'animejs';
import { soundEngine } from '@/hooks/useGlobalSound';
import { MUSEO_SPRING_CLICK } from './useAnimeScope';
import { ArrowUpRightIcon } from './LandingIcons';

export function ClosingPosterCTA() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const plateY = useTransform(scrollYProgress, [0, 1], ['-6%', '6%']);

  const handlePress = (e: React.PointerEvent<HTMLElement>) => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animate(e.currentTarget, { scale: [0.97, 1], ease: MUSEO_SPRING_CLICK() });
    }
    soundEngine.playSelect(0.5);
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Enter the Museo collection"
      className="relative w-full overflow-hidden bg-[#FFD400] text-[#0A0A0A] px-5 sm:px-8 lg:px-12 py-20 sm:py-28 lg:py-32"
    >
      {/* Monumental Architectural Watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none select-none hidden md:block absolute -top-12 right-6 font-sans font-extrabold leading-none tracking-[-0.07em] text-[#0A0A0A]/[0.06] text-[clamp(14rem,28vw,28rem)]"
      >
        044
      </span>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end">
        {/* Left Monumental Display Statement */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-10">
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#0A0A0A]/80 flex items-center gap-3">
            <span className="w-2 h-2 bg-[#0A0A0A] shrink-0" />
            <span>Final Exhibition · Permanent Digital Archive</span>
          </div>

          <h2 className="font-sans font-extrabold uppercase tracking-[-0.055em] leading-[0.88] text-[#0A0A0A] text-[clamp(3.3rem,10vw,9.2rem)]">
            HISTORY
            <br />
            NEVER ENDS.
          </h2>
        </div>

        {/* Right Inset Obsidian Museum Plate */}
        <div className="lg:col-span-5">
          <div className="relative w-full aspect-[16/10] bg-[#0A0A0A] overflow-hidden border border-[#0A0A0A]">
            <motion.div
              style={{ y: plateY }}
              className="absolute -inset-y-[10%] inset-x-0 will-change-transform"
            >
              <Image
                src="/images/editorial/hero-trex-dramatic.jpg"
                alt="Monumental Tyrannosaurus rex skull lit in an obsidian gallery hall"
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
            </motion.div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0A0A0A]/85 to-transparent"
            />
            <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]">
              <span>FMNH PR 2081</span>
              <span className="text-[#FFD400]">Open 24 / 7</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Calibrated Rule & Action Dock */}
      <div className="relative z-10 mt-12 sm:mt-16 pt-8 border-t border-[#0A0A0A]/30 flex flex-col md:flex-row md:items-end justify-between gap-8">
        <p className="font-sans text-base sm:text-lg lg:text-xl font-medium text-[#0A0A0A]/88 max-w-[44ch] leading-snug">
          Open all 44 fossils, geological cores, and ancient instruments in interactive 3D—free, with no account required.
        </p>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/museum"
            onPointerDown={handlePress}
            className="group inline-flex items-center justify-center gap-3 min-h-[56px] px-8 bg-[#0A0A0A] text-[#EDE9E0] font-mono text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#EDE9E0] hover:text-[#0A0A0A] transition-colors"
          >
            <span>Enter archive</span>
            <ArrowUpRightIcon className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>

          <Link
            href="/evolution"
            onPointerDown={handlePress}
            className="inline-flex items-center justify-center min-h-[56px] px-7 border border-[#0A0A0A] text-[#0A0A0A] font-mono text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#0A0A0A] hover:text-[#FFD400] transition-colors"
          >
            3D Globe
          </Link>

          <Link
            href="/hall"
            onPointerDown={handlePress}
            className="inline-flex items-center justify-center min-h-[56px] px-7 border border-[#0A0A0A] text-[#0A0A0A] font-mono text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#0A0A0A] hover:text-[#FFD400] transition-colors"
          >
            Grand Hall
          </Link>
        </div>
      </div>
    </section>
  );
}
