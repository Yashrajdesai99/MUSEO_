import React from 'react';

export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="fixed inset-0 z-[99990] bg-[#000000] flex flex-col items-center justify-center select-none"
    >
      <img
        src="/images/museo-logo.png"
        alt="MUSEO"
        width={297}
        height={322}
        className="w-[200px] sm:w-[240px] h-auto object-contain animate-pulse"
      />
      <div className="mt-5 w-40 h-[2px] bg-white/10 overflow-hidden rounded-full">
        <div className="h-full w-1/2 bg-[#FFD400] animate-pulse" />
      </div>
      <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.28em] text-[#EDE9E0]/50">
        Loading Archive
      </p>
    </div>
  );
}
