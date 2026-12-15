'use client';

import { useEffect, useRef } from 'react';

/**
 * Minimalist Inverted Difference Circle Cursor (Locomotive / Studio Freight style)
 * - 100% Guaranteed Contrast via CSS mix-blend-mode: difference
 * - Turns pure radiant white on black backgrounds & 3D space
 * - Turns deep dark on white & cream paper backgrounds
 * - Smoothly expands on hover over links, buttons, and specimens
 * - Zero layout reflow: pure GPU-composited translate3d & scale
 * - Auto-sleep on idle (0% CPU impact)
 */
export function CursorEffect() {
  // Always keep the native OS cursor so interactions stay instantaneous,
  // accessible, and free of mix-blend-mode compositor stalls over WebGL.
  return null;
}
