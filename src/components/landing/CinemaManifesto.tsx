'use client';

import React, { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { motion, useScroll, useTransform, MotionValue } from 'framer-motion';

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

function IlluminatedWord({
  word,
  index,
  total,
  progress,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = (index / total) * 0.72;
  const end = Math.min(1, start + 0.22);
  const opacity = useTransform(progress, [start, end], [0.28, 1]);

  return (
    <motion.span style={{ opacity }} className="inline-block mr-[0.26em] will-change-[opacity]">
      {word}
    </motion.span>
  );
}

export function CinemaManifesto() {
  const textRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [motionAllowed, setMotionAllowed] = useState(true);
  const [videoReady, setVideoReady] = useState(false);
  const [videoInRange, setVideoInRange] = useState(false);

  const { scrollYProgress: textProgress } = useScroll({
    target: textRef,
    offset: ['start 0.88', 'end 0.42'],
  });

  const { scrollYProgress: mediaProgress } = useScroll({
    target: mediaRef,
    offset: ['start end', 'end start'],
  });

  const clipPath = useTransform(
    mediaProgress,
    [0.05, 0.42],
    ['inset(0% 9% 0% 9%)', 'inset(0% 0% 0% 0%)']
  );
  const imageY = useTransform(mediaProgress, [0, 1], ['-6%', '6%']);

  // Respect prefers-reduced-motion & pause video completely when offscreen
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
        if (visible) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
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

  return (
    <section
      aria-label="Exhibition manifesto and archival reel"
      className="w-full bg-[#EDE9E0] text-[#0A0A0A] pt-24 sm:pt-32 lg:pt-40 pb-20 sm:pb-28"
    >
      {/* Scroll-Illuminated Monumental Statement */}
      <div ref={textRef} className="w-full px-5 sm:px-8 lg:px-12 mb-20 sm:mb-28">
        <p className="font-sans font-extrabold tracking-[-0.04em] leading-[1.03] text-[#0A0A0A] text-[clamp(2.1rem,5.2vw,4.9rem)] max-w-[22ch]">
          {STATEMENT_WORDS.map((word, idx) => (
            <IlluminatedWord
              key={`${word}-${idx}`}
              word={word}
              index={idx}
              total={STATEMENT_WORDS.length}
              progress={textProgress}
            />
          ))}
        </p>
      </div>

      {/* Full-Bleed Scroll-Opening Cinema Aperture (captions sit outside clipPath so text never slices) */}
      <div ref={mediaRef} className="w-full overflow-hidden">
        <div className="w-full px-5 sm:px-8 lg:px-12 pb-3 flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#0A0A0A]/70">
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-[#0A0A0A]" />
            <span>Deep Time Chronicles</span>
          </span>
          <span className="tabular-nums">00:10 · HD 720p</span>
        </div>

        <motion.div
          style={{ clipPath }}
          className="relative w-full h-[56vh] sm:h-[68vh] lg:h-[78vh] overflow-hidden bg-[#0A0A0A]"
        >
          <motion.div
            style={{ y: imageY }}
            className="absolute -inset-y-[8%] inset-x-0"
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
          </motion.div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#0A0A0A]/35 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0A0A0A]/45 to-transparent"
          />
        </motion.div>

        <div className="w-full px-5 sm:px-8 lg:px-12 pt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#0A0A0A]/70">
          <span>Grand Exhibition Hall</span>
          <span>Open directly in your browser</span>
        </div>
      </div>

      {/* Architectural Hairline Ledger (Zero Box Cards) */}
      <div className="w-full px-5 sm:px-8 lg:px-12 mt-16 sm:mt-20">
        <dl className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#0A0A0A]/20 lg:divide-x lg:divide-[#0A0A0A]/20">
          {METRICS.map((item, idx) => (
            <div
              key={item.figure}
              className={`py-8 sm:py-10 px-0 lg:px-8 first:lg:pl-0 last:lg:pr-0 ${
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
