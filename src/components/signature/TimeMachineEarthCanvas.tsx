'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ProceduralEarthSphere } from '@/components/canvas/ProceduralEarthSphere';
import { ModelErrorBoundary } from '@/components/canvas/ModelErrorBoundary';
import { MuseumEnvironment } from '@/components/landing/stage/MuseumEnvironment';
import { OrreryModel } from '@/components/landing/stage/OrreryModel';
import type { OrreryPlanetId } from '@/components/landing/stage/orreryData';
import { useThreeTimer } from '@/components/landing/stage/useThreeTimer';

export type EarthViewMode = 'natural' | 'thermal' | 'biosphere';
export type TimeMachineStageMode = 'earth' | 'orrery';

function createStarSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.28, 'rgba(237, 233, 224, 0.85)');
  grad.addColorStop(0.65, 'rgba(210, 222, 245, 0.18)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonTexture(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture; dispose: () => void } {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = w;
  b.height = h;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#9C968B';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  const seed = (n: number) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  for (let i = 0; i < 24; i++) {
    const cx = seed(i * 3.1) * w;
    const cy = 0.2 * h + seed(i * 7.3) * 0.6 * h;
    const rx = 24 + seed(i * 11.7) * 52;
    const ry = rx * (0.6 + seed(i * 5.2) * 0.4);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    g.addColorStop(0, 'rgba(72, 69, 64, 0.46)');
    g.addColorStop(1, 'rgba(72, 69, 64, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 210; i++) {
    const cx = seed(i * 19.3 + 40) * w;
    const cy = seed(i * 23.7 + 90) * h;
    const r = 1.6 + Math.pow(seed(i * 13.1 + 12), 2.5) * 12;

    const rimG = ctx.createRadialGradient(cx, cy, r * 0.48, cx, cy, r * 1.15);
    rimG.addColorStop(0, 'rgba(92, 88, 82, 0.28)');
    rimG.addColorStop(0.75, 'rgba(188, 182, 171, 0.26)');
    rimG.addColorStop(1, 'rgba(156, 150, 139, 0)');
    ctx.fillStyle = rimG;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    const bumpG = bctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.1);
    bumpG.addColorStop(0, 'rgba(96, 96, 96, 0.42)');
    bumpG.addColorStop(0.8, 'rgba(168, 168, 168, 0.34)');
    bumpG.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bctx.fillStyle = bumpG;
    bctx.beginPath();
    bctx.arc(cx, cy, r * 1.1, 0, Math.PI * 2);
    bctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  const bump = new THREE.CanvasTexture(b);
  bump.colorSpace = THREE.NoColorSpace;
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.ClampToEdgeWrapping;
  return {
    map,
    bump,
    dispose: () => {
      map.dispose();
      bump.dispose();
    },
  };
}

function Starfield({ sprite }: { sprite: THREE.CanvasTexture }) {
  const ref = useRef<THREE.Points>(null);

  const { geo, mat } = useMemo(() => {
    const count = 1600;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();

    const rand = (n: number) => {
      const x = Math.sin(n * 91.3458 + 47.11) * 43758.5453;
      return x - Math.floor(x);
    };

    for (let i = 0; i < count; i++) {
      const r = 11 + rand(i * 3 + 1) * 14;
      const theta = rand(i * 3 + 2) * Math.PI * 2;
      const phi = Math.acos(2 * rand(i * 3 + 3) - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const temp = rand(i * 5 + 7);
      if (temp < 0.22) c.set('#FFE4BE');
      else if (temp < 0.45) c.set('#C9DCFF');
      else c.set('#EDE9E0');
      const lum = 0.45 + rand(i * 7 + 11) * 0.55;
      col[i * 3] = c.r * lum;
      col[i * 3 + 1] = c.g * lum;
      col[i * 3 + 2] = c.b * lum;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: 0.16,
      map: sprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    return { geo: g, mat: m };
  }, [sprite]);

  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);

  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += Math.min(delta, 0.05) * 0.008;
  });

  return <points ref={ref} geometry={geo} material={mat} />;
}

