'use client';

import React, { useRef } from 'react';
import { usePathname } from 'next/navigation';
import { gsap, useGSAP } from '@/lib/gsap';

/**
 * Razor-thin 2px cadmium-yellow reading progress hairline pinned directly below the fixed header.
 * Driven purely by GSAP ScrollTrigger scrub (zero React re-renders during scroll).
 */
export function MuseoScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const hidden =
    pathname === '/login' ||
    pathname?.startsWith('/evolution') ||
    pathname?.startsWith('/hall') ||
    pathname?.startsWith('/compare');

  useGSAP(
    () => {
      const bar = barRef.current;
      if (!bar || hidden) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.set(bar, { scaleX: 0 });
        return;
      }

      gsap.fromTo(
        bar,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.18,
            invalidateOnRefresh: true,
          },
        }
      );
    },
    { dependencies: [pathname, hidden], revertOnUpdate: true }
  );

  if (hidden) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-16 md:top-[72px] inset-x-0 h-[2px] z-[9996] bg-white/[0.06]"
    >
      <div
        ref={barRef}
        className="w-full h-full origin-left bg-[#FFD400] will-change-transform"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
