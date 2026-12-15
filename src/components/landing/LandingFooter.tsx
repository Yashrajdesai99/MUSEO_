import React from 'react';
import Link from 'next/link';
import { MuseoLogo } from '@/components/MuseoLogo';

export function LandingFooter() {
  return (
    <footer className="w-full bg-[#0A0A0A] text-[#EDE9E0] px-5 sm:px-8 lg:px-12 py-14 sm:py-16">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/15">
        <div className="md:col-span-5">
          <Link href="/" className="inline-flex items-center gap-3 mb-5 group">
            <MuseoLogo size="md" className="transition-transform duration-200 group-hover:scale-105" />
            <span className="font-sans text-base font-extrabold tracking-[0.14em] uppercase text-[#EDE9E0]">
              MUSEO
            </span>
          </Link>
          <p className="text-sm text-[#EDE9E0]/65 leading-relaxed max-w-[38ch]">
            An open digital archive spanning 4.54 billion years of Earth history, fossil records, and early human instruments.
          </p>
        </div>

        <div className="md:col-span-4">
          <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFD400] mb-5">
            Museum Wings
          </h3>
          <ul className="space-y-0.5 font-mono text-xs uppercase tracking-[0.12em]">
            <li>
              <Link href="/time-machine" className="inline-flex items-center min-h-[44px] text-[#EDE9E0]/82 hover:text-[#FFD400] transition-colors">
                The Time Machine
              </Link>
            </li>
            <li>
              <Link href="/museum" className="inline-flex items-center min-h-[44px] text-[#EDE9E0]/82 hover:text-[#FFD400] transition-colors">
                Specimen collection
              </Link>
            </li>
            <li>
              <Link href="/evolution" className="inline-flex items-center min-h-[44px] text-[#EDE9E0]/82 hover:text-[#FFD400] transition-colors">
                Earth evolution globe
              </Link>
            </li>
            <li>
              <Link href="/hall" className="inline-flex items-center min-h-[44px] text-[#EDE9E0]/82 hover:text-[#FFD400] transition-colors">
                Grand Exhibition Hall
              </Link>
            </li>
            <li>
              <Link href="/compare" className="inline-flex items-center min-h-[44px] text-[#EDE9E0]/82 hover:text-[#FFD400] transition-colors">
                Chrono comparison lab
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFD400] mb-5">
            Visitor pass
          </h3>
          <ul className="space-y-0.5 font-mono text-xs uppercase tracking-[0.12em]">
            <li>
              <Link href="/login" className="inline-flex items-center min-h-[44px] text-[#EDE9E0]/82 hover:text-[#FFD400] transition-colors">
                Create digital pass
              </Link>
            </li>
            <li>
              <Link href="/profile" className="inline-flex items-center min-h-[44px] text-[#EDE9E0]/82 hover:text-[#FFD400] transition-colors">
                Saved specimens
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/50">
        <p>© 2026 MUSEO DIGITAL ARCHIVE</p>
        <p>FREE FOR PUBLIC &amp; CLASSROOM LEARNING</p>
      </div>
    </footer>
  );
}
