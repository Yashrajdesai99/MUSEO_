'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useMuseoGLTF } from './gltfConfig';
import {
  ORRERY_CENTER_OFFSET_Y,
  ORRERY_MODEL_URL,
  ORRERY_PLANETS,
  ORRERY_PLANET_PLANE_Y,
  ORRERY_SUN_CENTER_Y,
  type OrreryPlanetId,
} from './orreryData';
import { useThreeTimer } from './useThreeTimer';

interface OrreryModelProps {
  /** Base playback toggle */
  playing: boolean;
  /** User speed multiplier (0.25 .. 8) */
  speed: number;
  /** Selected planet ID whose orbital ring highlights in cadmium yellow */
  selectedPlanetId?: OrreryPlanetId | null;
  /** Respect prefers-reduced-motion */
  motionEnabled?: boolean;
  /** Uniform scale applied around the Sun's true axis */
  scale?: number;
  /** Local position offset */
  position?: [number, number, number];
  /** Gentle turntable yaw drift when idle */
  autoDrift?: boolean;
  /** Callback invoked once cloned scene and animation mixer are mounted */
  onReady?: () => void;
  /** External delta provider (avoids stale React prop lag inside persistent stage) */
  getDelta?: () => number;
  /** Whether to publish bottomY to caller for floor pool alignment */
  onBoundsChange?: (bounds: { bottomY: number; radius: number }) => void;
}

/**
 * Shared animated Solar System Orrery renderer powered by /models/orrery.glb.
 * - Uses central Draco/GLTF loader (`useMuseoGLTF`)
 * - Clones scene & materials non-destructively (never mutates cached GLTF assets)
 * - Drives the baked harmonic `Take 01` clip (1:2:4:8:16:32:64:128) via THREE.AnimationMixer
 * - Centers strictly on the Sun's rotational axis (x=0, z=0) so the 3-legged tripod never wobbles
 * - Renders precision architectural orbital guide rings aligned to each GLB arm radius
 */
