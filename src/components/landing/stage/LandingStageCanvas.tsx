'use client';

import React, { useRef, useEffect, useMemo, useState, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ModelErrorBoundary } from '@/components/canvas/ModelErrorBoundary';
import { useAppStore } from '@/stores/useAppStore';
import {
  HERO_SPECIMENS,
  PEDESTAL_SPECIMENS,
  ERA_STAGE_COLORS,
  STAGE_CANONICAL_CAMERA,
  STAGE_CANONICAL_FOV,
  stageStateRef,
  useStageStore,
  type LightingPreset,
  type StageChapter,
} from './stageStore';
import { useThreeTimer } from './useThreeTimer';
import { sampleStagePerf, publishPausedStagePerf, recordWebglContextEvent } from './stagePerf';
import { GalleryParticles } from './GalleryParticles';
import { MuseumEnvironment } from './MuseumEnvironment';
import { MuseumStageRig } from './MuseumStageRig';
import { SpecimenModel } from './SpecimenModel';
import { StrataOrbitChapter } from './StrataOrbitChapter';
import { AntikytheraGearTrain } from './AntikytheraGearTrain';
import { OrreryStageChapter } from './OrreryStageChapter';

const HERO_DESKTOP_CORRIDOR = { ndcXMin: -0.02, ndcXMax: 0.66, ndcYMin: -0.04, ndcYMax: 0.64 };
const HERO_MOBILE_CORRIDOR = { ndcXMin: -0.68, ndcXMax: 0.68, ndcYMin: 0.24, ndcYMax: 0.72 };

const PEDESTAL_DESKTOP_CORRIDOR = { ndcXMin: -0.68, ndcXMax: 0.68, ndcYMin: -0.44, ndcYMax: 0.68 };
const PEDESTAL_MOBILE_CORRIDOR = { ndcXMin: -0.76, ndcXMax: 0.76, ndcYMin: -0.44, ndcYMax: 0.68 };

const LIGHT_PRESETS: Record<
  LightingPreset,
  {
    keyPos: [number, number, number];
    keyColor: string;
    keyIntensity: number;
    rimPos: [number, number, number];
    rimColor: string;
    rimIntensity: number;
    accentIntensity: number;
  }
> = {
  rembrandt: {
    keyPos: [4.2, 4.9, 4.4],
    keyColor: '#FFF1D6',
    keyIntensity: 68,
    rimPos: [-4.6, 2.2, -3.5],
    rimColor: '#9FB8D4',
    rimIntensity: 2.35,
    accentIntensity: 10,
  },
  raking: {
    keyPos: [6.0, 0.8, 1.4],
    keyColor: '#FFE5B4',
    keyIntensity: 96,
    rimPos: [-5.2, 1.2, -1.5],
    rimColor: '#8CA8C8',
    rimIntensity: 1.4,
    accentIntensity: 5,
  },
  overhead: {
    keyPos: [0.3, 6.2, 2.0],
    keyColor: '#FFF8EA',
    keyIntensity: 84,
    rimPos: [0, -3.0, -3.2],
    rimColor: '#C9C3B8',
    rimIntensity: 1.3,
    accentIntensity: 7,
  },
};

