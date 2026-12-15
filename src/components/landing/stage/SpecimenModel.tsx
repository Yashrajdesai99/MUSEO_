'use client';

import React, { useMemo, useRef, useLayoutEffect, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useMuseoGLTF } from './gltfConfig';
import { stageStateRef, type MaterialMode, type StageChapter } from './stageStore';

interface CorridorBounds {
  /** Desired NDC horizontal bounds [-1..1] inside the active canvas frustum */
  ndcXMin: number;
  ndcXMax: number;
  /** Desired NDC vertical bounds [-1..1] inside the active canvas frustum */
  ndcYMin: number;
  ndcYMax: number;
}

interface SpecimenModelProps {
  chapter: Exclude<StageChapter, 'none'>;
  url: string;
  canonicalCameraPos: [number, number, number];
  canonicalFov: number;
  initialRotation: [number, number, number];
  fitFactor: number;
  materialMode: MaterialMode;
  upgradeUnlitForLighting?: boolean;
  corridorDesktop: CorridorBounds;
  corridorMobile: CorridorBounds;
  orbitActive: boolean;
  motionEnabled: boolean;
  onReady?: () => void;
  enableParallax?: boolean;
}

const CLAY_COLOR = '#D9D2C5';
const WIREFRAME_COLOR = '#FFD400';

/**
 * Deterministic perspective-aware Box3 fitter.
 * Always solves against the chapter's canonical camera position/FOV and the
 * slot's actual aspect ratio (immune to mid-lerp cameras or narrow->wide resize).
 */
function fitObjectToPerspectiveCorridor(
  root: THREE.Group,
  innerModel: THREE.Object3D,
  camPosTuple: [number, number, number],
  fovDeg: number,
  aspect: number,
  corridor: CorridorBounds,
  fitFactor: number,
  targetRotation: [number, number, number]
): {
  basePosition: THREE.Vector3;
  baseScale: number;
  bottomY: number;
  width: number;
} {
  root.rotation.set(0, 0, 0);
  root.scale.setScalar(1);
  root.position.set(0, 0, 0);
  innerModel.position.set(0, 0, 0);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(innerModel);
  const center = new THREE.Vector3();
  box.getCenter(center);
  innerModel.position.set(-center.x, -center.y, -center.z);

  root.rotation.set(targetRotation[0], targetRotation[1], targetRotation[2]);
  root.updateMatrixWorld(true);

  const localBox = new THREE.Box3().setFromObject(root);
  const corners: THREE.Vector3[] = [];
  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        corners.push(
          new THREE.Vector3(
            ix ? localBox.max.x : localBox.min.x,
            iy ? localBox.max.y : localBox.min.y,
            iz ? localBox.max.z : localBox.min.z
          )
        );
      }
    }
  }

  const camPos = new THREE.Vector3(camPosTuple[0], camPosTuple[1], camPosTuple[2]);
  const viewDir = new THREE.Vector3().subVectors(new THREE.Vector3(0, 0, 0), camPos).normalize();
  const depthOrigin = Math.max(1.2, -camPos.dot(viewDir));

  const halfFovRad = THREE.MathUtils.degToRad(fovDeg * 0.5);
  const tanHalfV = Math.tan(halfFovRad);
  const tanHalfH = tanHalfV * Math.max(0.25, aspect);

  const corridorW = Math.max(0.2, (corridor.ndcXMax - corridor.ndcXMin) * 0.5) * fitFactor;
  const corridorH = Math.max(0.2, (corridor.ndcYMax - corridor.ndcYMin) * 0.5) * fitFactor;
  const targetNdcX = (corridor.ndcXMin + corridor.ndcXMax) * 0.5;
  const targetNdcY = (corridor.ndcYMin + corridor.ndcYMax) * 0.5;

  let scale = 1;
  for (let pass = 0; pass < 3; pass++) {
    let minNdcX = Infinity;
    let maxNdcX = -Infinity;
    let minNdcY = Infinity;
    let maxNdcY = -Infinity;

    for (const c of corners) {
      const scaled = c.clone().multiplyScalar(scale);
      const toCorner = scaled.clone().sub(camPos);
      const d = Math.max(0.4, toCorner.dot(viewDir));
      const nx = scaled.x / (d * tanHalfH);
      const ny = scaled.y / (d * tanHalfV);
      minNdcX = Math.min(minNdcX, nx);
      maxNdcX = Math.max(maxNdcX, nx);
      minNdcY = Math.min(minNdcY, ny);
      maxNdcY = Math.max(maxNdcY, ny);
    }

    const spanX = Math.max(0.001, (maxNdcX - minNdcX) * 0.5);
    const spanY = Math.max(0.001, (maxNdcY - minNdcY) * 0.5);
    scale *= Math.min(corridorW / spanX, corridorH / spanY);
  }

  const basePosition = new THREE.Vector3(
    targetNdcX * depthOrigin * tanHalfH,
    targetNdcY * depthOrigin * tanHalfV,
    0
  );

  root.scale.setScalar(scale);
  root.position.copy(basePosition);
  root.updateMatrixWorld(true);

  const fittedBox = new THREE.Box3().setFromObject(root);
  const fittedWidth = Math.max(0.2, fittedBox.max.x - fittedBox.min.x);

  return {
    basePosition,
    baseScale: scale,
    bottomY: fittedBox.min.y,
    width: fittedWidth,
  };
}

