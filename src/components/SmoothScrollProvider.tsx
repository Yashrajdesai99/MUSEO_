'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { setActiveLenis, scrollToTarget } from '@/lib/lenis';

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Keep Lenis off only on locked full-screen 3D drag/custom-wheel wings and reduced motion
    const isLockedCanvasPage =
      pathname?.startsWith('/evolution') ||
      pathname?.startsWith('/hall') ||
      pathname?.startsWith('/compare') ||
      pathname === '/login';

    if (prefersReducedMotion || isLockedCanvasPage) {
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
        setActiveLenis(null);
      }
      return;
    }

    // Single RAF loop driven exclusively by gsap.ticker (autoRaf: false prevents double-RAF jitter)
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.088,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.96,
      touchMultiplier: 1.0,
      prevent: (node) =>
        Boolean(
          node instanceof Element &&
            (node.closest('[data-lenis-prevent]') ||
              node.closest('[role="dialog"]') ||
              node.tagName === 'CANVAS')
        ),
    });

    lenisRef.current = lenis;
    setActiveLenis(lenis);

    // Sync Lenis scroll progress directly into GSAP ScrollTrigger
    const onLenisScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onLenisScroll);

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateLenis);
    // Keep sensible lagSmoothing cap so WebGL texture/GLB decode pauses never trigger giant jumps
    gsap.ticker.lagSmoothing(500, 33);

    // Smoothly intercept same-page #anchor links through Lenis
    const onAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const dest = document.querySelector<HTMLElement>(hash);
      if (!dest) return;
      e.preventDefault();
      scrollToTarget(dest, { offset: -72, duration: 1.05 });
    };
    document.addEventListener('click', onAnchorClick);

    // Refresh ScrollTrigger cleanly after route layout settles
    const refreshId = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 180);

    return () => {
      window.clearTimeout(refreshId);
      document.removeEventListener('click', onAnchorClick);
      lenis.off('scroll', onLenisScroll);
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
      lenisRef.current = null;
      setActiveLenis(null);
    };
  }, [pathname]);

  return <>{children}</>;
}
