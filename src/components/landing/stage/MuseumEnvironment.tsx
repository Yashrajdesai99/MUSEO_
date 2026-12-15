'use client';

import React from 'react';
import { Environment, Lightformer } from '@react-three/drei';

/**
 * Zero-network procedural museum studio IBL.
 * Calibrated softboxes give cast bronze, fossil bone, granodiorite, and slate
 * authentic specular roll-off and deep shadow contrast against #0A0A0A obsidian.
 */
export function MuseumEnvironment() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.85}>
      {/* Overhead warm halogen track bank */}
      <Lightformer
        form="rect"
        intensity={3.2}
        color="#FFF0D1"
        scale={[6, 2.2, 1]}
        position={[0.6, 5.2, 1.2]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      {/* Dominant side Rembrandt softbox */}
      <Lightformer
        form="rect"
        intensity={4.2}
        color="#FFE2B0"
        scale={[3.4, 4.6, 1]}
        position={[4.8, 2.2, 3.4]}
        target={[0, 0, 0]}
      />
      {/* Crisp cool gallery sky-window fill */}
      <Lightformer
        form="rect"
        intensity={1.55}
        color="#9FB8D4"
        scale={[5.2, 3.6, 1]}
        position={[-5.4, 1.8, -1.6]}
        target={[0, 0, 0]}
      />
      {/* Narrow grazing cadmium-amber rim strip */}
      <Lightformer
        form="ring"
        intensity={1.45}
        color="#FFD400"
        scale={2.4}
        position={[-1.4, 0.9, -4.6]}
        target={[0, 0, 0]}
      />
      {/* Rear architectural hairline kicker */}
      <Lightformer
        form="rect"
        intensity={2.6}
        color="#EDE9E0"
        scale={[8.0, 0.35, 1]}
        position={[0, 3.4, -5.0]}
        target={[0, 0, 0]}
      />
      {/* Dark matte museum floor sink (preserves deep obsidian undercuts) */}
      <Lightformer
        form="rect"
        intensity={0.18}
        color="#1E1C1A"
        scale={[14, 14, 1]}
        position={[0, -4.5, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />
    </Environment>
  );
}
