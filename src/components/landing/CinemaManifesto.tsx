'use client';

import React, { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { gsap, useGSAP, MUSEO_EASE } from '@/lib/gsap';

const STATEMENT_WORDS = [
  'Every',
  'fossil,',
  'gear,',
  'and',
  'stratum',
  'keeps',
  'time.',
  'We',
  'turned',
  'forty-four',
  'museum',
  'records',
  'into',
  'interactive',
  'spaces',
  'you',
  'can',
  'examine',
  'up',
  'close.',
];

const METRICS = [
  { figure: '4.54 GA', label: 'Geological chronology spanned' },
  { figure: '44', label: 'Cataloged museum records' },
  { figure: '03', label: 'Interactive spatial wings' },
  { figure: 'FREE', label: 'No account or ticket required' },
];

export function CinemaManifesto() {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const apertureRef = useRef<HTMLDivElement>(null);
  const reelInnerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [motionAllowed, setMotionAllowed] = useState(true);
  const [videoReady, setVideoReady] = useState(false);
  const [videoInRange, setVideoInRange] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setMotionAllowed(!mq.matches);
    const onChange = () => setMotionAllowed(!mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const container = mediaRef.current;
    if (!container || !motionAllowed) return;

    const preloadObs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVideoInRange(true);
          preloadObs.disconnect();
        }
      },
      { rootMargin: '500px 0px' }
    );
    preloadObs.observe(container);

    const playObs = new IntersectionObserver(
      (entries) => {
        const video = videoRef.current;
        if (!video) return;
        const visible = entries.some((e) => e.isIntersecting);
        if (visible) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.08 }
    );
    playObs.observe(container);

    return () => {
      preloadObs.disconnect();
      playObs.disconnect();
      videoRef.current?.pause();
    };
  }, [motionAllowed]);

  // Unified GSAP ScrollTrigger choreography synced cleanly with Lenis inertia
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      // 1. Word-by-word scrubbed illumination
      const words = gsap.utils.toArray<HTMLElement>('.manifesto-word');
      if (words.length && textRef.current) {
        gsap.fromTo(
          words,
          { opacity: 0.28, y: 10 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.05,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: textRef.current,
              start: 'top 90%',
              end: 'top 28%',
              scrub: 0.45,
            },
          }
        );
      }

      // 2. Cinema aperture curtain expansion
      if (apertureRef.current && mediaRef.current) {
        gsap.fromTo(
          apertureRef.current,
          { clipPath: 'inset(0% 9% 0% 9%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            ease: 'none',
            scrollTrigger: {
              trigger: mediaRef.current,
              start: 'top 92%',
              end: 'top 28%',
              scrub: 0.65,
            },
          }
        );
      }

      // 3. Film reel counter-parallax + subtle zoom settle
      if (reelInnerRef.current && mediaRef.current) {
        gsap.fromTo(
          reelInnerRef.current,
          { yPercent: -7, scale: 1.08 },
          {
            yPercent: 7,
            scale: 1.0,
            ease: 'none',
            scrollTrigger: {
              trigger: mediaRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      // 4. Calibrated metric ledger rule draw + staggered entrance
      const ledgerRule = sectionRef.current?.querySelector('.manifesto-rule');
      if (ledgerRule) {
        gsap.fromTo(
          ledgerRule,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.9,
            ease: MUSEO_EASE,
            scrollTrigger: {
              trigger: ledgerRule,
              start: 'top 88%',
              once: true,
            },
          }
        );
      }

      const metricItems = gsap.utils.toArray<HTMLElement>('.manifesto-metric');
      if (metricItems.length) {
        gsap.fromTo(
          metricItems,
          { y: 22 },
          {
            y: 0,
            duration: 0.58,
            stagger: 0.07,
            ease: MUSEO_EASE,
            scrollTrigger: {
              trigger: metricItems[0],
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
      aria-label="Exhibition manifesto and archival reel"
      className="w-full bg-[#EDE9E0] text-[#0A0A0A] pt-24 sm:pt-32 lg:pt-40 pb-20 sm:pb-28"
    >
      {/* Scroll-Illuminated Monumental Statement */}
      <div ref={textRef} className="w-full px-5 sm:px-8 lg:px-12 mb-20 sm:mb-28">
        <p className="font-sans font-extrabold tracking-[-0.04em] leading-[1.03] text-[#0A0A0A] text-[clamp(2.1rem,5.2vw,4.9rem)] max-w-[22ch]">
          {STATEMENT_WORDS.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              className="manifesto-word inline-block mr-[0.26em] will-change-[opacity,transform]"
            >
              {word}
            </span>
          ))}
        </p>
      </div>

      {/* Full-Bleed Scroll-Opening Cinema Aperture */}
      <div ref={mediaRef} className="w-full overflow-hidden">
        <div className="w-full px-5 sm:px-8 lg:px-12 pb-3 flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#0A0A0A]/70">
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-[#0A0A0A]" />
            <span>Deep Time Chronicles</span>
          </span>
          <span className="tabular-nums">00:10 · HD 720p</span>
        </div>

        <div
          ref={apertureRef}
          className="relative w-full h-[56vh] sm:h-[68vh] lg:h-[78vh] overflow-hidden bg-[#0A0A0A] will-change-[clip-path]"
        >
          <div
            ref={reelInnerRef}
            className="absolute -inset-y-[8%] inset-x-0 will-change-transform"
          >
            <Image
              src="/images/editorial/gallery-grand-hall.jpg"
              alt="Sunlit neoclassical travertine museum hall with tall arched colonnades and specimen plinths"
              fill
              loading="eager"
              decoding="sync"
              sizes="100vw"
              className="object-cover"
            />
            {motionAllowed && videoInRange && (
              <video
                ref={videoRef}
                src="/videos/deep-time-chronicles.mp4"
                muted
                loop
                playsInline
                preload="auto"
                poster="/images/editorial/gallery-grand-hall.jpg"
                onPlaying={() => setVideoReady(true)}
                onError={() => setVideoReady(false)}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                  videoReady ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#0A0A0A]/35 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0A0A0A]/45 to-transparent"
          />
        </div>

        <div className="w-full px-5 sm:px-8 lg:px-12 pt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#0A0A0A]/70">
          <span>Grand Exhibition Hall</span>
          <span>Open directly in your browser</span>
        </div>
      </div>

      {/* Architectural Hairline Ledger */}
      <div className="w-full px-5 sm:px-8 lg:px-12 mt-16 sm:mt-20">
        <div
          aria-hidden="true"
          className="manifesto-rule w-full h-px bg-[#0A0A0A]/25 origin-left"
        />
        <dl className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#0A0A0A]/20 lg:divide-x lg:divide-[#0A0A0A]/20">
          {METRICS.map((item, idx) => (
            <div
              key={item.figure}
              className={`manifesto-metric py-8 sm:py-10 px-0 lg:px-8 first:lg:pl-0 last:lg:pr-0 ${
                idx < 2 ? 'border-b lg:border-b-0 border-[#0A0A0A]/15' : ''
              }`}
            >
              <dt className="font-sans text-[clamp(2.4rem,4.6vw,4.6rem)] font-extrabold tracking-[-0.045em] leading-none text-[#0A0A0A] tabular-nums mb-3">
                {item.figure}
              </dt>
              <dd className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#0A0A0A]/65 max-w-[20ch]">
                {item.label}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
