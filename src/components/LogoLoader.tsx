'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

export function LogoLoader() {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const dismissedRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      setVisible(false);
    }, 520);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(prefersReduced);

    // Fallback safety timer so the loader always dismisses even if video autoplay is blocked
    const maxTimeout = window.setTimeout(
      () => dismiss(),
      prefersReduced ? 900 : 3400
    );

    return () => {
      window.clearTimeout(maxTimeout);
    };
  }, [dismiss]);

  // Attempt playback explicitly in case browser needs a programmatic play() call
  useEffect(() => {
    if (!visible || reducedMotion || !videoRef.current) return;
    const playPromise = videoRef.current.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay blocked — fallback timer or poster will handle dismissal
      });
    }
  }, [visible, reducedMotion]);

  // Allow Escape key to skip
  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, dismiss]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Loading MUSEO"
      className={`fixed inset-0 z-[999999] bg-[#000000] flex flex-col items-center justify-center overflow-hidden select-none transition-opacity duration-500 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
      }`}
    >
      <div className="relative flex flex-col items-center justify-center px-6">
        {reducedMotion ? (
          <img
            src="/images/museo-logo.png"
            alt="MUSEO"
            width={297}
            height={322}
            className="w-[220px] sm:w-[270px] h-auto object-contain"
          />
        ) : (
          <video
            ref={videoRef}
            src="/videos/museo-logo.mp4"
            poster="/images/museo-logo.png"
            autoPlay
            muted
            playsInline
            preload="auto"
            onEnded={() => window.setTimeout(dismiss, 220)}
            onError={dismiss}
            aria-label="MUSEO animated logo"
            className="w-[280px] sm:w-[360px] md:w-[420px] h-auto object-contain pointer-events-none"
          />
        )}

        {/* Thin Gold Loading Bar */}
        <div className="mt-5 w-44 sm:w-56 h-[2px] bg-white/10 overflow-hidden rounded-full">
          <div
            className="h-full bg-[#FFD400] origin-left animate-[museo-load-bar_2.6s_ease-out_forwards]"
          />
        </div>

        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.28em] text-[#EDE9E0]/50">
          Loading Archive
        </p>
      </div>

      <button
        type="button"
        onClick={dismiss}
        className="absolute bottom-7 right-7 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/50 hover:text-[#FFD400] border border-white/10 hover:border-[#FFD400]/50 transition-colors cursor-pointer"
      >
        Skip
      </button>

      <style jsx>{`
        @keyframes museo-load-bar {
          0% {
            transform: scaleX(0);
          }
          100% {
            transform: scaleX(1);
          }
        }
      `}</style>
    </div>
  );
}
