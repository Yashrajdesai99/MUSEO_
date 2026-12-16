'use client';

import React, { useRef, useEffect, useCallback } from 'react';
import { useGSAP, ScrollTrigger } from '@/lib/gsap';
import { preloadMuseoGLTF } from './gltfConfig';
import { LandingStageCanvas } from './LandingStageCanvas';
import {
  EMPTY_RECT,
  stageStateRef,
  useStageStore,
  type StageChapter,
} from './stageStore';

const SLOTS: Exclude<StageChapter, 'none'>[] = ['hero', 'strata', 'pedestal', 'antikythera', 'orrery'];

/**
 * Wraps the entire landing page with:
 * - Exactly ONE persistent WebGL <Canvas> (never unmounted on chapter change)
 * - Scoped GSAP ScrollTrigger native-scroll tracking into stageStateRef
 * - Cached slot DOMRect measurements via ResizeObserver + rAF-coalesced scroll
 * - Staged idle/approach useGLTF.preload (zero initial blocking payload)
 * - Keyboard Escape release from orbit inspection
 */
export function LandingStageShell({ children }: { children: React.ReactNode }) {
  const shellRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const setStageVisible = useStageStore((s) => s.setStageVisible);
  const setStageMotionEnabled = useStageStore((s) => s.setStageMotionEnabled);
  const setActiveChapter = useStageStore((s) => s.setActiveChapter);
  const setOrbitTarget = useStageStore((s) => s.setOrbitTarget);

  // Sync prefers-reduced-motion live
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setStageMotionEnabled(!mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [setStageMotionEnabled]);

  // Escape always releases orbit inspection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOrbitTarget('none');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOrbitTarget]);

  // Measure visible slot rects and choose the dominant 3D chapter
  const syncSlots = useCallback(() => {
    const root = shellRef.current;
    if (!root) return;

    const vh = window.innerHeight;
    let bestChapter: StageChapter = 'none';
    let bestOverlap = 0;

    for (const slotName of SLOTS) {
      const el = root.querySelector<HTMLElement>(`[data-stage-slot="${slotName}"]`);
      stageStateRef.slotElements[slotName] = el;
      if (!el) {
        stageStateRef.slots[slotName] = { ...EMPTY_RECT };
        continue;
      }
      const r = el.getBoundingClientRect();
      const overlap = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      const visible = overlap > 24 && r.width > 1 && r.height > 1;
      stageStateRef.slots[slotName] = {
        top: r.top,
        left: r.left,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
        visible,
      };
      if (visible && overlap > bestOverlap) {
        bestOverlap = overlap;
        bestChapter = slotName;
      }
    }

    stageStateRef.activeChapter = bestChapter;
    setActiveChapter(bestChapter);
    setStageVisible(bestChapter !== 'none');
  }, [setActiveChapter, setStageVisible]);

  // Coalesced scroll/resize rect tracker (never allocates per-frame inside R3F)
  useEffect(() => {
    const schedule = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        syncSlots();
      });
    };

    const ro = new ResizeObserver(schedule);
    if (shellRef.current) ro.observe(shellRef.current);

    syncSlots();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('orientationchange', schedule, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [syncSlots]);

  // Pointer parallax normalized to viewport
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      stageStateRef.pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      stageStateRef.pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // Scoped GSAP ScrollTrigger scrub timeline (native scroll only)
  useGSAP(
    () => {
      const root = shellRef.current;
      if (!root) return;

      const heroEl = root.querySelector<HTMLElement>('[data-stage-slot="hero"]');
      const strataEl = root.querySelector<HTMLElement>('[data-stage-slot="strata"]');
      const pedestalEl = root.querySelector<HTMLElement>('[data-stage-slot="pedestal"]');
      const antikytheraEl = root.querySelector<HTMLElement>('[data-stage-slot="antikythera"]');
      const orreryEl = root.querySelector<HTMLElement>('[data-stage-slot="orrery"]');

      if (heroEl) {
        ScrollTrigger.create({
          trigger: heroEl,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            stageStateRef.heroProgress = self.progress;
          },
        });
      }
      if (strataEl) {
        ScrollTrigger.create({
          trigger: strataEl,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            stageStateRef.strataProgress = self.progress;
          },
        });
      }
      if (pedestalEl) {
        ScrollTrigger.create({
          trigger: pedestalEl,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            stageStateRef.pedestalProgress = self.progress;
          },
        });
      }
      if (antikytheraEl) {
        ScrollTrigger.create({
          trigger: antikytheraEl,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            stageStateRef.antikytheraProgress = self.progress;
          },
        });
      }
      if (orreryEl) {
        ScrollTrigger.create({
          trigger: orreryEl,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            stageStateRef.orreryProgress = self.progress;
          },
        });
      }
    },
    { scope: shellRef }
  );

  // Staged idle + scroll-approach GLB preloading (initial hero payload = ~2.0 MB only)
  useEffect(() => {
    const startHeroPreload = () => preloadMuseoGLTF('/models/trex-skull.glb');
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    let idleId: number | undefined;
    let timerId: number | undefined;
    if (win.requestIdleCallback) {
      idleId = win.requestIdleCallback(startHeroPreload, { timeout: 1200 });
    } else {
      timerId = window.setTimeout(startHeroPreload, 200);
    }

    const root = shellRef.current;
    const observers: IntersectionObserver[] = [];
    if (root) {
      const watch = (selector: string, urls: string[]) => {
        const el = root.querySelector(selector);
        if (!el) return;
        const obs = new IntersectionObserver(
          ([entry]) => {
            if (entry.isIntersecting) {
              urls.forEach(preloadMuseoGLTF);
              obs.disconnect();
            }
          },
          { rootMargin: '650px 0px' }
        );
        obs.observe(el);
        observers.push(obs);
      };
      watch('[data-stage-slot="strata"]', ['/models/kpg-boundary-core.glb']);
      watch('[data-stage-slot="pedestal"]', [
        '/models/rosetta-stone.glb',
        '/models/trilobite.glb',
      ]);
      watch('[data-stage-slot="orrery"]', ['/models/orrery.glb']);
    }

    return () => {
      if (idleId !== undefined && win.cancelIdleCallback) win.cancelIdleCallback(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
      observers.forEach((o) => o.disconnect());
    };
  }, []);

  return (
    <div ref={shellRef} className="relative w-full">
      <LandingStageCanvas />
      {children}
    </div>
  );
}
