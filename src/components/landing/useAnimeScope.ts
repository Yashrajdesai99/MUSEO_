'use client';

import { useEffect, useRef } from 'react';
import { createScope, spring, type Scope } from 'animejs';

/**
 * Shared 60fps.design-calibrated spring presets (explicit Anime.js v4 physics).
 */
export const MUSEO_SPRING_CLICK = () =>
  spring({ mass: 0.7, stiffness: 320, damping: 24, velocity: 0 });

export const MUSEO_SPRING_SETTLE = () =>
  spring({ mass: 1.0, stiffness: 180, damping: 26, velocity: 0 });

/**
 * SSR-safe Anime.js v4 scoped hook with automatic StrictMode/unmount revert
 * and instant reduced-motion bypass (never leaves UI stuck at opacity: 0).
 */
export function useAnimeScope<T extends HTMLElement = HTMLDivElement>(
  setup: (scope: Scope, root: T) => void,
  deps: React.DependencyList = []
) {
  const rootRef = useRef<T>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const scope = createScope({ root });
    scope.add(() => {
      setup(scope, root);
    });

    return () => {
      scope.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return rootRef;
}
