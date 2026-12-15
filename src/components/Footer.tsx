'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MuseoLogo } from '@/components/MuseoLogo';

const FOOTER_LINKS = [
  { href: '/', label: 'Entrance' },
  { href: '/time-machine', label: 'Time Machine' },
  { href: '/museum', label: 'Collection' },
  { href: '/evolution', label: 'Timeline' },
  { href: '/hall', label: 'Grand Hall' },
  { href: '/compare', label: 'Compare' },
  { href: '/profile', label: 'Passport' },
];

export default function Footer() {
  const pathname = usePathname();
  if (
    pathname === '/' ||
    pathname === '/login' ||
    pathname?.startsWith('/hall') ||
    pathname?.startsWith('/evolution')
  ) {
    return null;
  }

  return (
    <footer className="w-full border-t border-white/15 bg-[#0A0A0A] text-[#EDE9E0] px-5 sm:px-8 lg:px-12 py-14 sm:py-16">
      <div className="w-full flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <MuseoLogo size="sm" />
            <span className="font-sans text-lg font-extrabold tracking-[0.14em] uppercase text-[#EDE9E0]">
              MUSEO
            </span>
          </div>
          <p className="font-sans text-sm text-[#EDE9E0]/60 max-w-[42ch] leading-relaxed">
            A permanent digital archive bridging 4.54 billion years of Earth history and human antiquity. Free and open in your browser.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-7 gap-y-3 font-mono text-[11px] uppercase tracking-[0.2em]">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[#EDE9E0]/68 hover:text-[#FFD400] transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mt-12 pt-6 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/45">
        <span>© 2026 MUSEO — Digital Museum of Deep Time</span>
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-[#FFD400]" />
          <span>44 Cataloged Records · Real-Time WebGL 2.0</span>
        </span>
      </div>
    </footer>
  );
}