function StageDirector({
  wrapperRef,
  onResetTimer,
}: {
  wrapperRef: React.RefObject<HTMLDivElement | null>;
  onResetTimer: React.MutableRefObject<(() => void) | null>;
}) {
  const { gl, camera, invalidate } = useThree();
  const { step, reset } = useThreeTimer();

  const keyLightRef = useRef<THREE.SpotLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const accentLightRef = useRef<THREE.PointLight>(null);
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const lastResetNonceRef = useRef(stageStateRef.resetOrbitNonce);
  const lastChapterRef = useRef<StageChapter>('none');
  const lastOrbitStateRef = useRef(false);
  const heroSettleRef = useRef(0);

  const tmpVec = useMemo(() => new THREE.Vector3(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  const activeChapter = useStageStore((s) => s.activeChapter);
  const heroSpecimenId = useStageStore((s) => s.heroSpecimenId);
  const pedestalSpecimenId = useStageStore((s) => s.pedestalSpecimenId);
  const materialMode = useStageStore((s) => s.materialMode);
  const lightingPreset = useStageStore((s) => s.lightingPreset);
  const orbitTarget = useStageStore((s) => s.orbitTarget);
  const strataEraIndex = useStageStore((s) => s.strataEraIndex);
  const corrosionYears = useStageStore((s) => s.corrosionYears);
  const gearExploded = useStageStore((s) => s.gearExploded);
  const pedestalZoom = useStageStore((s) => s.pedestalZoom);
  const orreryPlaying = useStageStore((s) => s.orreryPlaying);
  const orrerySpeed = useStageStore((s) => s.orrerySpeed);
  const orrerySelectedPlanet = useStageStore((s) => s.orrerySelectedPlanet);
  const stageVisible = useStageStore((s) => s.stageVisible);
  const stageInteractive = useStageStore((s) => s.stageInteractive);
  const stageMotionEnabled = useStageStore((s) => s.stageMotionEnabled);
  const webglHealthy = useStageStore((s) => s.webglHealthy);

  useEffect(() => {
    onResetTimer.current = reset;
    return () => {
      onResetTimer.current = null;
    };
  }, [reset, onResetTimer]);

  // Trigger an on-demand render for every interactive UI change when reduced-motion uses frameloop='demand'
  useEffect(() => {
    invalidate();
  }, [
    activeChapter,
    heroSpecimenId,
    pedestalSpecimenId,
    materialMode,
    lightingPreset,
    orbitTarget,
    strataEraIndex,
    corrosionYears,
    gearExploded,
    pedestalZoom,
    orreryPlaying,
    orrerySpeed,
    orrerySelectedPlanet,
    stageVisible,
    invalidate,
  ]);

  useFrame(() => {
    const { dt, elapsed } = step();
    stageStateRef.timeDt = dt;
    stageStateRef.timeElapsed = elapsed;

    // Live synchronous slot rect measurement + GPU clip-path sync (eliminates scroll-lag seam bleed)
    const el = wrapperRef.current;
    const ch = stageStateRef.activeChapter;
    if (el) {
      if (ch === 'none' || !stageVisible) {
        el.style.visibility = 'hidden';
        if (camera instanceof THREE.PerspectiveCamera && camera.view?.enabled) {
          camera.clearViewOffset();
          camera.updateProjectionMatrix();
        }
      } else {
        const slotEl = stageStateRef.slotElements[ch];
        const liveRect = slotEl ? slotEl.getBoundingClientRect() : null;
        const rect = liveRect
          ? {
              top: liveRect.top,
              left: liveRect.left,
              right: liveRect.right,
              bottom: liveRect.bottom,
              width: liveRect.width,
              height: liveRect.height,
              visible:
                Math.max(0, Math.min(liveRect.bottom, window.innerHeight) - Math.max(liveRect.top, 0)) > 16 &&
                liveRect.width > 1 &&
                liveRect.height > 1,
            }
          : stageStateRef.slots[ch];

        if (liveRect) {
          stageStateRef.slots[ch] = rect;
        }

        if (rect && rect.visible && rect.width > 1 && rect.height > 1) {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const top = Math.max(0, rect.top);
          const left = Math.max(0, rect.left);
          const right = Math.max(0, vw - rect.right);
          const bottom = Math.max(0, vh - rect.bottom);
          el.style.visibility = 'visible';
          el.style.clipPath = `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px)`;

          // Map the undistorted perspective frustum directly into the active aperture rect
          if (camera instanceof THREE.PerspectiveCamera) {
            const fullW = Math.max(1, rect.width);
            const fullH = Math.max(1, rect.height);
            camera.aspect = fullW / fullH;
            camera.setViewOffset(fullW, fullH, -rect.left, -rect.top, vw, vh);
            camera.updateProjectionMatrix();
          }
        } else {
          el.style.visibility = 'hidden';
          if (camera instanceof THREE.PerspectiveCamera && camera.view?.enabled) {
            camera.clearViewOffset();
            camera.updateProjectionMatrix();
          }
        }
      }
    }

    // Snap camera cleanly on chapter transitions (prevents stale depth/resize mismatch)
    const chapterChanged = lastChapterRef.current !== activeChapter;
    if (chapterChanged) {
      lastChapterRef.current = activeChapter;
      if (activeChapter !== 'none') {
        const [cx, cy, cz] = STAGE_CANONICAL_CAMERA[activeChapter];
        camera.position.set(cx, cy, cz);
        camera.lookAt(0, 0, 0);
        if (activeChapter === 'hero') heroSettleRef.current = stageMotionEnabled ? 0.35 : 1;
        if (activeChapter === 'antikythera') {
          stageStateRef.orbitPivot = [0, 0.08, 0];
        } else if (activeChapter === 'strata') {
          stageStateRef.orbitPivot = [0, 0, 0];
        } else if (activeChapter === 'orrery') {
          stageStateRef.orbitPivot = [0, -0.04, 0];
        }
      }
    }

    // Sync OrbitControls target strictly to the active specimen pivot on orbit entry
    const enteringOrbit = stageInteractive && !lastOrbitStateRef.current;
    lastOrbitStateRef.current = stageInteractive;
    if (enteringOrbit && controlsRef.current) {
      const [px, py, pz] = stageStateRef.orbitPivot;
      controlsRef.current.target.set(px, py, pz);
      if (activeChapter === 'antikythera') {
        const [cx, cy, cz] = STAGE_CANONICAL_CAMERA.antikythera;
        camera.position.set(
          gearExploded ? 1.55 : cx + 0.55,
          gearExploded ? 0.72 : cy + 0.25,
          gearExploded ? 4.2 : cz
        );
      }
      controlsRef.current.update();
    }

    // Reset OrbitControls when requested (chapter-aware canonical position)
    if (lastResetNonceRef.current !== stageStateRef.resetOrbitNonce) {
      lastResetNonceRef.current = stageStateRef.resetOrbitNonce;
      const canon =
        activeChapter !== 'none' ? STAGE_CANONICAL_CAMERA[activeChapter] : STAGE_CANONICAL_CAMERA.hero;
      const [px, py, pz] = stageStateRef.orbitPivot;
      camera.position.set(
        activeChapter === 'antikythera' && gearExploded ? 1.55 : canon[0],
        activeChapter === 'antikythera' && gearExploded ? 0.72 : canon[1],
        canon[2]
      );
      if (controlsRef.current) {
        controlsRef.current.target.set(px, py, pz);
        controlsRef.current.update();
      } else {
        camera.lookAt(px, py, pz);
      }
    }

    // Smooth chapter camera choreography (skipped while user actively orbits)
    const k = chapterChanged ? 1 : Math.min(1, dt * 3.8);
    if (!stageInteractive) {
      let targetCamX = 0;
      let targetCamY = 0.2;
      let targetCamZ = 4.9;

      if (activeChapter === 'hero') {
        const [cx, cy, cz] = STAGE_CANONICAL_CAMERA.hero;
        if (stageMotionEnabled) {
          heroSettleRef.current = Math.min(1, heroSettleRef.current + dt / 1.15);
        } else {
          heroSettleRef.current = 1;
        }
        const easedSettle = 1 - Math.pow(1 - heroSettleRef.current, 4);
        const approachOffsetZ = (1 - easedSettle) * 0.85;
        const approachOffsetY = (1 - easedSettle) * 0.16;
        const approachOffsetX = (1 - easedSettle) * 0.14;

        targetCamX = cx + approachOffsetX;
        targetCamZ = cz + approachOffsetZ - stageStateRef.heroProgress * 0.45;
        targetCamY = cy + approachOffsetY - stageStateRef.heroProgress * 0.10;
      } else if (activeChapter === 'strata') {
        const [cx, cy, cz] = STAGE_CANONICAL_CAMERA.strata;
        const p = stageStateRef.strataProgress;
        targetCamX = cx + Math.sin(p * Math.PI * 0.8) * 0.45;
        targetCamY = cy - p * 0.18;
        targetCamZ = cz - p * 0.22;
      } else if (activeChapter === 'pedestal') {
        const [cx, cy, cz] = STAGE_CANONICAL_CAMERA.pedestal;
        targetCamX = cx;
        targetCamY = cy;
        targetCamZ = cz * pedestalZoom;
      } else if (activeChapter === 'antikythera') {
        const [cx, cy, cz] = STAGE_CANONICAL_CAMERA.antikythera;
        targetCamX = gearExploded ? 1.55 : cx;
        targetCamY = gearExploded ? 0.68 : cy;
        targetCamZ = gearExploded ? 4.25 : cz;
      } else if (activeChapter === 'orrery') {
        const [cx, cy, cz] = STAGE_CANONICAL_CAMERA.orrery;
        const p = stageStateRef.orreryProgress;
        targetCamX = cx + Math.sin(p * Math.PI * 0.9 - 0.35) * 0.55;
        targetCamY = cy + (0.5 - p) * 0.34;
        targetCamZ = cz - Math.sin(p * Math.PI) * 0.25;
      }

      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, k);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, k);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, k);
      camera.lookAt(0, activeChapter === 'orrery' ? -0.06 : 0, 0);
    } else if (activeChapter === 'pedestal') {
      // Allow UI zoom buttons to adjust distance relative to pivot while OrbitControls is active
      const [px, py, pz] = stageStateRef.orbitPivot;
      tmpVec.set(camera.position.x - px, camera.position.y - py, camera.position.z - pz);
      const currentDist = tmpVec.length();
      const targetDist = STAGE_CANONICAL_CAMERA.pedestal[2] * pedestalZoom;
      if (currentDist > 0.01 && Math.abs(currentDist - targetDist) > 0.01) {
        const nextDist = THREE.MathUtils.lerp(currentDist, targetDist, k);
        tmpVec.setLength(nextDist);
        camera.position.set(px + tmpVec.x, py + tmpVec.y, pz + tmpVec.z);
      }
    }

    // Calibrated museum lighting presets + subtle pointer-swept Rembrandt key angle
    const preset = activeChapter === 'pedestal' ? LIGHT_PRESETS[lightingPreset] : LIGHT_PRESETS.rembrandt;
    const sweepX = stageMotionEnabled ? stageStateRef.pointerX * 1.45 : 0;
    const sweepY = stageMotionEnabled ? -stageStateRef.pointerY * 0.65 : 0;
    if (keyLightRef.current) {
      tmpVec.set(preset.keyPos[0] + sweepX, preset.keyPos[1] + sweepY, preset.keyPos[2]);
      keyLightRef.current.position.lerp(tmpVec, k);
      tmpColor.set(preset.keyColor);
      keyLightRef.current.color.lerp(tmpColor, k);
      keyLightRef.current.intensity = THREE.MathUtils.lerp(keyLightRef.current.intensity, preset.keyIntensity, k);
    }
    if (rimLightRef.current) {
      tmpVec.set(preset.rimPos[0], preset.rimPos[1], preset.rimPos[2]);
      rimLightRef.current.position.lerp(tmpVec, k);
      if (activeChapter === 'strata') {
        tmpColor.set(ERA_STAGE_COLORS[strataEraIndex] ?? preset.rimColor);
        rimLightRef.current.intensity = THREE.MathUtils.lerp(rimLightRef.current.intensity, 2.8, k);
      } else {
        tmpColor.set(preset.rimColor);
        rimLightRef.current.intensity = THREE.MathUtils.lerp(rimLightRef.current.intensity, preset.rimIntensity, k);
      }
      rimLightRef.current.color.lerp(tmpColor, k);
    }
    if (accentLightRef.current) {
      accentLightRef.current.intensity = THREE.MathUtils.lerp(
        accentLightRef.current.intensity,
        activeChapter === 'strata' ? 5 : preset.accentIntensity,
        k
      );
    }

    // Real runtime performance telemetry — guard with live ref so queued frames never overwrite paused 'none' state
    const liveChapter = stageStateRef.activeChapter;
    if (liveChapter === 'none' || !stageVisible) {
      reset();
      publishPausedStagePerf('none');
      return;
    }

    sampleStagePerf(gl, dt, {
      activeChapter: liveChapter,
      stageVisible,
      stageInteractive,
      stageMotionEnabled,
      webglHealthy,
    });
  });

  return (
    <>
      <ambientLight intensity={activeChapter === 'orrery' ? 0.38 : 0.22} color="#e8dfd1" />
      <hemisphereLight args={['#fff1d6', '#1e1916', activeChapter === 'orrery' ? 0.72 : 0.45]} />
      <spotLight
        ref={keyLightRef}
        position={[4.2, 4.8, 4.4]}
        angle={0.44}
        penumbra={0.85}
        intensity={78}
        color="#FFF0D1"
        distance={20}
      />
      <directionalLight
        ref={rimLightRef}
        position={[-4.5, 2.0, -3.5]}
        intensity={2.0}
        color="#9FB8D4"
      />
      {activeChapter === 'orrery' && (
        <directionalLight position={[-3.8, 1.5, 3.8]} intensity={0.85} color="#A6BEDC" />
      )}
      <pointLight
        ref={accentLightRef}
        position={[2.2, -1.6, 2.4]}
        intensity={9}
        color="#FFD400"
        distance={7}
      />

      {stageInteractive && (
        <OrbitControls
          ref={controlsRef}
          enableZoom={false}
          enablePan={false}
          enableDamping
          dampingFactor={0.055}
          minPolarAngle={activeChapter === 'orrery' ? 0.14 : 0}
          maxPolarAngle={activeChapter === 'orrery' ? Math.PI * 0.56 : Math.PI}
        />
      )}
    </>
  );
}