function AccretionDebris({
  sprite,
  intensity,
  sceneTint,
  motionEnabled,
}: {
  sprite: THREE.CanvasTexture;
  intensity: number;
  sceneTint: string;
  motionEnabled: boolean;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const currentOpacity = useRef(intensity);
  const targetCol = useMemo(() => new THREE.Color(sceneTint), [sceneTint]);

  const { geo, mat } = useMemo(() => {
    const count = 420;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const rand = (n: number) => {
      const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };

    for (let i = 0; i < count; i++) {
      const angle = rand(i * 4 + 1) * Math.PI * 2;
      const rad = 1.38 + Math.pow(rand(i * 4 + 2), 0.7) * 0.92;
      const y = (rand(i * 4 + 3) - 0.5) * 0.18 * (1 + (rad - 1.38));
      pos[i * 3] = Math.cos(angle) * rad;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(angle) * rad;

      const hot = rand(i * 4 + 4);
      col[i * 3] = 1.0;
      col[i * 3 + 1] = 0.52 + hot * 0.36;
      col[i * 3 + 2] = 0.24 + hot * 0.24;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: 0.068,
      map: sprite,
      vertexColors: true,
      transparent: true,
      opacity: intensity * 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo: g, mat: m };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprite]);

  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    currentOpacity.current = THREE.MathUtils.lerp(currentOpacity.current, intensity * 0.88, Math.min(1, dt * 3.5));
    mat.opacity = currentOpacity.current;
    mat.color.lerp(targetCol, Math.min(1, dt * 3.0));
    if (pointsRef.current) {
      if (motionEnabled) pointsRef.current.rotation.y += dt * (0.09 + currentOpacity.current * 0.08);
      pointsRef.current.visible = currentOpacity.current > 0.015;
    }
  });

  return (
    <group rotation={[0.24, 0, -0.18]}>
      <points ref={pointsRef} geometry={geo} material={mat} />
    </group>
  );
}

function ArmillaryOrrery({ sceneTint, motionEnabled }: { sceneTint: string; motionEnabled: boolean }) {
  const outerRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const accentMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const targetCol = useMemo(() => new THREE.Color(sceneTint), [sceneTint]);

  const tickGeo = useMemo(() => {
    const positions: number[] = [];
    const total = 72;
    const rBase = 1.48;
    for (let i = 0; i < total; i++) {
      const a = (i / total) * Math.PI * 2;
      const len = i % 6 === 0 ? 0.09 : i % 3 === 0 ? 0.052 : 0.026;
      const x0 = Math.cos(a) * rBase;
      const z0 = Math.sin(a) * rBase;
      const x1 = Math.cos(a) * (rBase + len);
      const z1 = Math.sin(a) * (rBase + len);
      positions.push(x0, 0, z0, x1, 0, z1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return g;
  }, []);

  useEffect(() => () => tickGeo.dispose(), [tickGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (accentMatRef.current) {
      accentMatRef.current.color.lerp(targetCol, Math.min(1, dt * 3.0));
    }
    if (!motionEnabled) return;
    if (outerRef.current) outerRef.current.rotation.y += dt * 0.022;
    if (innerRef.current) innerRef.current.rotation.z -= dt * 0.015;
  });

  return (
    <group rotation={[0.31, 0.1, -0.16]}>
      {/* Primary architectural limestone calibration ring */}
      <group ref={outerRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.46, 0.0042, 8, 128]} />
          <meshBasicMaterial color="#EDE9E0" transparent opacity={0.34} />
        </mesh>
        <lineSegments geometry={tickGeo}>
          <lineBasicMaterial color="#FFD400" transparent opacity={0.55} />
        </lineSegments>
      </group>

      {/* Secondary inclined ecliptic arc tinted to active 3D geological eon */}
      <mesh ref={innerRef} rotation={[Math.PI / 2 - 0.56, 0.3, 0]}>
        <torusGeometry args={[1.66, 0.0038, 8, 128]} />
        <meshBasicMaterial ref={accentMatRef} color={sceneTint} transparent opacity={0.44} />
      </mesh>
    </group>
  );
}

function OrbitingMoon({
  distance,
  scale,
  earthEra,
  motionEnabled,
}: {
  distance: number;
  scale: number;
  earthEra: number;
  motionEnabled: boolean;
}) {
  const orbitRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const distRef = useRef(distance);
  const scaleRef = useRef(scale);
  const moonTex = useMemo(() => createMoonTexture(), []);
  const glowColor = useMemo(() => new THREE.Color('#2E1205'), []);
  const coldColor = useMemo(() => new THREE.Color('#000000'), []);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useEffect(() => () => moonTex.dispose(), [moonTex]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    distRef.current = THREE.MathUtils.lerp(distRef.current, distance, Math.min(1, dt * 3.0));
    scaleRef.current = THREE.MathUtils.lerp(scaleRef.current, scale, Math.min(1, dt * 3.0));

    if (meshRef.current) {
      meshRef.current.position.set(distRef.current, 0.42, 0.2);
      meshRef.current.scale.setScalar(scaleRef.current);
      if (motionEnabled) meshRef.current.rotation.y += dt * 0.09;
    }
    if (orbitRef.current && motionEnabled) {
      orbitRef.current.rotation.y += dt * (earthEra < 0.8 ? 0.12 : 0.065);
    }
    if (matRef.current) {
      const magma = Math.max(0, 1 - earthEra * 0.9);
      matRef.current.emissive.copy(coldColor).lerp(glowColor, magma);
      matRef.current.emissiveIntensity = magma * 1.1;
    }
  });

  return (
    <group ref={orbitRef} rotation={[0.14, -0.35, 0.06]}>
      <mesh ref={meshRef} position={[distance, 0.42, 0.2]} scale={scale}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          ref={matRef}
          map={moonTex.map}
          bumpMap={moonTex.bump}
          bumpScale={0.025}
          roughness={0.94}
          metalness={0.02}
        />
      </mesh>
    </group>
  );
}

