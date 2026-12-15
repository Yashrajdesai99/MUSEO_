'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Quiet 1px architectural scroll-depth hairline beneath the fixed navigation bar.
 * Replaces the cluttered comic bottom telemetry overlay across sub-pages.
 */
export function ArchivalHUD() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let ticking = false;
    const update = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
        ticking = false;
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [pathname]);

  if (
    pathname === '/' ||
    pathname === '/login' ||
    pathname?.startsWith('/evolution') ||
    pathname?.startsWith('/hall') ||
    pathname?.startsWith('/compare')
  ) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-16 md:top-[72px] inset-x-0 h-[1px] z-[9990] bg-white/10"
    >
      <div
        className="h-full bg-[#FFD400] origin-left will-change-transform"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
