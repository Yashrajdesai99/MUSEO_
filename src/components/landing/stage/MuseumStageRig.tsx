'use client';

import React, { useMemo, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createLightConeMaterial, createFloorPoolMaterial } from './stageShaders';
import { createBasaltTexture } from './stageProceduralTextures';
import { stageStateRef, useStageStore, ERA_STAGE_COLORS } from './stageStore';

/**
 * Physical museum chamber staging shared across chapters (zero external assets):
 * - Soft overhead volumetric halogen light shaft cone
 * - Matte obsidian-basalt architectural plinth with 1px brushed-brass micro-trim
 * - Radial gallery floor light pool so specimens sit INSIDE architecture, never in void
 */
export function MuseumStageRig({ isMobile }: { isMobile: boolean }) {
  const activeChapter = useStageStore((s) => s.activeChapter);
  const strataEraIndex = useStageStore((s) => s.strataEraIndex);
  const lightingPreset = useStageStore((s) => s.lightingPreset);
  const motionEnabled = useStageStore((s) => s.stageMotionEnabled);

  const coneRef = useRef<THREE.Mesh>(null);
  const rigGroupRef = useRef<THREE.Group>(null);
  const rodRef = useRef<THREE.Mesh>(null);
  const collarRef = useRef<THREE.Mesh>(null);
  const targetConeColor = useMemo(() => new THREE.Color('#FFE8BA'), []);
  const targetPoolColor = useMemo(() => new THREE.Color('#FFE0A0'), []);

  const basalt = useMemo(() => createBasaltTexture(256), []);
  const coneMat = useMemo(() => createLightConeMaterial('#FFE8BA', 0.085), []);
  const poolMat = useMemo(() => createFloorPoolMaterial('#FFE0A0'), []);

  const geos = useMemo(
    () => ({
      cone: new THREE.ConeGeometry(2.05, 5.4, 48, 1, true),
      plinth: new THREE.BoxGeometry(2.35, 0.36, 1.65),
      plinthRim: new THREE.BoxGeometry(2.37, 0.012, 1.67),
      rod: new THREE.CylinderGeometry(0.022, 0.022, 1.15, 16),
      collar: new THREE.CylinderGeometry(0.11, 0.13, 0.035, 24),
      floor: new THREE.PlaneGeometry(7.2, 5.6),
    }),
    []
  );

  const mats = useMemo(
    () => ({
      basalt: new THREE.MeshStandardMaterial({
        map: basalt.map,
        bumpMap: basalt.bumpMap,
        bumpScale: 0.015,
        roughness: 0.72,
        metalness: 0.14,
      }),
      brassTrim: new THREE.MeshStandardMaterial({
        color: '#8E7132',
        roughness: 0.42,
        metalness: 0.86,
        emissive: '#261B06',
        emissiveIntensity: 0.06,
      }),
      steelRod: new THREE.MeshStandardMaterial({
        color: '#19191B',
        roughness: 0.34,
        metalness: 0.9,
      }),
    }),
    [basalt]
  );

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => m.dispose());
      coneMat.dispose();
      poolMat.dispose();
      basalt.dispose();
    };
  }, [geos, mats, coneMat, poolMat, basalt]);

  useFrame(() => {
    const dt = stageStateRef.timeDt;
    const k = Math.min(1, dt * 3.5);

    if (activeChapter === 'strata') {
      targetConeColor.set(ERA_STAGE_COLORS[strataEraIndex] ?? '#E0701A');
      targetPoolColor.set(ERA_STAGE_COLORS[strataEraIndex] ?? '#E0701A');
      coneMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(coneMat.uniforms.uOpacity.value, 0.06, k);
    } else if (activeChapter === 'antikythera') {
      targetConeColor.set('#FFE4B0');
      targetPoolColor.set('#6E7A56');
      coneMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(coneMat.uniforms.uOpacity.value, 0.075, k);
    } else if (activeChapter === 'orrery') {
      targetConeColor.set('#FFE5B4');
      targetPoolColor.set('#9E7A38');
      coneMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(coneMat.uniforms.uOpacity.value, 0.068, k);
    } else if (activeChapter === 'pedestal') {
      targetConeColor.set(lightingPreset === 'overhead' ? '#FFF8EA' : '#FFE4B0');
      targetPoolColor.set(lightingPreset === 'raking' ? '#E8C588' : '#D9CCB0');
      coneMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(coneMat.uniforms.uOpacity.value, 0.095, k);
    } else {
      targetConeColor.set('#FFE8B8');
      targetPoolColor.set('#FFDDA0');
      coneMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(coneMat.uniforms.uOpacity.value, 0.09, k);
    }

    coneMat.uniforms.uColor.value.lerp(targetConeColor, k);
    poolMat.uniforms.uColor.value.lerp(targetPoolColor, k);

    // Subtle pointer-driven overhead spotlight tilt
    if (coneRef.current) {
      const px = motionEnabled ? stageStateRef.pointerX : 0;
      const targetTiltZ =
        activeChapter === 'pedestal' && lightingPreset === 'raking'
          ? -0.34
          : activeChapter === 'pedestal' && lightingPreset === 'overhead'
          ? 0
          : -0.06 - px * 0.06;
      coneRef.current.rotation.z = THREE.MathUtils.lerp(coneRef.current.rotation.z, targetTiltZ, k);
    }
    // Dynamically seat the steel mounting rod flush against each fitted specimen's underside
    if (rigGroupRef.current && (activeChapter === 'hero' || activeChapter === 'pedestal')) {
      const fb = stageStateRef.fittedBounds;
      if (fb.chapter === activeChapter) {
        const targetRigX = fb.centerX;
        rigGroupRef.current.position.x = THREE.MathUtils.lerp(rigGroupRef.current.position.x, targetRigX, k);

        const basePlinthY =
          activeChapter === 'hero' ? (isMobile ? -0.22 : -0.96) : -1.04;
        const rodTopY = Math.max(basePlinthY + 0.16, fb.bottomY + 0.18);
        const rodLen = Math.max(0.18, rodTopY - basePlinthY);
        if (rodRef.current) {
          rodRef.current.scale.set(0.85, rodLen / 1.15, 0.85);
          rodRef.current.position.y = rodLen * 0.5;
        }
      }
    }
  });

  if (activeChapter === 'none') return null;

  const isHero = activeChapter === 'hero';
  const isPedestal = activeChapter === 'pedestal';
  const isAntikythera = activeChapter === 'antikythera';
  const isOrrery = activeChapter === 'orrery';

  // Position gallery stage directly under each chapter's specimen safe corridor
  // Keep mobile Hero plinth hidden so a horizontal shelf never cuts behind the "DEEP TIME." headline
  const rigX = isHero ? (isMobile ? 0 : 0.88) : 0;
  const plinthY = isHero
    ? isMobile
      ? -0.22
      : -0.96
    : isPedestal
    ? -1.04
    : isOrrery
    ? -0.78
    : -1.28;
  const coneY = isHero ? (isMobile ? 1.55 : 1.18) : isOrrery ? 1.85 : 1.15;
  const showPlinth = (isHero && !isMobile) || isPedestal;

  return (
    <group ref={rigGroupRef} position={[rigX, 0, -0.15]}>
      {/* Volumetric Overhead Halogen Shaft */}
      <mesh
        ref={coneRef}
        geometry={geos.cone}
        material={coneMat}
        position={[isPedestal && lightingPreset === 'raking' ? 0.9 : 0, coneY, -0.18]}
        renderOrder={-2}
      />

      {/* Matte Obsidian Gallery Floor Light Pool */}
      <mesh
        geometry={geos.floor}
        material={poolMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, plinthY - (showPlinth ? 0.19 : 0.02), 0]}
        renderOrder={-3}
      />

      {/* Architectural Basalt Exhibition Plinth & Mounting Rod (flushed to specimen bottom via fittedBounds) */}
      {showPlinth && (
        <group position={[0, plinthY, 0]}>
          <mesh
            geometry={geos.plinth}
            material={mats.basalt}
            scale={isHero ? (isMobile ? [0.68, 0.22, 0.52] : [0.66, 0.24, 0.54]) : [0.88, 0.72, 0.88]}
            position={[0, isHero ? -0.044 : -0.13, 0]}
          />
          <mesh
            geometry={geos.plinthRim}
            material={mats.brassTrim}
            scale={isHero ? (isMobile ? [0.685, 1, 0.525] : [0.665, 1, 0.545]) : [0.885, 1, 0.885]}
            position={[0, -0.008, 0]}
          />
          <mesh
            ref={collarRef}
            geometry={geos.collar}
            material={mats.steelRod}
            position={[0, 0.014, -0.04]}
          />
          <mesh
            ref={rodRef}
            geometry={geos.rod}
            material={mats.steelRod}
            scale={[0.85, isHero ? 0.72 : 0.82, 0.85]}
            position={[0, isHero ? 0.42 : 0.47, -0.04]}
          />
        </group>
      )}

      {/* Minimal Blackened Steel Museum Stand for Antikythera Mechanism */}
      {isAntikythera && (
        <group position={[0, -1.28, -0.12]}>
          <mesh geometry={geos.plinth} material={mats.basalt} scale={[0.54, 0.34, 0.42]} position={[0, -0.062, 0]} />
          <mesh geometry={geos.plinthRim} material={mats.brassTrim} scale={[0.545, 1, 0.425]} position={[0, -0.008, 0]} />
          <mesh geometry={geos.collar} material={mats.steelRod} position={[0, 0.014, 0]} />
          <mesh geometry={geos.rod} material={mats.steelRod} scale={[0.82, 0.65, 0.82]} position={[0, 0.38, 0]} />
        </group>
      )}
    </group>
  );
}