export function OrreryModel({
  playing,
  speed,
  selectedPlanetId = 'earth',
  motionEnabled = true,
  scale = 1,
  position = [0, 0, 0],
  autoDrift = false,
  onReady,
  getDelta,
  onBoundsChange,
}: OrreryModelProps) {
  const { scene, animations } = useMuseoGLTF(ORRERY_MODEL_URL);
  const { step } = useThreeTimer();
  const rootRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionRef = useRef<THREE.AnimationAction | null>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onBoundsRef = useRef(onBoundsChange);
  onBoundsRef.current = onBoundsChange;

  // Clone scene graph and tune PBR materials non-destructively
  const { clonedScene, disposedMaterials } = useMemo(() => {
    const clone = scene.clone(true);
    const createdMats: THREE.Material[] = [];

    clone.traverse((node) => {
      if (!(node as THREE.Mesh).isMesh) return;
      const mesh = node as THREE.Mesh;
      mesh.castShadow = false;
      mesh.receiveShadow = false;

      const cloneAndTune = (mat: THREE.Material): THREE.Material => {
        const cloned = mat.clone();
        createdMats.push(cloned);

        if (cloned instanceof THREE.MeshStandardMaterial) {
          const matName = cloned.name || '';
          if (matName === 'Gold001') {
            cloned.metalness = 0.96;
            cloned.roughness = 0.2;
            cloned.envMapIntensity = 1.3;
          } else if (matName === 'wood') {
            cloned.metalness = 0.04;
            cloned.roughness = 0.44;
            cloned.aoMapIntensity = 0.85;
            cloned.envMapIntensity = 0.72;
          } else if (matName === 'stars') {
            cloned.metalness = 0.04;
            cloned.roughness = 0.48;
            cloned.emissiveIntensity = 1.55;
            cloned.aoMapIntensity = 0.72;
            cloned.envMapIntensity = 0.65;
          } else if (matName === 'material') {
            // Central Sun sphere
            cloned.metalness = 0.0;
            cloned.roughness = 0.62;
            cloned.emissiveIntensity = 1.38;
            cloned.envMapIntensity = 0.35;
          } else if (matName === 'saturnrings') {
            cloned.side = THREE.DoubleSide;
            cloned.metalness = 0.02;
            cloned.roughness = 0.52;
            cloned.envMapIntensity = 0.75;
          } else {
            // Planetary globes: satin lacquered museum spheres
            cloned.metalness = 0.04;
            cloned.roughness = 0.34;
            cloned.envMapIntensity = 0.82;
          }
          cloned.needsUpdate = true;
        }
        return cloned;
      };

      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(cloneAndTune);
      } else if (mesh.material) {
        mesh.material = cloneAndTune(mesh.material);
      }
    });

    return { clonedScene: clone, disposedMaterials: createdMats };
  }, [scene]);

  // Subtle architectural orbital hairline rings keyed to each planet's exact GLB arm radius
  const ringGeos = useMemo(() => {
    const map: Record<string, THREE.TorusGeometry> = {};
    for (const p of ORRERY_PLANETS) {
      map[p.id] = new THREE.TorusGeometry(p.orbitRadius, 0.0028, 8, 96);
    }
    return map;
  }, []);

  const ringMats = useMemo(() => {
    const inactive = new THREE.MeshBasicMaterial({
      color: '#EDE9E0',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const active = new THREE.MeshBasicMaterial({
      color: '#FFD400',
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    return { inactive, active };
  }, []);

  // Build AnimationMixer against clonedScene (zero mutation to cached glTF clip)
  useEffect(() => {
    const clip = animations[0];
    if (!clip) {
      onReadyRef.current?.();
      return;
    }

    const mixer = new THREE.AnimationMixer(clonedScene);
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.play();
    // Advance once at t=0 so planet arms snap cleanly to their sculpted initial angles
    mixer.update(0);

    mixerRef.current = mixer;
    actionRef.current = action;
    onReadyRef.current?.();

    return () => {
      action.stop();
      mixer.stopAllAction();
      mixer.uncacheRoot(clonedScene);
      mixerRef.current = null;
      actionRef.current = null;
    };
  }, [clonedScene, animations]);

  // Clean disposal of cloned materials & ring resources on unmount
  useEffect(() => {
    return () => {
      disposedMaterials.forEach((m) => m.dispose());
      Object.values(ringGeos).forEach((g) => g.dispose());
      ringMats.inactive.dispose();
      ringMats.active.dispose();
    };
  }, [disposedMaterials, ringGeos, ringMats]);

  // Report true tripod floor Y & radius whenever scale/position updates
  useEffect(() => {
    const minY = (-0.9814 + ORRERY_CENTER_OFFSET_Y) * scale + position[1];
    onBoundsRef.current?.({
      bottomY: minY,
      radius: 1.335 * scale,
    });
  }, [scale, position]);

  useFrame(() => {
    const dt = getDelta ? getDelta() : step().dt;
    const mixer = mixerRef.current;
    const action = actionRef.current;

    if (mixer && action) {
      const activeMotion = playing && motionEnabled;
      // Scale base 256s Take 01 loop by 0.25x so at UI "1x", Mercury glides at a majestic 8s/orbit
      action.timeScale = activeMotion ? 0.25 * speed : 0;
      action.paused = !activeMotion;
      if (activeMotion) {
        mixer.update(dt);
      }
    }

    if (autoDrift && motionEnabled && playing && rootRef.current) {
      rootRef.current.rotation.y += dt * 0.045;
    }
  });

  return (
    <group ref={rootRef} position={position} scale={scale}>
      {/* Vertical recentering ONLY — keeps x=0, z=0 strictly locked to Sun's true spin axis */}
      <group position={[0, ORRERY_CENTER_OFFSET_Y, 0]}>
        <primitive object={clonedScene} />

        {/* Subtle warm solar illumination radiating onto brass stalks & inner planet globes */}
        <pointLight
          position={[0, ORRERY_SUN_CENTER_Y, 0]}
          color="#FFD38A"
          intensity={0.95}
          distance={2.2}
          decay={1.6}
        />

        {/* Hairline precision orbital calibration rings */}
        <group position={[0, ORRERY_PLANET_PLANE_Y, 0]}>
          {ORRERY_PLANETS.map((planet) => {
            const isSelected = selectedPlanetId === planet.id;
            return (
              <mesh
                key={planet.id}
                geometry={ringGeos[planet.id]}
                material={isSelected ? ringMats.active : ringMats.inactive}
                rotation={[Math.PI / 2, 0, 0]}
                scale={isSelected ? [1, 1, 1.45] : [1, 1, 1]}
              />
            );
          })}
        </group>
      </group>
    </group>
  );
}
