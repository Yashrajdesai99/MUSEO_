'use client';

import React, { useMemo, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  GALLERY_PARTICLES_VERTEX,
  GALLERY_PARTICLES_FRAGMENT,
} from './stageShaders';
import { ERA_STAGE_COLORS, stageStateRef, useStageStore } from './stageStore';

const CHAPTER_TO_INDEX: Record<string, number> = {
  hero: 0,
  strata: 1,
  pedestal: 2,
  antikythera: 3,
  orrery: 4,
  none: 0,
};

/**
 * Optical bokeh museum dust motes (single draw call THREE.Points).
 * Concentrated strictly inside the overhead spotlight cone with soft circular
 * alpha falloff — zero hard-edged floating geometric squares.
 */
export function GalleryParticles({ count }: { count: number }) {
  const smoothChapter = useRef(0);
  const strataEraIndex = useStageStore((s) => s.strataEraIndex);
  const motionEnabled = useStageStore((s) => s.stageMotionEnabled);

  const colorTargetA = useMemo(() => new THREE.Color('#FFE8B0'), []);
  const colorTargetB = useMemo(() => new THREE.Color('#EDE9E0'), []);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    const layers = new Float32Array(count);

    const frac = (v: number) => v - Math.floor(v);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;
      seeds[i * 3] = frac(Math.sin(i * 12.9898 + 0.13) * 43758.5453);
      seeds[i * 3 + 1] = frac(Math.sin(i * 78.233 + 1.47) * 43758.5453);
      seeds[i * 3 + 2] = frac(Math.sin(i * 39.425 + 2.71) * 43758.5453);
      layers[i] = frac(Math.sin(i * 93.117 + 0.89) * 24634.6345);
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    geo.setAttribute('aLayer', new THREE.BufferAttribute(layers, 1));
    return geo;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GALLERY_PARTICLES_VERTEX,
        fragmentShader: GALLERY_PARTICLES_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uChapter: { value: 0 },
          uColorA: { value: new THREE.Color('#FFE8B0') },
          uColorB: { value: new THREE.Color('#EDE9E0') },
          uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1 },
        },
      }),
    []
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(() => {
    const dt = stageStateRef.timeDt;
    const targetChapter = CHAPTER_TO_INDEX[stageStateRef.activeChapter] ?? 0;
    smoothChapter.current = THREE.MathUtils.lerp(smoothChapter.current, targetChapter, Math.min(1, dt * 3.5));

    material.uniforms.uChapter.value = smoothChapter.current;
    if (motionEnabled) {
      material.uniforms.uTime.value = stageStateRef.timeElapsed;
    }

    if (targetChapter === 0) {
      colorTargetA.set('#FFE6AD');
      colorTargetB.set('#EDE9E0');
    } else if (targetChapter === 1) {
      colorTargetA.set(ERA_STAGE_COLORS[strataEraIndex] ?? '#E0701A');
      colorTargetB.set('#EDE9E0');
    } else if (targetChapter === 2) {
      colorTargetA.set('#FFF2D6');
      colorTargetB.set('#B4C6D8');
    } else if (targetChapter === 4) {
      colorTargetA.set('#FFD98A');
      colorTargetB.set('#EDE9E0');
    } else {
      colorTargetA.set('#F4CF86');
      colorTargetB.set('#96B8A8');
    }

    material.uniforms.uColorA.value.lerp(colorTargetA, Math.min(1, dt * 3.0));
    material.uniforms.uColorB.value.lerp(colorTargetB, Math.min(1, dt * 3.0));
  });

  if (count <= 0) return null;

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
