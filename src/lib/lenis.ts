'use client';

import type Lenis from 'lenis';

let activeLenis: Lenis | null = null;

export function setActiveLenis(instance: Lenis | null) {
  activeLenis = instance;
}

export function getActiveLenis(): Lenis | null {
  return activeLenis;
}

/**
 * Smoothly scrolls to a CSS selector, element, or Y offset via Lenis when active,
 * falling back cleanly to native scroll (respecting prefers-reduced-motion).
 */
export function scrollToTarget(
  target: string | HTMLElement | number,
  options?: { offset?: number; duration?: number; immediate?: boolean }
) {
  if (typeof window === 'undefined') return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const offset = options?.offset ?? -72;
  const immediate = Boolean(options?.immediate || reduced);

  if (activeLenis) {
    activeLenis.scrollTo(target, {
      offset,
      duration: immediate ? 0 : (options?.duration ?? 1.05),
      immediate,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });
    return;
  }

  if (typeof target === 'number') {
    window.scrollTo({ top: target + offset, behavior: immediate ? 'auto' : 'smooth' });
    return;
  }

  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top: Math.max(0, y), behavior: immediate ? 'auto' : 'smooth' });
}