function ActiveChapterScene({ isMobile }: { isMobile: boolean }) {
  const activeChapter = useStageStore((s) => s.activeChapter);
  const heroSpecimenId = useStageStore((s) => s.heroSpecimenId);
  const pedestalSpecimenId = useStageStore((s) => s.pedestalSpecimenId);
  const materialMode = useStageStore((s) => s.materialMode);
  const orbitTarget = useStageStore((s) => s.orbitTarget);
  const motionEnabled = useStageStore((s) => s.stageMotionEnabled);

  const setHeroModelReady = useStageStore((s) => s.setHeroModelReady);
  const setPedestalModelReady = useStageStore((s) => s.setPedestalModelReady);
  const markModelFailed = useStageStore((s) => s.markModelFailed);

  const perfMode = useAppStore((s) => s.performanceMode);
  const particleCount = !motionEnabled ? 0 : isMobile || perfMode === 'performance' ? 80 : 220;

  const heroSpec =
    HERO_SPECIMENS.find((s) => s.id === heroSpecimenId) || HERO_SPECIMENS[0];
  const pedestalSpec = PEDESTAL_SPECIMENS[pedestalSpecimenId];

  return (
    <>
      <MuseumEnvironment />
      <MuseumStageRig isMobile={isMobile} />
      <GalleryParticles count={particleCount} />

      {activeChapter === 'hero' && (
        <ModelErrorBoundary
          resetKey={heroSpec.id}
          fallback={null}
        >
          <Suspense fallback={null}>
            <SpecimenErrorTrap onError={() => markModelFailed(heroSpec.id, true)}>
              <SpecimenModel
                key={`hero-${heroSpec.id}`}
                chapter="hero"
                url={heroSpec.modelUrl}
                canonicalCameraPos={STAGE_CANONICAL_CAMERA.hero}
                canonicalFov={STAGE_CANONICAL_FOV}
                initialRotation={heroSpec.initialRotation}
                fitFactor={heroSpec.fitFactor}
                materialMode="patina"
                upgradeUnlitForLighting={false}
                corridorDesktop={HERO_DESKTOP_CORRIDOR}
                corridorMobile={HERO_MOBILE_CORRIDOR}
                orbitActive={orbitTarget === 'hero'}
                motionEnabled={motionEnabled}
                onReady={() => setHeroModelReady(true)}
              />
            </SpecimenErrorTrap>
          </Suspense>
        </ModelErrorBoundary>
      )}

      {activeChapter === 'strata' && <StrataOrbitChapter />}

      {activeChapter === 'pedestal' && (
        <ModelErrorBoundary
          resetKey={pedestalSpec.id}
          fallback={null}
        >
          <Suspense fallback={null}>
            <SpecimenErrorTrap onError={() => markModelFailed(pedestalSpec.id, true)}>
              <SpecimenModel
                key={`pedestal-${pedestalSpec.id}`}
                chapter="pedestal"
                url={pedestalSpec.modelUrl}
                canonicalCameraPos={STAGE_CANONICAL_CAMERA.pedestal}
                canonicalFov={STAGE_CANONICAL_FOV}
                initialRotation={pedestalSpec.initialRotation}
                fitFactor={pedestalSpec.fitFactor}
                materialMode={materialMode}
                upgradeUnlitForLighting={true}
                corridorDesktop={PEDESTAL_DESKTOP_CORRIDOR}
                corridorMobile={PEDESTAL_MOBILE_CORRIDOR}
                orbitActive={orbitTarget === 'pedestal'}
                motionEnabled={motionEnabled}
                onReady={() => setPedestalModelReady(true)}
              />
            </SpecimenErrorTrap>
          </Suspense>
        </ModelErrorBoundary>
      )}

      {activeChapter === 'antikythera' && <AntikytheraGearTrain />}

      {activeChapter === 'orrery' && (
        <ModelErrorBoundary resetKey="orrery-stage" fallback={null}>
          <Suspense fallback={null}>
            <SpecimenErrorTrap onError={() => markModelFailed('orrery', true)}>
              <OrreryStageChapter />
            </SpecimenErrorTrap>
          </Suspense>
        </ModelErrorBoundary>
      )}
    </>
  );
}

