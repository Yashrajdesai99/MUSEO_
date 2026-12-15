'use client';

import { useEffect, useMemo, useCallback } from 'react';
import * as THREE from 'three';

export interface TimerStep {
  dt: number;
  elapsed: number;
}

/**
 * Modern Three.js r183+ THREE.Timer wrapper.
 * - Connects to document Page Visibility API to suppress background tab drift.
 * - Always calls timer.update() BEFORE getDelta() / getElapsed().
 * - Resets delta cleanly whenever hidden or paused.
 */
export function useThreeTimer() {
  const timer = useMemo(() => new THREE.Timer(), []);

  useEffect(() => {
    timer.connect(document);

    const handleVisibility = () => {
      if (document.hidden) {
        timer.reset();
      } else {
        timer.reset();
        timer.update();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      timer.dispose();
    };
  }, [timer]);

  const step = useCallback((): TimerStep => {
    timer.update();
    const dt = Math.min(Math.max(timer.getDelta(), 0), 0.05);
    const elapsed = timer.getElapsed();
    return { dt, elapsed };
  }, [timer]);

  const reset = useCallback(() => {
    timer.reset();
  }, [timer]);

  return { timer, step, reset };
}