/**
 * Reusable GLTF specimen renderer:
 * - Central Draco loader (`useMuseoGLTF`)
 * - Deterministic canonical-camera fitting synced to live slot aspect ratio
 * - Non-destructive lighting upgrade for unlit photogrammetry scans on pedestal
 * - Architectural matte-core + golden wireframe overlay (zero transparent noodle soup)
 */
export function SpecimenModel({
  chapter,
  url,
  canonicalCameraPos,
  canonicalFov,
  initialRotation,
  fitFactor,
  materialMode,
  upgradeUnlitForLighting = false,
  corridorDesktop,
  corridorMobile,
  orbitActive,
  motionEnabled,
  onReady,
  enableParallax = true,
}: SpecimenModelProps) {
  const { scene } = useMuseoGLTF(url);
  const { size } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const wireOverlayRef = useRef<THREE.Group | null>(null);
  const spinRef = useRef(0);
  const basePosRef = useRef(new THREE.Vector3());
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const originalMaterialsRef = useRef<WeakMap<THREE.Mesh, THREE.Material | THREE.Material[]>>(
    new WeakMap()
  );
  const litMaterialsRef = useRef<THREE.Material[]>([]);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
    });
    return clone;
  }, [scene]);

  const overrideMaterials = useMemo(() => {
    const clay = new THREE.MeshStandardMaterial({
      color: CLAY_COLOR,
      roughness: 0.90,
      metalness: 0.04,
      envMapIntensity: 0.55,
    });
    const wireCore = new THREE.MeshStandardMaterial({
      color: '#111113',
      roughness: 0.92,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const wireLines = new THREE.MeshBasicMaterial({
      color: WIREFRAME_COLOR,
      wireframe: true,
      transparent: false,
      depthTest: true,
      depthWrite: false,
    });
    return { clay, wireCore, wireLines };
  }, []);

  // Build reusable non-destructively upgraded lit materials for KHR_materials_unlit scans
  useEffect(() => {
    const created: THREE.Material[] = [];
    const map = originalMaterialsRef.current;

    clonedScene.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        if (!map.has(mesh)) {
          map.set(mesh, mesh.material);
        }
        const orig = map.get(mesh);
        if (upgradeUnlitForLighting && orig && !Array.isArray(orig) && orig instanceof THREE.MeshBasicMaterial) {
          const lit = new THREE.MeshStandardMaterial({
            map: orig.map ?? null,
            color: orig.color.clone(),
            roughness: 0.78,
            metalness: 0.08,
            envMapIntensity: 0.6,
          });
          created.push(lit);
          mesh.userData.__museoLitMat = lit;
        }
      }
    });
    litMaterialsRef.current = created;

    return () => {
      created.forEach((m) => m.dispose());
      litMaterialsRef.current = [];
    };
  }, [clonedScene, upgradeUnlitForLighting]);

  useEffect(() => {
    return () => {
      overrideMaterials.clay.dispose();
      overrideMaterials.wireCore.dispose();
      overrideMaterials.wireLines.dispose();
    };
  }, [overrideMaterials]);

  // Build crisp golden wireframe overlay siblings only when wireframe mode is active
  useLayoutEffect(() => {
    const map = originalMaterialsRef.current;
    const root = groupRef.current;

    if (wireOverlayRef.current && root) {
      root.remove(wireOverlayRef.current);
      wireOverlayRef.current = null;
    }

    clonedScene.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        if (!map.has(mesh)) {
          map.set(mesh, mesh.material);
        }
        if (materialMode === 'patina') {
          mesh.material = (upgradeUnlitForLighting && mesh.userData.__museoLitMat) || map.get(mesh)!;
        } else if (materialMode === 'clay') {
          mesh.material = overrideMaterials.clay;
        } else {
          mesh.material = overrideMaterials.wireCore;
        }
      }
    });

    if (materialMode === 'wireframe' && root) {
      const overlay = new THREE.Group();
      overlay.name = 'museo-wire-overlay';
      clonedScene.updateMatrixWorld(true);
      clonedScene.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          const mesh = node as THREE.Mesh;
          const wireMesh = new THREE.Mesh(mesh.geometry, overrideMaterials.wireLines);
          wireMesh.matrixAutoUpdate = false;
          // Copy local transform relative to clonedScene inside root
          const rel = new THREE.Matrix4();
          const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
          rel.multiplyMatrices(inv, mesh.matrixWorld);
          wireMesh.matrix.copy(rel);
          wireMesh.renderOrder = 2;
          overlay.add(wireMesh);
        }
      });
      root.add(overlay);
      wireOverlayRef.current = overlay;
    }
  }, [clonedScene, materialMode, overrideMaterials, upgradeUnlitForLighting]);

  // Deterministic perspective-aware corridor fit whenever viewport size, slot size, or specimen changes
  useLayoutEffect(() => {
    const root = groupRef.current;
    if (!root) return;

    const slotEl = stageStateRef.slotElements[chapter];
    const r = slotEl?.getBoundingClientRect();
    const slotW = r && r.width > 1 ? r.width : size.width;
    const slotH = r && r.height > 1 ? r.height : size.height;
    const aspect = slotW / Math.max(1, slotH);

    const corridor = size.width >= 1024 ? corridorDesktop : corridorMobile;
    const { basePosition, bottomY, width } = fitObjectToPerspectiveCorridor(
      root,
      clonedScene,
      canonicalCameraPos,
      canonicalFov,
      aspect,
      corridor,
      fitFactor,
      initialRotation
    );
    basePosRef.current.copy(basePosition);
    stageStateRef.orbitPivot = [basePosition.x, basePosition.y, basePosition.z];
    stageStateRef.fittedBounds = {
      chapter,
      centerX: basePosition.x,
      centerY: basePosition.y,
      bottomY,
      width,
    };

    // Re-sync wireframe overlay local matrices after fit if active
    if (wireOverlayRef.current) {
      root.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      let idx = 0;
      clonedScene.traverse((node) => {
        if ((node as THREE.Mesh).isMesh && wireOverlayRef.current) {
          const child = wireOverlayRef.current.children[idx];
          if (child) {
            child.matrix.multiplyMatrices(inv, node.matrixWorld);
          }
          idx += 1;
        }
      });
    }

    onReadyRef.current?.();
  }, [
    chapter,
    clonedScene,
    canonicalCameraPos,
    canonicalFov,
    size.width,
    size.height,
    corridorDesktop,
    corridorMobile,
    fitFactor,
    initialRotation,
  ]);

  useFrame(() => {
    const g = groupRef.current;
    if (!g || orbitActive) return;

    const dt = stageStateRef.timeDt;
    const elapsed = stageStateRef.timeElapsed;

    if (motionEnabled) {
      spinRef.current += dt * 0.14;
    }

    const px = enableParallax && motionEnabled ? stageStateRef.pointerX : 0;
    const py = enableParallax && motionEnabled ? stageStateRef.pointerY : 0;

    const targetRotX = initialRotation[0] + py * 0.14;
    const targetRotY = initialRotation[1] + Math.sin(spinRef.current) * 0.34 + px * 0.28;
    const targetRotZ = initialRotation[2];

    const k = Math.min(1, dt * 3.4);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRotX, k);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetRotY, k);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, targetRotZ, k);

    const bob = motionEnabled ? Math.sin(elapsed * 0.72) * 0.045 : 0;
    g.position.x = THREE.MathUtils.lerp(g.position.x, basePosRef.current.x + px * 0.08, k);
    g.position.y = THREE.MathUtils.lerp(g.position.y, basePosRef.current.y + bob - py * 0.05, k);
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
    </group>
  );
}