class SpecimenErrorTrap extends React.Component<
  { children: React.ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function LandingStageCanvas() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const resetTimerRef = useRef<(() => void) | null>(null);
  const contextCleanupRef = useRef<(() => void) | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [showPerfHud, setShowPerfHud] = useState(false);
  const [hudText, setHudText] = useState('');

  const stageVisible = useStageStore((s) => s.stageVisible);
  const stageInteractive = useStageStore((s) => s.stageInteractive);
  const activeChapter = useStageStore((s) => s.activeChapter);
  const orbitTarget = useStageStore((s) => s.orbitTarget);
  const stageMotionEnabled = useStageStore((s) => s.stageMotionEnabled);
  const webglHealthy = useStageStore((s) => s.webglHealthy);
  const setWebglStatus = useStageStore((s) => s.setWebglStatus);
  const perfMode = useAppStore((s) => s.performanceMode);
  const canOrbitPointer = stageInteractive && orbitTarget !== 'none' && orbitTarget === activeChapter;

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 768);
    const onVisibility = () => {
      const hidden = document.hidden;
      setTabHidden(hidden);
      resetTimerRef.current?.();
      if (hidden) publishPausedStagePerf('hidden');
    };
    checkViewport();
    setShowPerfHud(new URLSearchParams(window.location.search).get('perf') === '1');
    const raf = window.requestAnimationFrame(() => setMounted(true));
    window.addEventListener('resize', checkViewport, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', checkViewport);
      document.removeEventListener('visibilitychange', onVisibility);
      contextCleanupRef.current?.();
    };
  }, []);

  // Publish paused 'none' state immediately when canvas hides offscreen
  useEffect(() => {
    if (!stageVisible) {
      resetTimerRef.current?.();
      publishPausedStagePerf('none');
    }
  }, [stageVisible]);

  // Optional ?perf=1 diagnostic overlay
  useEffect(() => {
    if (!showPerfHud) return;
    const id = window.setInterval(() => {
      const p = window.__MUSEO_STAGE_PERF__;
      if (p) {
        setHudText(
          p.activeChapter === 'none'
            ? `PAUSED | 0% GPU | ${p.drawCalls} dc | ${p.geometries} geo | ${p.textures} tex | none`
            : `${p.fps.toFixed(0)} FPS | ${p.frameTimeMs.toFixed(1)}ms | ${p.drawCalls} dc | ${p.geometries} geo | ${p.textures} tex | ${p.activeChapter}`
        );
      }
    }, 450);
    return () => window.clearInterval(id);
  }, [showPerfHud]);

  const frameloop: 'always' | 'demand' | 'never' =
    !mounted || !webglHealthy || !stageVisible || tabHidden
      ? 'never'
      : !stageMotionEnabled
      ? 'demand'
      : 'always';

  const maxDpr = isMobile || perfMode === 'performance' ? 1.25 : 1.5;

  if (!mounted || !webglHealthy) {
    return null;
  }

  return (
    <>
      <div
        ref={wrapperRef}
        data-stage-canvas="persistent"
        aria-hidden={!canOrbitPointer}
        className={`fixed inset-0 ${
          canOrbitPointer
            ? 'z-[15] pointer-events-auto cursor-grab active:cursor-grabbing'
            : 'z-[5] pointer-events-none'
        }`}
        style={{
          touchAction: canOrbitPointer ? 'none' : 'pan-y',
          visibility: stageVisible ? 'visible' : 'hidden',
        }}
      >
        <ModelErrorBoundary
          fallback={null}
          resetKey="landing-stage-canvas"
        >
          <Canvas
            frameloop={frameloop}
            dpr={[1, maxDpr]}
            camera={{ position: [0, 0.2, 4.9], fov: 38, near: 0.1, far: 40 }}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.12,
            }}
            onCreated={({ gl }) => {
              contextCleanupRef.current?.();
              const canvas = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                resetTimerRef.current?.();
                recordWebglContextEvent('lost');
                publishPausedStagePerf('lost');
                setWebglStatus(false, true);
              };
              const onRestored = () => {
                resetTimerRef.current?.();
                recordWebglContextEvent('restored');
                setWebglStatus(true, false);
              };
              canvas.addEventListener('webglcontextlost', onLost, false);
              canvas.addEventListener('webglcontextrestored', onRestored, false);
              contextCleanupRef.current = () => {
                canvas.removeEventListener('webglcontextlost', onLost, false);
                canvas.removeEventListener('webglcontextrestored', onRestored, false);
              };
            }}
          >
            <StageDirector wrapperRef={wrapperRef} onResetTimer={resetTimerRef} />
            <ActiveChapterScene isMobile={isMobile} />
          </Canvas>
        </ModelErrorBoundary>
      </div>

      {showPerfHud && hudText && (
        <div
          aria-hidden="true"
          className="fixed top-[78px] left-5 z-[80] bg-[#0A0A0A]/92 text-[#FFD400] border border-[#FFD400]/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider tabular-nums pointer-events-none"
        >
          {hudText}
        </div>
      )}
    </>
  );
}