function TimeMachineSceneContent({
  stageMode,
  earthEra,
  showClouds,
  showCityLights,
  mode,
  cameraDistance,
  cameraTilt,
  sceneTint,
  moonDistance,
  moonScale,
  debrisIntensity,
  zoomOffset,
  motionEnabled,
  orreryPlaying,
  orrerySpeed,
  orrerySelectedPlanet,
  onEarthReady,
  onOrreryReady,
}: {
  stageMode: TimeMachineStageMode;
  earthEra: number;
  showClouds: boolean;
  showCityLights: boolean;
  mode: EarthViewMode;
  cameraDistance: number;
  cameraTilt: number;
  sceneTint: string;
  moonDistance: number;
  moonScale: number;
  debrisIntensity: number;
  zoomOffset: number;
  motionEnabled: boolean;
  orreryPlaying: boolean;
  orrerySpeed: number;
  orrerySelectedPlanet: OrreryPlanetId;
  onEarthReady?: () => void;
  onOrreryReady?: () => void;
}) {
  const { gl, size, camera } = useThree();
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const clusterRef = useRef<THREE.Group>(null);
  const userDraggingRef = useRef(false);
  const lastDragEndRef = useRef(-10);
  const lastStageModeRef = useRef<TimeMachineStageMode | null>(null);
  const sprite = useMemo(() => createStarSpriteTexture(), []);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const targetSunColor = useMemo(() => new THREE.Color(), []);
  const { step } = useThreeTimer();
  const elapsedRef = useRef(0);
  const perfCountRef = useRef(0);

  useEffect(() => () => sprite.dispose(), [sprite]);

  const isWide = size.width >= 1024;
  const isOrrery = stageMode === 'orrery';
  const targetOffsetX = isWide ? (isOrrery ? 0.96 : 1.06) : 0.0;
  const targetOffsetY = isWide ? (isOrrery ? -0.06 : 0.04) : isOrrery ? 0.0 : 0.0;
  const targetCamDist = isOrrery
    ? Math.max(3.7, Math.min(7.2, (isWide ? 4.95 : 4.55) + zoomOffset))
    : Math.max(4.0, Math.min(6.9, (isWide ? cameraDistance + 1.65 : cameraDistance + 1.35) + zoomOffset));

  // Snap to an elevated 3/4 observatory framing when toggling between Earth and Solar Orrery
  useEffect(() => {
    if (lastStageModeRef.current === stageMode) return;
    lastStageModeRef.current = stageMode;
    lastDragEndRef.current = -10;
    if (stageMode === 'orrery') {
      camera.position.set(
        targetOffsetX + (isWide ? 0.35 : 0.0),
        targetOffsetY + (isWide ? 2.42 : 2.26),
        isWide ? 4.30 : 3.95
      );
    } else {
      camera.position.set(targetOffsetX, targetOffsetY + 0.2, 5.45);
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(targetOffsetX, targetOffsetY, 0);
      controlsRef.current.update();
    } else {
      camera.lookAt(targetOffsetX, targetOffsetY, 0);
    }
  }, [stageMode, targetOffsetX, targetOffsetY, isWide, camera]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { elapsed } = step();
    elapsedRef.current = elapsed;

    if (clusterRef.current) {
      clusterRef.current.position.x = THREE.MathUtils.lerp(
        clusterRef.current.position.x,
        targetOffsetX,
        Math.min(1, dt * 4.5)
      );
      clusterRef.current.position.y = THREE.MathUtils.lerp(
        clusterRef.current.position.y,
        targetOffsetY,
        Math.min(1, dt * 4.5)
      );
    }

    if (controlsRef.current) {
      const targetX = clusterRef.current ? clusterRef.current.position.x : targetOffsetX;
      const targetY = clusterRef.current ? clusterRef.current.position.y : targetOffsetY;
      controlsRef.current.target.x = THREE.MathUtils.lerp(controlsRef.current.target.x, targetX, Math.min(1, dt * 4.0));
      controlsRef.current.target.y = THREE.MathUtils.lerp(
        controlsRef.current.target.y,
        targetY,
        Math.min(1, dt * 4.0)
      );
      if (!userDraggingRef.current && elapsed - lastDragEndRef.current > 2.2) {
        const dir = camera.position.clone().sub(controlsRef.current.target);
        const curLen = dir.length();
        const nextLen = THREE.MathUtils.lerp(curLen, targetCamDist, Math.min(1, dt * 2.8));
        dir.normalize().multiplyScalar(nextLen);
        camera.position.copy(controlsRef.current.target).add(dir);
      }
      controlsRef.current.update();
    }

    if (sunLightRef.current) {
      if (isOrrery) targetSunColor.set('#FFE9C2');
      else if (earthEra < 0.7) targetSunColor.set('#FFB884');
      else if (earthEra < 2.2) targetSunColor.set('#DCF0FF');
      else if (earthEra < 4.5) targetSunColor.set('#FFE7C2');
      else targetSunColor.set('#FFF5E6');
      sunLightRef.current.color.lerp(targetSunColor, Math.min(1, dt * 2.5));
    }

    // Publish lightweight non-intrusive WebGL metrics for verification audits
    perfCountRef.current += 1;
    if (perfCountRef.current % 30 === 0 && typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__MUSEO_TM_PERF__ = {
        stageMode,
        frameTimeMs: Number((dt * 1000).toFixed(2)),
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
      };
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        autoRotate={motionEnabled && !userDraggingRef.current && !isOrrery}
        autoRotateSpeed={0.32}
        minPolarAngle={isOrrery ? 0.14 : Math.PI * 0.22}
        maxPolarAngle={isOrrery ? Math.PI * 0.58 : Math.PI * 0.78}
        onStart={() => {
          userDraggingRef.current = true;
        }}
        onEnd={() => {
          userDraggingRef.current = false;
          lastDragEndRef.current = elapsedRef.current;
        }}
      />

      <ambientLight intensity={isOrrery ? 0.42 : 0.22} color="#EDE9E0" />
      <hemisphereLight
        args={[isOrrery ? '#FFF1D6' : '#E8E2D8', '#221C18', isOrrery ? 0.78 : 0.18]}
      />
      <directionalLight
        ref={sunLightRef}
        position={[6.5, 2.8 + cameraTilt * 2.0, 4.2]}
        intensity={isOrrery ? 2.75 : 2.4}
        color="#FFE7C2"
      />
      <directionalLight position={[-5.5, 1.4, 3.2]} intensity={isOrrery ? 1.05 : 0.42} color="#9BB6D8" />
      {isOrrery && (
        <directionalLight position={[-2.6, 1.8, -5.2]} intensity={0.55} color="#FFDFA4" />
      )}

      {isOrrery && <MuseumEnvironment />}

      <Starfield sprite={sprite} />

      <group ref={clusterRef} position={[targetOffsetX, targetOffsetY, 0]}>
        {isOrrery ? (
          <ModelErrorBoundary resetKey="tm-orrery" fallback={null}>
            <Suspense fallback={null}>
              <OrreryModel
                playing={orreryPlaying}
                speed={orrerySpeed}
                selectedPlanetId={orrerySelectedPlanet}
                motionEnabled={motionEnabled}
                scale={isWide ? 0.98 : 0.88}
                autoDrift={false}
                onReady={onOrreryReady}
              />
            </Suspense>
          </ModelErrorBoundary>
        ) : (
          <>
            <ModelErrorBoundary
              resetKey={`earth-${earthEra}`}
              fallback={
                <mesh>
                  <sphereGeometry args={[1.06, 36, 36]} />
                  <meshStandardMaterial color={sceneTint} roughness={0.85} />
                </mesh>
              }
            >
              <ProceduralEarthSphere
                era={earthEra}
                radius={1.06}
                showClouds={showClouds}
                showCityLights={showCityLights}
                mode={mode}
                spinSpeed={0.065}
                motionEnabled={motionEnabled}
                initialYaw={-1.72}
                sunDir={[6.2, 2.0 + cameraTilt * 1.4, 3.6]}
                onReady={onEarthReady}
              />
            </ModelErrorBoundary>
            <ArmillaryOrrery sceneTint={sceneTint} motionEnabled={motionEnabled} />
            <AccretionDebris
              sprite={sprite}
              intensity={debrisIntensity}
              sceneTint={sceneTint}
              motionEnabled={motionEnabled}
            />
            <OrbitingMoon
              distance={moonDistance}
              scale={moonScale}
              earthEra={earthEra}
              motionEnabled={motionEnabled}
            />
          </>
        )}
      </group>
    </>
  );
}

export function TimeMachineEarthCanvas({
  stageMode = 'earth',
  earthEra,
  showClouds,
  showCityLights,
  mode,
  cameraDistance,
  cameraTilt,
  sceneTint,
  moonDistance,
  moonScale,
  debrisIntensity,
  zoomOffset,
  motionEnabled,
  orreryPlaying = true,
  orrerySpeed = 1,
  orrerySelectedPlanet = 'earth',
  fallbackImage,
  fallbackAlt,
  onEarthReady,
  onOrreryReady,
}: {
  stageMode?: TimeMachineStageMode;
  earthEra: number;
  showClouds: boolean;
  showCityLights: boolean;
  mode: EarthViewMode;
  cameraDistance: number;
  cameraTilt: number;
  sceneTint: string;
  moonDistance: number;
  moonScale: number;
  debrisIntensity: number;
  zoomOffset: number;
  motionEnabled: boolean;
  orreryPlaying?: boolean;
  orrerySpeed?: number;
  orrerySelectedPlanet?: OrreryPlanetId;
  fallbackImage: string;
  fallbackAlt: string;
  onEarthReady?: () => void;
  onOrreryReady?: () => void;
}) {
  const [webglLost, setWebglLost] = useState(false);

  if (webglLost) {
    return (
      <div className="relative w-full h-full bg-[#0A0A0A]">
        <Image
          src={fallbackImage}
          alt={fallbackAlt}
          fill
          loading="eager"
          sizes="100vw"
          className="object-cover opacity-70"
        />
      </div>
    );
  }

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [1.06, 0.24, 5.45], fov: 38, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          setWebglLost(true);
        });
        gl.domElement.addEventListener('webglcontextrestored', () => {
          setWebglLost(false);
        });
      }}
    >
      <TimeMachineSceneContent
        stageMode={stageMode}
        earthEra={earthEra}
        showClouds={showClouds}
        showCityLights={showCityLights}
        mode={mode}
        cameraDistance={cameraDistance}
        cameraTilt={cameraTilt}
        sceneTint={sceneTint}
        moonDistance={moonDistance}
        moonScale={moonScale}
        debrisIntensity={debrisIntensity}
        zoomOffset={zoomOffset}
        motionEnabled={motionEnabled}
        orreryPlaying={orreryPlaying}
        orrerySpeed={orrerySpeed}
        orrerySelectedPlanet={orrerySelectedPlanet}
        onEarthReady={onEarthReady}
        onOrreryReady={onOrreryReady}
      />
    </Canvas>
  );
}
