'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ProceduralEarthSphere } from '@/components/canvas/ProceduralEarthSphere';
import { createStrataRingTexture } from './stageProceduralTextures';
import { ERA_STAGE_COLORS, stageStateRef, useStageStore } from './stageStore';

// Map the 5 Archive of Earth rows (Archean, Cambrian, Jurassic, Cretaceous, Antiquity)
// to continuous ProceduralEarthSphere geological eons (0=Hadean .. 5=Cenozoic).
const STRATA_TO_EARTH_ERA = [1.0, 3.0, 3.7, 4.2, 5.0] as const;

function TectonicRings({ eraIndex, motionEnabled }: { eraIndex: number; motionEnabled: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const ring0Ref = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  const strataTex = useMemo(() => createStrataRingTexture(512), []);

  const ringMats = useMemo(() => {
    const lower = new THREE.MeshStandardMaterial({
      map: strataTex.map,
      bumpMap: strataTex.bumpMap,
      bumpScale: 0.014,
      color: '#ABA59C',
      roughness: 0.78,
      metalness: 0.2,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const iridiumBand = new THREE.MeshStandardMaterial({
      color: ERA_STAGE_COLORS[Math.min(4, eraIndex)],
      emissive: ERA_STAGE_COLORS[Math.min(4, eraIndex)],
      emissiveIntensity: 0.9,
      roughness: 0.22,
      metalness: 0.85,
    });
    const upper = new THREE.MeshStandardMaterial({
      map: strataTex.map,
      bumpMap: strataTex.bumpMap,
      bumpScale: 0.018,
      color: '#C8C1B4',
      roughness: 0.72,
      metalness: 0.24,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    return { lower, iridiumBand, upper };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strataTex]);

  const targetColor = useMemo(() => new THREE.Color(ERA_STAGE_COLORS[eraIndex] ?? '#E0701A'), [eraIndex]);

  useEffect(() => {
    return () => {
      ringMats.lower.dispose();
      ringMats.iridiumBand.dispose();
      ringMats.upper.dispose();
      strataTex.dispose();
    };
  }, [ringMats, strataTex]);

  useFrame(() => {
    const dt = stageStateRef.timeDt;
    const k = Math.min(1, dt * 3.4);

    ringMats.iridiumBand.color.lerp(targetColor, k);
    ringMats.iridiumBand.emissive.lerp(targetColor, k);

    const spread = 0.06 + eraIndex * 0.11;
    if (ring0Ref.current) ring0Ref.current.position.y = THREE.MathUtils.lerp(ring0Ref.current.position.y, -spread, k);
    if (ring1Ref.current) ring1Ref.current.position.y = THREE.MathUtils.lerp(ring1Ref.current.position.y, 0, k);
    if (ring2Ref.current) ring2Ref.current.position.y = THREE.MathUtils.lerp(ring2Ref.current.position.y, spread, k);

    if (!groupRef.current) return;
    const targetTilt = 0.28 + eraIndex * 0.05;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetTilt, k);
    if (!motionEnabled) return;
    groupRef.current.rotation.y += dt * (0.06 + eraIndex * 0.012);
    groupRef.current.rotation.z = Math.sin(stageStateRef.timeElapsed * 0.22) * 0.05 + 0.12;
  });

  return (
    <group ref={groupRef} rotation={[0.36, 0, 0.12]}>
      <mesh ref={ring0Ref} material={ringMats.lower} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.28, 1.56, 84]} />
      </mesh>
      <mesh ref={ring1Ref} material={ringMats.iridiumBand} rotation={[Math.PI / 2 + 0.18, 0.14, 0]}>
        <torusGeometry args={[1.66, 0.012, 12, 108]} />
      </mesh>
      <mesh ref={ring2Ref} material={ringMats.upper} rotation={[Math.PI / 2 - 0.14, -0.2, 0]}>
        <ringGeometry args={[1.56, 1.82, 84]} />
      </mesh>
    </group>
  );
}

/**
 * Archive of Earth landing chapter:
 * Real-time infinite-resolution GLSL Planet Earth morphing live across 5 geological eras,
 * framed by laminated sedimentary rings and an era-tinted iridium boundary ring.
 */
export function StrataOrbitChapter() {
  const eraIndex = useStageStore((s) => s.strataEraIndex);
  const motionEnabled = useStageStore((s) => s.stageMotionEnabled);
  const setStrataModelReady = useStageStore((s) => s.setStrataModelReady);

  useEffect(() => {
    setStrataModelReady(true);
    return () => setStrataModelReady(false);
  }, [setStrataModelReady]);

  const earthEra = STRATA_TO_EARTH_ERA[Math.min(4, Math.max(0, eraIndex))] ?? 4.2;

  return (
    <group position={[0, 0.06, 0]} scale={0.74}>
      <ProceduralEarthSphere
        era={earthEra}
        radius={0.86}
        showClouds={true}
        showCityLights={eraIndex >= 4}
        initialYaw={-1.72}
        spinSpeed={0.09}
        motionEnabled={motionEnabled}
      />
      <TectonicRings eraIndex={eraIndex} motionEnabled={motionEnabled} />
    </group>
  );
}
