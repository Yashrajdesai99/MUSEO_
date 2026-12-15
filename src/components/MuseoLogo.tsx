'use client';

import React, { useEffect, useState } from 'react';

interface MuseoLogoProps {
  /** Visual height preset */
  size?: 'sm' | 'md' | 'lg';
  /** Play the 2.5s animated logo reveal once on mount (best on dark surfaces) */
  animated?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MuseoLogoProps['size']>, string> = {
  sm: 'h-9 w-auto',
  md: 'h-11 w-auto',
  lg: 'h-14 w-auto',
};

export function MuseoLogo({
  size = 'md',
  animated = false,
  className = '',
}: MuseoLogoProps) {
  const [showVideo, setShowVideo] = useState(animated);

  useEffect(() => {
    if (!animated) {
      setShowVideo(false);
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setShowVideo(false);
    }
  }, [animated]);

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {showVideo ? (
        <video
          src="/videos/museo-logo.mp4"
          poster="/images/museo-logo.png"
          autoPlay
          muted
          playsInline
          onEnded={() => setShowVideo(false)}
          onError={() => setShowVideo(false)}
          aria-label="MUSEO Logo"
          className="h-full w-auto object-contain mix-blend-screen pointer-events-none"
        />
      ) : (
        <img
          src="/images/museo-logo.png"
          alt="MUSEO"
          width={297}
          height={322}
          className="h-full w-auto object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
        />
      )}
    </span>
  );
}
