'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { gsap, useGSAP, MUSEO_EASE } from '@/lib/gsap';
import { TIME_MACHINE_ERAS } from './timeMachineData';
import { ArrowRightIcon, ArrowUpRightIcon } from '@/components/landing/LandingIcons';

export function TimeMachineSection() {
  const [eraIdx, setEraIdx] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const plateParallaxRef = useRef<HTMLDivElement>(null);
  const era = TIME_MACHINE_ERAS[eraIdx];

  // Outer-container GSAP choreography (disjoint from inner Framer AnimatePresence swaps)
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const headerItems = gsap.utils.toArray<HTMLElement>('.tm-sec-reveal');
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

      if (plateParallaxRef.current) {
        gsap.fromTo(
          plateParallaxRef.current,
          { yPercent: -5, scale: 1.07 },
          {
            yPercent: 5,
            scale: 1.0,
            ease: 'none',
            scrollTrigger: {
              trigger: plateParallaxRef.current.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      const barSegs = gsap.utils.toArray<HTMLElement>('.tm-sec-bar-seg');
      if (barSegs.length) {
        gsap.fromTo(
          barSegs,
          { scaleY: 0 },
          {
            scaleY: 1,
            transformOrigin: 'bottom',
            duration: 0.55,
            stagger: 0.05,
            ease: MUSEO_EASE,
            scrollTrigger: {
              trigger: barSegs[0],
              start: 'top 90%',
              once: true,
            },
          }
        );
      }
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="time-machine"
      aria-label="The Time Machine — 4.54 Billion Years Interactive Preview"
      className="scroll-mt-[72px] w-full bg-[#0A0A0A] text-[#EDE9E0] border-y border-white/15 overflow-hidden"
    >
      {/* ─── Swiss-Bauhaus Section Header ─── */}
      <div className="px-5 sm:px-8 lg:px-12 pt-14 sm:pt-20 pb-8 border-b border-white/15 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="tm-sec-reveal">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#FFD400] mb-3">
            Interactive Exhibition · 4.54 Billion Years · 7 Chapters
          </p>
          <h2 className="font-sans text-[clamp(2.5rem,6vw,5.4rem)] font-extrabold uppercase tracking-[-0.045em] leading-[0.9] text-[#EDE9E0]">
            The Time Machine
          </h2>
        </div>

        <Link
          href={`/time-machine?era=${era.id}`}
          className="tm-sec-reveal inline-flex items-center justify-center gap-3 min-h-[48px] px-6 bg-[#FFD400] text-[#0A0A0A] font-mono text-[11px] font-bold uppercase tracking-[0.18em] hover:bg-[#EDE9E0] transition-colors shrink-0 self-start lg:self-end"
        >
          <span>Launch 3D Time Machine</span>
          <ArrowRightIcon className="w-4 h-4 shrink-0" />
        </Link>
      </div>

      {/* ─── High-Contrast Split Showcase (Zero Extra WebGL Context on /) ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-white/15">
        {/* Left Atmospheric Visual Plate + GSAP Parallax Wrapper */}
        <div className="lg:col-span-7 relative min-h-[380px] sm:min-h-[460px] lg:min-h-[540px] bg-[#0A0A0A] overflow-hidden border-b lg:border-b-0 lg:border-r border-white/15">
          <div ref={plateParallaxRef} className="absolute -inset-y-[6%] inset-x-0 z-[2] will-change-transform">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={era.id}
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0"
              >
                <Image
                  src={era.image}
                  alt={era.imageAlt}
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[3] bg-gradient-to-t from-[#0A0A0A]/90 via-[#0A0A0A]/25 to-[#0A0A0A]/35"
          />

          {/* Top Domain & Share Badges */}
          <div className="relative z-10 p-5 sm:p-7 flex items-center justify-between gap-3">
            <span
              className={`font-mono text-[10px] uppercase tracking-[0.2em] px-2.5 py-1 border ${
                era.domain === 'Geological Time'
                  ? 'border-white/25 bg-[#0A0A0A]/90 text-[#EDE9E0]'
                  : 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A] font-bold'
              }`}
            >
              {era.domain}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0] bg-[#0A0A0A]/90 border border-white/20 px-2.5 py-1 tabular-nums">
              {era.durationLabel}
            </span>
          </div>

          {/* Bottom Giant Index Numeral + Anchor Date */}
          <div className="absolute bottom-5 sm:bottom-7 inset-x-5 sm:inset-x-7 z-10 flex items-end justify-between gap-4">
            <span className="font-sans text-7xl sm:text-8xl lg:text-9xl font-extrabold tracking-[-0.06em] leading-[0.8] text-[#EDE9E0] tabular-nums">
              {era.index}
            </span>
            <div className="text-right font-mono bg-[#0A0A0A]/85 border border-white/15 px-3.5 py-2">
              <span className="block text-[10px] uppercase tracking-[0.22em] text-[#FFD400]">
                Anchor Date
              </span>
              <span className="text-xl sm:text-3xl font-bold text-[#EDE9E0] tabular-nums">
                {era.anchorDate}
              </span>
            </div>
          </div>
        </div>

        {/* Right Charcoal Console Readout & Telemetry */}
        <div className="lg:col-span-5 bg-[#171717] p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`info-${era.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#FFD400] tabular-nums mb-2">
                {era.dateRange}
              </p>
              <h3 className="font-sans text-3xl sm:text-4xl font-extrabold uppercase tracking-[-0.04em] leading-[0.95] text-[#EDE9E0] mb-3">
                {era.title}
              </h3>
              <p className="font-sans text-sm sm:text-base font-semibold text-[#EDE9E0]/92 mb-3">
                {era.headline}
              </p>
              <p className="font-sans text-sm text-[#EDE9E0]/74 leading-relaxed max-w-[46ch] mb-6">
                {era.summary}
              </p>

              {/* 2×2 Architectural Telemetry Grid */}
              <div className="grid grid-cols-2 border border-white/15 bg-[#0A0A0A] divide-x divide-y divide-white/15">
                <div className="p-3.5">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/60 mb-1">
                    Surface Temp
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                    {era.telemetry.surfaceTemp}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/60 mb-1">
                    Atmospheric O₂
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                    {era.telemetry.oxygen}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/60 mb-1">
                    Moon Distance
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#EDE9E0] tabular-nums">
                    {era.telemetry.moonDistanceKm}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/60 mb-1">
                    Dominant Life
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#FFD400]">
                    {era.telemetry.lifeForm}
                  </span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-white/15">
            <Link
              href={`/time-machine?era=${era.id}`}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 border border-[#FFD400] text-[#FFD400] font-mono text-[11px] font-bold uppercase tracking-[0.16em] hover:bg-[#FFD400] hover:text-[#0A0A0A] transition-colors"
            >
              <span>Inspect in 3D Globe</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>

            {era.specimens[0] && (
              <Link
                href={`/museum/${era.specimens[0].id}`}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-white/20 bg-[#0A0A0A] font-mono text-[11px] text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] transition-colors"
              >
                <span>{era.specimens[0].label}</span>
                <ArrowUpRightIcon className="w-3.5 h-3.5 text-[#FFD400]" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ─── Proportional 4.54 Ga Bar + Interactive 7-Era Selector Strip ─── */}
      <div className="px-5 sm:px-8 lg:px-12 py-7 bg-[#0A0A0A]">
        <div className="flex items-center justify-between gap-3 mb-2 font-mono text-[10px] uppercase tracking-[0.2em]">
          <span className="text-[#EDE9E0]/68">True-Scale 4.54 Ga Proportion</span>
          <span className="text-[#FFD400] font-bold tabular-nums">
            {era.shortLabel} · {era.durationLabel}
          </span>
        </div>
        <div className="w-full h-5 flex border border-white/20 bg-[#171717] overflow-hidden mb-5">
          {TIME_MACHINE_ERAS.map((item, idx) => {
            const active = idx === eraIdx;
            const isMicro = item.durationPct < 0.5;
            return (
              <button
                key={`preview-bar-${item.id}`}
                type="button"
                aria-label={`Preview ${item.title}`}
                onClick={() => setEraIdx(idx)}
                className="tm-sec-bar-seg h-full transition-opacity cursor-pointer"
                style={{
                  width: isMicro ? undefined : `${item.durationPct}%`,
                  minWidth: isMicro ? '9px' : undefined,
                  flexShrink: isMicro ? 0 : undefined,
                  backgroundColor: active ? '#FFD400' : item.sceneTint,
                  opacity: active ? 1 : 0.42,
                  borderRight: idx < TIME_MACHINE_ERAS.length - 1 ? '1px solid #0A0A0A' : undefined,
                }}
              />
            );
          })}
        </div>

        <div className="flex overflow-x-auto hide-scrollbar gap-2">
          {TIME_MACHINE_ERAS.map((item, idx) => {
            const active = idx === eraIdx;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setEraIdx(idx)}
                className={`relative flex-1 min-w-[138px] min-h-[68px] p-3.5 border text-left transition-colors cursor-pointer flex flex-col justify-between overflow-hidden ${
                  active
                    ? 'bg-[#FFD400] border-[#FFD400] text-[#0A0A0A]'
                    : 'bg-[#171717] border-white/15 text-[#EDE9E0] hover:border-[#FFD400]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.14em] tabular-nums">
                  <span className={active ? 'text-[#0A0A0A] font-bold' : 'text-[#FFD400] font-bold'}>
                    {item.index}
                  </span>
                  <span className={active ? 'text-[#0A0A0A]/80 font-semibold' : 'text-[#EDE9E0]/62'}>
                    {item.anchorDate}
                  </span>
                </div>
                <span className="font-sans text-sm font-extrabold uppercase tracking-[-0.02em] leading-tight">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
