'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  buildExplorer3DRig,
  buildVintageJeep3DRig,
  createStudioEnvScene,
} from './explorer3DBuilder';
import { createExplorerTextures } from './explorerTextures';
import type {
  CompanionState,
  EntranceType,
  FacialExpression,
  GestureType,
  Viseme,
} from './explorerTypes';
import {
  clamp,
  damp,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  EXPRESSION_CONFIGS,
} from './explorerExpressions';

export interface Explorer25DStageProps {
  state: CompanionState;
  entranceType: EntranceType;
  expression: FacialExpression;
  gesture: GestureType;
  isSpeakingAudio: boolean;
  isSpeechTextPulse: boolean;
  lipSyncPulse: number;
  pointerEnabled: boolean;
  reducedMotion: boolean;
  wideStage?: boolean;
  className?: string;
  onArrivalComplete: () => void;
  onGoodbyeComplete: () => void;
}

const VISEME_SEQ: Viseme[] = [
  'small',
  'open',
  'wide',
  'small',
  'round',
  'teeth',
  'open',
  'rest',
];

function getExprPose(expr: FacialExpression) {
  switch (expr) {
    case 'happy':
      return { browLY: 0.018, browRY: 0.018, browLZ: 0.14, browRZ: -0.14, smile: 1.0, squint: 0.35, cheek: 0.65, headZ: 0.06, spineX: -0.02 };
    case 'curious':
      return { browLY: 0.042, browRY: 0.0, browLZ: 0.24, browRZ: -0.06, smile: 0.45, squint: 0, cheek: 0.28, headZ: -0.16, spineX: 0.08 };
    case 'thinking':
      return { browLY: 0.012, browRY: 0.032, browLZ: -0.18, browRZ: 0.22, smile: 0.0, squint: 0.08, cheek: 0.2, headZ: 0.12, spineX: 0.04 };
    case 'surprised':
      return { browLY: 0.065, browRY: 0.065, browLZ: 0.18, browRZ: -0.18, smile: 0.0, squint: 0, cheek: 0.42, headZ: 0, spineX: -0.09 };
    case 'explaining':
      return { browLY: 0.022, browRY: 0.026, browLZ: 0.1, browRZ: -0.14, smile: 0.78, squint: 0.1, cheek: 0.38, headZ: -0.05, spineX: 0.06 };
    case 'laughing':
      return { browLY: 0.038, browRY: 0.038, browLZ: 0.2, browRZ: -0.2, smile: 1.0, squint: 1, cheek: 0.9, headZ: 0.1, spineX: -0.1 };
    case 'listening':
      return { browLY: 0.028, browRY: 0.028, browLZ: 0.12, browRZ: -0.12, smile: 0.52, squint: 0, cheek: 0.36, headZ: -0.14, spineX: 0.07 };
    case 'confused':
      return { browLY: -0.01, browRY: 0.032, browLZ: -0.28, browRZ: 0.16, smile: -0.25, squint: 0.05, cheek: 0.2, headZ: 0.18, spineX: 0.02 };
    case 'excited':
      return { browLY: 0.05, browRY: 0.05, browLZ: 0.18, browRZ: -0.18, smile: 1.0, squint: 0.22, cheek: 0.78, headZ: -0.04, spineX: -0.04 };
    case 'encouraging':
      return { browLY: 0.026, browRY: 0.026, browLZ: 0.14, browRZ: -0.14, smile: 0.95, squint: 0.3, cheek: 0.55, headZ: -0.06, spineX: 0.04 };
    case 'goodbye':
      return { browLY: 0.024, browRY: 0.024, browLZ: 0.12, browRZ: -0.12, smile: 0.92, squint: 0.42, cheek: 0.62, headZ: 0.06, spineX: -0.02 };
    default:
      return { browLY: 0.0, browRY: 0.0, browLZ: 0.0, browRZ: 0.0, smile: 0.7, squint: 0.12, cheek: 0.3, headZ: 0, spineX: 0 };
  }
}

/**
 * V4 Cinema-Grade 2.5D Stylized Three.js Character Stage.
 * Features:
 * - Real PCFShadowMap self-shadowing across hat/face/jacket/ground + subsurface wrap + rim shader
 * - Multi-joint Spine/Pelvis/Chest/Clavicle/Shoulder/Elbow/Wrist/5-Finger/Ankle animation
 * - Damped secondary spring physics for hat lag, satchel, vintage Leica camera & rope wave
 * - Contrapposto idle weight-shifts, saccadic eye darts, natural rapid blink + Duchenne lower-lid smile
 * - Autonomous personality vignettes (Leica photo snap + lens flash, magnifying inspect, hat tip, glasses nudge)
 */
export function Explorer25DStage({
  state,
  entranceType,
  expression,
  gesture,
  isSpeakingAudio,
  isSpeechTextPulse,
  lipSyncPulse,
  pointerEnabled,
  reducedMotion,
  wideStage = false,
  className = '',
  onArrivalComplete,
  onGoodbyeComplete,
}: Explorer25DStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    state,
    entranceType,
    expression,
    gesture,
    isSpeakingAudio,
    isSpeechTextPulse,
    lipSyncPulse,
    pointerEnabled,
    reducedMotion,
    wideStage,
    onArrivalComplete,
    onGoodbyeComplete,
  });
  propsRef.current = {
    state,
    entranceType,
    expression,
    gesture,
    isSpeakingAudio,
    isSpeechTextPulse,
    lipSyncPulse,
    pointerEnabled,
    reducedMotion,
    wideStage,
    onArrivalComplete,
    onGoodbyeComplete,
  };

  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const touchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!propsRef.current.pointerEnabled || propsRef.current.reducedMotion) return;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const homeFrac = propsRef.current.wideStage ? 0.68 : 0.5;
      const cx = rect.left + rect.width * homeFrac;
      const cy = rect.top + rect.height * 0.35;
      const dx = (e.clientX - cx) / Math.max(200, window.innerWidth * 0.36);
      const dy = (e.clientY - cy) / Math.max(160, window.innerHeight * 0.34);
      pointerTargetRef.current.x = clamp(dx, -1, 1);
      pointerTargetRef.current.y = clamp(dy, -1, 1);

      if (e.pointerType === 'touch') {
        if (touchTimerRef.current !== null) window.clearTimeout(touchTimerRef.current);
        touchTimerRef.current = window.setTimeout(() => {
          pointerTargetRef.current.x = 0;
          pointerTargetRef.current.y = 0;
        }, 2000);
      }
    };
    const onLeave = () => {
      pointerTargetRef.current.x = 0;
      pointerTargetRef.current.y = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      if (touchTimerRef.current !== null) window.clearTimeout(touchTimerRef.current);
    };
  }, []);

  const phaseRef = useRef(0);
  const arrivalDoneRef = useRef(false);
  const goodbyeDoneRef = useRef(false);
  const prevStateRef = useRef(state);
  const prevEntRef = useRef(entranceType);

  useEffect(() => {
    if (prevStateRef.current !== state || prevEntRef.current !== entranceType) {
      phaseRef.current = 0;
      if (state === 'ARRIVING') arrivalDoneRef.current = false;
      if (state === 'GOODBYE') goodbyeDoneRef.current = false;
      prevStateRef.current = state;
      prevEntRef.current = entranceType;
    }
  }, [state, entranceType]);

  // Mount WebGL renderer strictly while active (0 extra contexts when HIDDEN!)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || state === 'HIDDEN') return;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 40);
    camera.position.set(0, 1.32, 6.2);
    camera.lookAt(0, 1.05, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'default',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0x000000, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const studioEnv = createStudioEnvScene();
    const envTex = pmrem.fromScene(studioEnv, 0.025).texture;
    studioEnv.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        (c as THREE.Mesh).geometry.dispose();
        const m = (c as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
        else m.dispose();
      }
    });
    scene.environment = envTex;
    scene.environmentIntensity = 0.62;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.pointerEvents = 'none';
    container.appendChild(canvas);

    // ── Studio Film Look-Dev Lighting (2048 Key + Cool Fill + Golden Rim + Warm Chin Bounce) ──
    const hemi = new THREE.HemisphereLight('#FFF3DA', '#483929', 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFEACC', 1.92);
    keyLight.position.set(-2.5, 4.7, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 14.0;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -0.4;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 2.6;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#BDD8F8', 0.62);
    fillLight.position.set(3.2, 2.0, 2.6);
    scene.add(fillLight);

    const bounceLight = new THREE.DirectionalLight('#FFD9A8', 0.42);
    bounceLight.position.set(0.2, -1.6, 2.8);
    scene.add(bounceLight);

    const rimLight = new THREE.DirectionalLight('#FFD26C', 1.62);
    rimLight.position.set(1.6, 3.2, -3.5);
    scene.add(rimLight);

    // Transparent shadow-catcher floor plane so cast shadows sit smoothly over webpage!
    const shadowCatcherGeo = new THREE.PlaneGeometry(10, 6);
    const shadowCatcherMat = new THREE.ShadowMaterial({ opacity: 0.34 });
    const shadowCatcher = new THREE.Mesh(shadowCatcherGeo, shadowCatcherMat);
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0.002;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    const textures = createExplorerTextures();
    const rig = buildExplorer3DRig(textures);
    scene.add(rig.root);

    const jeep = buildVintageJeep3DRig(textures);
    jeep.group.visible = false;
    scene.add(jeep.group);

    // Segmented dynamic 3D rope (allows natural pendulum & whip wave!)
    const ropeSegCount = 12;
    const ropeGroup = new THREE.Group();
    const ropeSegGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.42, 10);
    const ropeMat = new THREE.MeshStandardMaterial({ color: '#BC965A', roughness: 0.9 });
    const ropeSegs: THREE.Mesh[] = [];
    for (let i = 0; i < ropeSegCount; i++) {
      const m = new THREE.Mesh(ropeSegGeo, ropeMat);
      m.position.y = 2.2 - i * 0.4;
      m.castShadow = true;
      ropeGroup.add(m);
      ropeSegs.push(m);
    }
    const ropeKnot = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), ropeMat);
    ropeKnot.position.y = -2.45;
    ropeGroup.add(ropeKnot);
    ropeGroup.visible = false;
    scene.add(ropeGroup);

    // 3D Warm Dust Puff + Sparkle Pool
    const dustGeo = new THREE.SphereGeometry(0.088, 10, 8);
    const dustPool: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      life: number;
      maxLife: number;
      vx: number;
      vy: number;
    }> = [];
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? '#FFD400' : i % 2 === 0 ? '#E4D4B0' : '#F4EAD2',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const m = new THREE.Mesh(dustGeo, mat);
      m.visible = false;
      scene.add(m);
      dustPool.push({ mesh: m, mat, life: 99, maxLife: 0.6, vx: 0, vy: 0 });
    }
    let dustIdx = 0;
    const spawnDust = (x: number, y: number, z: number, count: number, vxBase = 0) => {
      for (let i = 0; i < count; i++) {
        const pt = dustPool[dustIdx % dustPool.length]!;
        dustIdx++;
        pt.mesh.position.set(
          x + (Math.random() - 0.5) * 0.36,
          y + Math.random() * 0.08,
          z + (Math.random() - 0.5) * 0.22
        );
        pt.mesh.scale.setScalar(0.55 + Math.random() * 0.8);
        pt.mesh.visible = true;
        pt.mat.opacity = 0.52;
        pt.life = 0;
        pt.maxLife = 0.45 + Math.random() * 0.35;
        pt.vx = vxBase + (Math.random() - 0.5) * 0.65;
        pt.vy = 0.32 + Math.random() * 0.45;
      }
    };

    let contextLost = false;
    const onLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onRestored = () => {
      contextLost = false;
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const resize = () => {
      const w = Math.max(10, container.clientWidth);
      const h = Math.max(10, container.clientHeight);
      camera.aspect = w / h;
      const wide = propsRef.current.wideStage;
      camera.position.z = wide ? 7.15 : 5.8;
      camera.position.y = wide ? 1.28 : 1.22;
      camera.lookAt(wide ? -0.42 : 0, wide ? 1.06 : 1.08, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const timer = new THREE.Timer();
    timer.connect(document);

    const s = {
      px: 0,
      py: 0,
      sacX: 0,
      sacY: 0,
      nextSacAt: 1.6,
      pelvisX: 0,
      pelvisZ: 0,
      pelvisY: 0,
      chestX: 0,
      chestY: 0,
      chestZ: 0,
      headX: 0,
      headY: 0,
      headZ: 0,
      hatY: 0.515,
      hatZ: 0,
      hatVel: 0,
      lastBodyY: 0,
      browLY: 0,
      browRY: 0,
      browLZ: 0,
      browRZ: 0,
      lClav: 0,
      rClav: 0,
      lShZ: -0.22,
      lShX: 0.04,
      lElZ: 0.08,
      lElX: -0.24,
      lWrZ: 0,
      lWrX: 0,
      rShZ: 0.22,
      rShX: 0.04,
      rElZ: -0.08,
      rElX: -0.24,
      rWrZ: 0,
      rWrX: 0,
      lIdx: 0.22,
      lFin: 0.34,
      rIdx: 0.22,
      rFin: 0.34,
      satchelAng: 0,
      satchelVel: 0,
      camAng: 0,
      camVel: 0,
      lastX: 0,
      blinkAmt: 0,
      blinkPhase: -1,
      doubleBlink: false,
      nextBlinkAt: 2.3,
      weightShiftPhase: 0,
      nextShiftAt: 5.5,
      weightDir: 1,
      nextIdleAt: 7.5,
      idleUntil: 0,
      idleStartAt: 0,
      idleGesture: 'none' as GestureType,
      visemeIdx: 0,
      visemeTimer: 0,
      lastPulse: propsRef.current.lipSyncPulse,
      dustTimer: 0,
    };

    let rafId = 0;
    let disposed = false;

    const animate = () => {
      if (disposed || document.hidden || contextLost) return;
      timer.update();
      const dt = Math.min(0.05, Math.max(0.001, timer.getDelta()));
      const elapsed = timer.getElapsed();
      phaseRef.current += dt;
      const st = phaseRef.current;

      const cur = propsRef.current;
      const HOME_X = cur.wideStage ? 0.5 : 0;

      const wantZ = cur.wideStage ? 7.15 : 5.8;
      const wantLookX = cur.wideStage ? -0.42 : 0;
      camera.position.z = damp(camera.position.z, wantZ, 10, dt);
      camera.lookAt(wantLookX, 1.08, 0);

      // Update particles
      for (const pt of dustPool) {
        if (pt.life < pt.maxLife) {
          pt.life += dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          const tNorm = pt.life / pt.maxLife;
          pt.mesh.scale.setScalar(0.65 + tNorm * 1.15);
          pt.mat.opacity = Math.max(0, (1 - tNorm) * 0.5);
          if (pt.life >= pt.maxLife) pt.mesh.visible = false;
        }
      }

      // Frame defaults
      let charX = HOME_X;
      let charY = 0;
      let charZ = 0;
      let charYaw = cur.wideStage ? -0.14 : 0;
      let charScale = 1.0;
      let squashY = 1.0;
      let squashXZ = 1.0;
      let bodyTiltZ = 0;
      let walkPhase = 0;
      let walkAmt = 0;
      let lHipX = 0, lKneeX = 0.04, lAnkX = 0;
      let rHipX = 0, rKneeX = 0.04, rAnkX = 0;
      let showJeep = false;
      let showRope = false;
      let ropeWhip = 0;
      let shadowScale = 1;
      let overrideExpr: FacialExpression | null = null;
      let overrideGesture: GestureType | null = null;
      const showMag = cur.state === 'WATCHING';

      // ─── 1. CINEMATIC 3D ENTRANCES ───
      if (cur.state === 'ARRIVING') {
        if (cur.entranceType === 'jeep') {
          showJeep = true;
          const dur = 4.6;
          const parkX = HOME_X - 1.35;
          if (st < 1.45) {
            const p = easeOutCubic(st / 1.45);
            const jx = parkX + 4.4 * (1 - p);
            const brakeDive = p > 0.72 ? Math.sin(((p - 0.72) / 0.28) * Math.PI) * 0.065 : -0.025 * (1 - p);
            const rumble = Math.sin(st * 24) * (1 - p) * 0.028;
            jeep.group.position.set(jx, 0, -0.32);
            jeep.chassis.position.y = rumble;
            jeep.chassis.rotation.z = brakeDive;
            jeep.wheelSteerLeft.rotation.y = (1 - p) * 0.16;
            jeep.wheelSteerRight.rotation.y = (1 - p) * 0.16;
            jeep.steeringWheel.rotation.z = (1 - p) * 0.45;
            for (const w of jeep.wheels) w.rotation.z += (1 - p) * dt * 16;
            for (const c of jeep.headlightCones) c.visible = true;
            s.dustTimer += dt;
            if (s.dustTimer > 0.065 && p < 0.88) {
              s.dustTimer = 0;
              spawnDust(jx + 0.9, 0.08, -0.1, 2, 0.52);
            }
            charX = jx + 0.14;
            charY = 0.36 + rumble;
            charZ = -0.22;
            charYaw = -Math.PI * 0.32;
            charScale = 0.78;
            lHipX = -1.2; lKneeX = 1.25;
            rHipX = -1.2; rKneeX = 1.25;
            shadowScale = 0;
            overrideExpr = 'excited';
            overrideGesture = 'wave';
          } else if (st < 2.3) {
            const p = (st - 1.45) / 0.85;
            const hop = easeOutCubic(p);
            const arc = Math.sin(p * Math.PI) * 0.74;
            const landImpact = p > 0.86 ? Math.sin(((p - 0.86) / 0.14) * Math.PI) : 0;
            squashY = 1 - landImpact * 0.14;
            squashXZ = 1 + landImpact * 0.1;
            jeep.group.position.set(parkX, 0, -0.32);
            jeep.chassis.position.y = Math.sin(p * Math.PI * 2) * 0.02 * (1 - p);
            jeep.chassis.rotation.z = 0;
            charX = parkX + 0.14 + (HOME_X - (parkX + 0.14)) * hop;
            charY = 0.36 * (1 - hop) + arc;
            charZ = -0.22 * (1 - hop);
            charYaw = -Math.PI * 0.32 * (1 - hop) - 0.14 * hop;
            charScale = 0.78 + 0.22 * hop;
            lHipX = Math.sin(p * Math.PI) * -0.5;
            rHipX = Math.sin(p * Math.PI) * 0.5;
            shadowScale = hop;
            if (p > 0.86 && s.dustTimer >= 0) {
              s.dustTimer = -1;
              spawnDust(HOME_X, 0.05, 0, 5);
            }
            overrideExpr = 'happy';
          } else if (st < 3.45) {
            jeep.group.position.set(parkX, 0, -0.32);
            jeep.chassis.position.y = 0;
            overrideExpr = 'happy';
            overrideGesture = st < 2.8 ? 'tip-hat' : 'wave';
          } else if (st < dur) {
            const p = easeInCubic((st - 3.45) / 1.15);
            const jx = parkX - 4.8 * p;
            jeep.group.position.set(jx, 0, -0.32);
            jeep.chassis.position.y = Math.sin(st * 26) * 0.02;
            jeep.chassis.rotation.z = -p * 0.03;
            for (const w of jeep.wheels) w.rotation.z += p * dt * 18;
            for (const c of jeep.headlightCones) {
              (c.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.2 * (1 - p));
            }
            s.dustTimer += dt;
            if (s.dustTimer > 0.085) {
              s.dustTimer = 0;
              spawnDust(jx + 0.9, 0.08, -0.1, 1, 0.4);
            }
            overrideExpr = 'happy';
            overrideGesture = 'wave';
          } else if (!arrivalDoneRef.current) {
            arrivalDoneRef.current = true;
            cur.onArrivalComplete();
          }
        } else if (cur.entranceType === 'rope') {
          showRope = true;
          const dur = 3.55;
          if (st < 1.38) {
            const p = easeOutCubic(st / 1.38);
            charY = 3.2 * (1 - p);
            ropeGroup.position.set(HOME_X, charY + 3.45, -0.05);
            ropeGroup.rotation.z = 0;
            shadowScale = 0.25 + 0.75 * p;
            const climb = Math.sin(st * 12);
            lHipX = climb * 0.35 - 0.38;
            rHipX = -climb * 0.35 - 0.38;
            lKneeX = 0.68; rKneeX = 0.68;
            overrideExpr = 'excited';
            overrideGesture = 'tip-hat';
          } else if (st < 1.92) {
            const p = (st - 1.38) / 0.54;
            const bounce = Math.sin(p * Math.PI);
            squashY = 1 - bounce * 0.15;
            squashXZ = 1 + bounce * 0.11;
            lKneeX = bounce * 0.42; rKneeX = bounce * 0.42;
            lHipX = -bounce * 0.24; rHipX = -bounce * 0.24;
            ropeWhip = bounce;
            ropeGroup.position.set(HOME_X, 3.45 + easeInCubic(p) * 4.2, -0.05);
            if (p < 0.14) spawnDust(HOME_X, 0.05, 0, 5);
            overrideExpr = 'surprised';
          } else if (st < dur) {
            showRope = false;
            overrideExpr = 'happy';
            overrideGesture = st < 2.7 ? 'adjust-glasses' : 'wave';
          } else if (!arrivalDoneRef.current) {
            arrivalDoneRef.current = true;
            cur.onArrivalComplete();
          }
        } else if (cur.entranceType === 'walking') {
          const dur = 3.15;
          if (st < 1.75) {
            const p = easeOutCubic(st / 1.75);
            charX = HOME_X + 3.25 * (1 - p);
            charYaw = -Math.PI * 0.46;
            walkAmt = 1;
            walkPhase = st * 11.5;
            s.dustTimer += dt;
            if (s.dustTimer > 0.24) {
              s.dustTimer = 0;
              spawnDust(charX + 0.12, 0.05, 0, 1, 0.35);
            }
            overrideExpr = 'happy';
            overrideGesture = 'none';
          } else if (st < 2.08) {
            const p = easeOutCubic((st - 1.75) / 0.33);
            charYaw = -Math.PI * 0.46 * (1 - p) - 0.14 * p;
            overrideExpr = 'happy';
            overrideGesture = 'tip-hat';
          } else if (st < dur) {
            overrideExpr = 'happy';
            overrideGesture = 'wave';
          } else if (!arrivalDoneRef.current) {
            arrivalDoneRef.current = true;
            cur.onArrivalComplete();
          }
        } else if (cur.entranceType === 'rope-swing') {
          showRope = true;
          const dur = 3.45;
          const pivotX = HOME_X - 0.4;
          const pivotY = 4.6;
          const len = 3.2;
          if (st < 1.25) {
            const p = easeInOutCubic(st / 1.25);
            const ang = -0.8 * (1 - p) + Math.sin(p * Math.PI) * 0.18;
            const ex = pivotX - Math.sin(ang) * len;
            const ey = pivotY - Math.cos(ang) * len;
            ropeGroup.position.set((pivotX + ex) * 0.5, (pivotY + ey) * 0.5, -0.05);
            ropeGroup.rotation.z = -ang;
            charX = ex;
            charY = Math.max(0.25, ey - 1.05);
            bodyTiltZ = ang * 0.44;
            lHipX = -0.4; rHipX = 0.25;
            lKneeX = 0.72; rKneeX = 0.45;
            shadowScale = 0.3 + 0.5 * p;
            overrideExpr = 'excited';
            overrideGesture = 'tip-hat';
          } else if (st < 1.92) {
            const p = (st - 1.25) / 0.67;
            const drop = easeOutBack(p);
            charY = Math.max(0, 0.72 * (1 - drop));
            if (p > 0.72) {
              const b = Math.sin(((p - 0.72) / 0.28) * Math.PI);
              squashY = 1 - b * 0.14;
              squashXZ = 1 + b * 0.1;
              if (p < 0.78) spawnDust(HOME_X, 0.05, 0, 5);
            }
            const away = 0.25 + p * 0.8;
            ropeGroup.position.set(pivotX + Math.sin(away) * 1.4, pivotY - 1.1 + p * 2.2, -0.05);
            ropeGroup.rotation.z = -away;
            ropeWhip = Math.sin(p * Math.PI);
            overrideExpr = 'laughing';
          } else if (st < dur) {
            showRope = false;
            overrideExpr = 'happy';
            overrideGesture = st < 2.6 ? 'tip-hat' : 'wave';
          } else if (!arrivalDoneRef.current) {
            arrivalDoneRef.current = true;
            cur.onArrivalComplete();
          }
        }
      }
      // ─── 2. SIGNATURE 3D GOODBYE ───
      else if (cur.state === 'GOODBYE') {
        const dur = 3.55;
        if (st < 0.98) {
          overrideExpr = 'goodbye';
          overrideGesture = 'salute';
        } else if (st < 1.88) {
          overrideExpr = 'happy';
          overrideGesture = 'wave';
        } else if (st < dur) {
          const turnP = easeOutCubic(clamp((st - 1.88) / 0.28, 0, 1));
          const walkP = easeInCubic((st - 1.88) / 1.67);
          charYaw = turnP * (Math.PI * 0.46);
          charX = HOME_X + walkP * 3.45;
          walkAmt = 1;
          walkPhase = st * 12.5;
          s.dustTimer += dt;
          if (s.dustTimer > 0.14) {
            s.dustTimer = 0;
            spawnDust(charX - 0.15, 0.06, 0, 1, -0.35);
          }
          overrideExpr = 'goodbye';
          overrideGesture = 'none';
        } else if (!goodbyeDoneRef.current) {
          goodbyeDoneRef.current = true;
          cur.onGoodbyeComplete();
        }
      }
      // ─── 3. AUTONOMOUS LIVING IDLE VIGNETTES ───
      else if (cur.state === 'IDLE') {
        if (elapsed > s.nextIdleAt) {
          const pool: GestureType[] = [
            'adjust-glasses',
            'tip-hat',
            'photo-snap',
            'inspect-glass',
            'look-around',
            'hand-hip',
          ];
          s.idleGesture = pool[Math.floor(Math.random() * pool.length)] ?? 'none';
          s.idleStartAt = elapsed;
          s.idleUntil = elapsed + (s.idleGesture === 'photo-snap' ? 2.5 : 2.3);
          s.nextIdleAt = elapsed + 7.5 + Math.random() * 5.5;
        }
        if (elapsed > s.idleUntil) s.idleGesture = 'none';

        if (elapsed > s.nextShiftAt) {
          s.weightDir = s.weightDir === 1 ? -1 : 1;
          s.nextShiftAt = elapsed + 4.8 + Math.random() * 4;
        }
      }

      // Apply authentic 8-phase heel-to-toe walk gait when walking!
      if (walkAmt > 0.01) {
        const str = Math.sin(walkPhase);
        const cosStr = Math.cos(walkPhase);
        charY += Math.abs(cosStr) * 0.065 * walkAmt;
        lHipX = str * 0.52 * walkAmt;
        rHipX = -str * 0.52 * walkAmt;
        lKneeX = Math.max(0.06, (-str * 0.45 + 0.25) * walkAmt);
        rKneeX = Math.max(0.06, (str * 0.45 + 0.25) * walkAmt);
        lAnkX = cosStr * 0.28 * walkAmt;
        rAnkX = -cosStr * 0.28 * walkAmt;
      }

      if (showJeep && st < 3.45) {
        for (const c of jeep.headlightCones) {
          (c.material as THREE.MeshBasicMaterial).opacity = 0.2;
        }
      }

      // Apply rope whip wave if any
      if (showRope) {
        ropeSegs.forEach((seg, idx) => {
          const phase = idx * 0.45 - elapsed * 14;
          seg.position.x = ropeWhip * Math.sin(phase) * (idx / ropeSegCount) * 0.22;
        });
      }

      const activeExpr = overrideExpr ?? cur.expression;
      const ePose = getExprPose(activeExpr);
      let activeGesture = overrideGesture ?? cur.gesture;
      if (
        !overrideGesture &&
        cur.state === 'IDLE' &&
        cur.gesture === 'none' &&
        s.idleGesture !== 'none'
      ) {
        activeGesture = s.idleGesture;
      }

      // Saccadic eye micro-darts when idle + smooth pointer pursuit
      if (elapsed > s.nextSacAt) {
        s.sacX = (Math.random() - 0.5) * 0.42;
        s.sacY = (Math.random() - 0.5) * 0.24;
        s.nextSacAt = elapsed + 1.4 + Math.random() * 2.4;
      }
      const isWalking = walkAmt > 0.01;
      const lookAround = activeGesture === 'look-around' ? Math.sin(elapsed * 2.6) * 0.72 : 0;
      const pointerMag = Math.hypot(pointerTargetRef.current.x, pointerTargetRef.current.y);
      const wantPx =
        cur.pointerEnabled && !isWalking && cur.state !== 'GOODBYE'
          ? pointerTargetRef.current.x + (pointerMag < 0.06 ? s.sacX : 0) + lookAround
          : lookAround;
      const wantPy =
        cur.pointerEnabled && !isWalking && cur.state !== 'GOODBYE'
          ? pointerTargetRef.current.y + (pointerMag < 0.06 ? s.sacY : 0)
          : 0;
      s.px = damp(s.px, clamp(wantPx, -1, 1), 11, dt);
      s.py = damp(s.py, clamp(wantPy, -1, 1), 11, dt);

      // Natural blinking (fast snap shut 60ms, soft cushioned open 95ms, occasional double blink!)
      if (ePose.squint < 0.7) {
        if (elapsed >= s.nextBlinkAt && s.blinkPhase < 0) {
          s.blinkPhase = 0;
          s.doubleBlink = Math.random() < 0.25;
        }
        if (s.blinkPhase >= 0) {
          s.blinkPhase += dt;
          const bDur = 0.155;
          if (s.blinkPhase < bDur) {
            const norm = s.blinkPhase / bDur;
            s.blinkAmt = norm < 0.38 ? easeInCubic(norm / 0.38) : 1 - easeOutCubic((norm - 0.38) / 0.62);
          } else if (s.doubleBlink) {
            s.doubleBlink = false;
            s.blinkPhase = -0.04;
            s.blinkAmt = 0;
          } else {
            s.blinkPhase = -1;
            s.blinkAmt = 0;
            s.nextBlinkAt = elapsed + 2.2 + Math.random() * 3.4;
          }
        }
      } else {
        s.blinkAmt = 0;
      }

      // Live audio or bounded text lip sync
      const speakingNow = cur.isSpeakingAudio || cur.isSpeechTextPulse;
      let viseme: Viseme | null = null;
      let speakNod = 0;
      if (speakingNow) {
        if (cur.lipSyncPulse !== s.lastPulse) {
          s.lastPulse = cur.lipSyncPulse;
          s.visemeIdx = (s.visemeIdx + 1) % VISEME_SEQ.length;
          s.visemeTimer = 0;
        } else {
          s.visemeTimer += dt;
          if (s.visemeTimer > (cur.isSpeakingAudio ? 0.115 : 0.1)) {
            s.visemeTimer = 0;
            s.visemeIdx = (s.visemeIdx + 1) % VISEME_SEQ.length;
          }
        }
        viseme = VISEME_SEQ[s.visemeIdx] ?? 'small';
        speakNod = Math.sin(elapsed * 8.2) * 0.048;
      }

      // ─── 4. MULTI-JOINT ARM, CLAVICLE, WRIST & FINGER TARGETS ───
      // Explicit Three.js signs:
      // Right arm: shZ > 0 swings out/up; elZ > 0 folds inward up toward head/hat; shX/elX < 0 bends forward!
      // Left arm:  shZ < 0 swings out/up; elZ < 0 folds inward up toward head/hat; shX/elX < 0 bends forward!
      const breath = Math.sin(elapsed * 2.15);
      // Natural asymmetric hero idle stance: left hand resting confidently on hip/satchel strap!
      let lClav = 0, rClav = 0;
      let lShZ = -0.34 - breath * 0.02, lShX = 0.04, lElZ = -0.42, lElX = -0.22, lWrZ = 0.16, lWrX = 0;
      let rShZ = 0.24 + breath * 0.02, rShX = -0.08, rElZ = -0.06, rElX = -0.32, rWrZ = -0.1, rWrX = 0;
      let lIdx = 0.32, lFin = 0.44;
      let rIdx = 0.22, rFin = 0.34;
      let hatTip = 0, hatLift = 0, glassesLift = 0;
      let showHandCam = false;
      let showFlash = false;
      const wave = Math.sin(elapsed * 10.5);
      const wristWave = Math.sin(elapsed * 10.5 - 0.55); // overlapping follow-through!

      if (isWalking) {
        lShX = rHipX * 0.92; lElX = -0.45 - Math.max(0, rHipX) * 0.35; lShZ = -0.16; lElZ = 0;
        rShX = lHipX * 0.92; rElX = -0.45 - Math.max(0, lHipX) * 0.35; rShZ = 0.16; rElZ = 0;
      } else {
        switch (activeGesture) {
          case 'wave':
            rClav = 0.08;
            rShZ = 2.25 + wave * 0.16; rShX = -0.22;
            rElZ = 0.42 + wave * 0.24; rElX = -0.15;
            rWrZ = wristWave * 0.26;
            rIdx = -0.1; rFin = -0.08; // wide open splayed palm!
            lShZ = -0.25; lElZ = 0.12;
            break;
          case 'salute':
            rClav = 0.1;
            rShZ = 1.6; rShX = -0.82;
            rElZ = 1.85; rElX = -0.25;
            rWrZ = 0.12; rWrX = -0.18;
            rIdx = 0; rFin = 0;
            hatTip = -0.04;
            break;
          case 'tip-hat':
            rClav = 0.1;
            rShZ = 1.82; rShX = -0.78;
            rElZ = 1.38; rElX = -0.35;
            rWrX = -0.22;
            rIdx = 0.35; rFin = 0.55;
            hatTip = -0.14 + Math.sin(elapsed * 5) * 0.05;
            hatLift = 0.015;
            break;
          case 'adjust-glasses':
            rClav = 0.06;
            rShZ = 1.25; rShX = -0.9;
            rElZ = 1.48; rElX = -0.42;
            rWrZ = 0.15;
            rIdx = 0.06; rFin = 0.72; // index/thumb nudge bridge!
            glassesLift = Math.sin(elapsed * 6.5) * 0.014;
            break;
          case 'chin-think':
            lShZ = -0.52; lShX = -0.5; lElZ = -1.08; lElX = -0.2;
            rShZ = 0.78; rShX = -0.92; rElZ = 1.56; rElX = -0.28;
            rIdx = 0.15; rFin = 0.75;
            break;
          case 'present':
            lShZ = -0.36; lShX = -0.22; lElZ = -0.42; lElX = -0.35;
            rShZ = 0.88 + Math.sin(elapsed * 3.8) * 0.16; rShX = -0.48;
            rElZ = 0.42; rElX = -0.32;
            rWrZ = Math.cos(elapsed * 3.8) * 0.18;
            rIdx = -0.08; rFin = -0.05;
            break;
          case 'point':
            rShZ = 1.24; rShX = -0.48; rElZ = 0.12; rElX = -0.18;
            rIdx = -0.12; rFin = 0.88; // sharp index finger point!
            break;
          case 'shrug':
            lClav = 0.14; rClav = 0.14;
            lShZ = -0.78; lShX = -0.32; lElZ = -0.82; lElX = -0.35; lWrZ = -0.25;
            rShZ = 0.78; rShX = -0.32; rElZ = 0.82; rElX = -0.35; rWrZ = 0.25;
            lIdx = -0.1; lFin = -0.08; rIdx = -0.1; rFin = -0.08;
            break;
          case 'clap-cheer':
            lClav = 0.12; rClav = 0.12;
            lShZ = -2.08 - Math.sin(elapsed * 10) * 0.22; lElZ = -0.25;
            rShZ = 2.08 + Math.sin(elapsed * 10) * 0.22; rElZ = 0.25;
            lIdx = -0.1; lFin = -0.08; rIdx = -0.1; rFin = -0.08;
            break;
          case 'cup-ear':
            rShZ = 1.56; rShX = -0.58; rElZ = 1.24; rElX = -0.3;
            rIdx = 0.1; rFin = 0.18;
            break;
          case 'hand-hip':
            lShZ = -0.6; lElZ = -1.1; lElX = -0.12;
            break;
          case 'photo-snap': {
            const pAge = elapsed - s.idleStartAt;
            showHandCam = true;
            rClav = 0.08; lClav = 0.05;
            rShZ = 0.42; rShX = -1.18; rElZ = -0.48; rElX = -0.68; rWrX = 0.25;
            lShZ = -0.36; lShX = -1.1; lElZ = 0.56; lElX = -0.62;
            rIdx = 0.16; rFin = 0.68;
            if (pAge > 1.05 && pAge < 1.3) {
              showFlash = true;
              const fp = Math.sin(((pAge - 1.05) / 0.25) * Math.PI);
              rig.flashBurst.scale.setScalar(0.35 + fp * 1.15);
            }
            break;
          }
          default:
            break;
        }
      }

      if ((showMag || activeGesture === 'inspect-glass') && !isWalking) {
        lClav = 0.06;
        lShZ = -0.62 - Math.sin(elapsed * 2.2) * 0.1;
        lShX = -0.66;
        lElZ = -0.76 + Math.cos(elapsed * 2.2) * 0.14;
        lElX = -0.34;
        lIdx = 0.28; lFin = 0.72;
      }

      // Weight-shift contrapposto while quietly idle!
      const isQuietIdle =
        cur.state === 'IDLE' &&
        !isWalking &&
        activeGesture === 'none';
      const shiftTarget = isQuietIdle ? s.weightDir * 0.036 : 0;

      // Apply root transform & squash/stretch
      rig.root.position.set(charX, charY, charZ);
      rig.root.rotation.y = damp(rig.root.rotation.y, charYaw, 10, dt);
      rig.bodyRoot.scale.set(charScale * squashXZ, charScale * squashY, charScale * squashXZ);
      rig.bodyRoot.rotation.z = damp(rig.bodyRoot.rotation.z, bodyTiltZ, 12, dt);

      // Spine / Pelvis / Chest hierarchy
      s.pelvisX = damp(s.pelvisX, shiftTarget, 3.2, dt);
      s.pelvisZ = damp(s.pelvisZ, isQuietIdle ? s.weightDir * 0.045 : walkAmt * Math.sin(walkPhase) * 0.04, 4.5, dt);
      s.pelvisY = damp(s.pelvisY, walkAmt * Math.cos(walkPhase) * 0.07, 10, dt);
      rig.pelvisGroup.position.set(s.pelvisX, 0.82 - Math.abs(s.pelvisX) * 0.25, 0);
      rig.pelvisGroup.rotation.set(0, s.pelvisY, s.pelvisZ);

      const speakSway = speakingNow ? Math.sin(elapsed * 3.8) * 0.032 : 0;
      const walkTwist = walkAmt * -Math.cos(walkPhase) * 0.085;
      s.chestX = damp(s.chestX, ePose.spineX + (speakingNow ? 0.03 : 0), 7, dt);
      s.chestY = damp(s.chestY, walkTwist + speakSway * 1.4, 8, dt);
      s.chestZ = damp(s.chestZ, isQuietIdle ? -s.weightDir * 0.032 : speakSway, 4.5, dt);
      rig.chestGroup.rotation.set(s.chestX, s.chestY, s.chestZ);
      rig.chestGroup.position.y = 0.1 + breath * 0.011;

      // Secondary Vertical Hat Bounce Follow-Through!
      const dy = (charY - s.lastBodyY) / dt;
      s.lastBodyY = charY;
      const wantHatY = 0.515 + hatLift + clamp(-dy * 0.008, -0.02, 0.045);
      s.hatVel += (wantHatY - s.hatY) * 110 * dt;
      s.hatVel *= Math.exp(-9.5 * dt);
      s.hatY += s.hatVel * dt;
      rig.hatGroup.position.y = clamp(s.hatY, 0.49, 0.58);
      rig.hatGroup.rotation.z = damp(rig.hatGroup.rotation.z, hatTip + bodyTiltZ * 0.25, 11, dt);

      // Head & Glasses
      s.headY = damp(s.headY, s.px * 0.34, 10, dt);
      s.headX = damp(s.headX, s.py * 0.16 + speakNod, 10, dt);
      s.headZ = damp(s.headZ, ePose.headZ - s.px * 0.08, 10, dt);
      rig.headGroup.rotation.set(s.headX, s.headY, s.headZ);
      rig.glassesGroup.position.y = damp(rig.glassesGroup.position.y, 0.312 + glassesLift, 14, dt);

      // Recessed Iris 3D Gaze Inside Glass Cornea Dome!
      const gx = s.px * 0.02;
      const gy = -s.py * 0.013;
      rig.pupilLeft.position.set(gx, gy, 0.04);
      rig.pupilRight.position.set(gx, gy, 0.04);

      const isLaughSquint = ePose.squint > 0.7;
      rig.squintLeft.visible = isLaughSquint;
      rig.squintRight.visible = isLaughSquint;
      rig.pupilLeft.visible = !isLaughSquint;
      rig.pupilRight.visible = !isLaughSquint;
      rig.eyelidTopLeft.visible = !isLaughSquint;
      rig.eyelidTopRight.visible = !isLaughSquint;
      rig.eyelidBotLeft.visible = !isLaughSquint && ePose.squint > 0.25;
      rig.eyelidBotRight.visible = !isLaughSquint && ePose.squint > 0.25;

      // Upper blink shutter (-2.28 open -> 0.0 closed!) + Duchenne smile cheek lift!
      const lidRot = -2.28 + clamp(s.blinkAmt + ePose.squint * 0.1, 0, 1) * 2.28;
      rig.eyelidTopLeft.rotation.x = lidRot;
      rig.eyelidTopRight.rotation.x = lidRot;
      const botRot = 3.2 - clamp(ePose.squint - 0.2, 0, 0.6) * 0.65;
      rig.eyelidBotLeft.rotation.x = damp(rig.eyelidBotLeft.rotation.x, botRot, 12, dt);
      rig.eyelidBotRight.rotation.x = damp(rig.eyelidBotRight.rotation.x, botRot, 12, dt);

      // Sculpted Brows (subtle blink bounce!)
      const blinkBrow = -s.blinkAmt * 0.012;
      s.browLY = damp(s.browLY, ePose.browLY * 0.65 + blinkBrow, 14, dt);
      s.browRY = damp(s.browRY, ePose.browRY * 0.65 + blinkBrow, 14, dt);
      s.browLZ = damp(s.browLZ, ePose.browLZ, 12, dt);
      s.browRZ = damp(s.browRZ, ePose.browRZ, 12, dt);
      rig.browLeft.position.y = 0.42 + s.browLY;
      rig.browRight.position.y = 0.42 + s.browRY;
      rig.browLeft.rotation.z = s.browLZ;
      rig.browRight.rotation.z = s.browRZ;

      // Youthful blush accent on big smiles
      const blushOp = damp(
        (rig.cheekLeft.material as THREE.MeshBasicMaterial).opacity,
        ePose.cheek * 0.45,
        8,
        dt
      );
      (rig.cheekLeft.material as THREE.MeshBasicMaterial).opacity = blushOp;
      (rig.cheekRight.material as THREE.MeshBasicMaterial).opacity = blushOp;
      const showDimple = activeExpr === 'laughing' || activeExpr === 'excited';
      rig.dimpleLeft.visible = showDimple;
      rig.dimpleRight.visible = showDimple;

      // Mouth & 6 Live Visemes
      if (viseme && viseme !== 'rest') {
        rig.mouthRest.visible = false;
        rig.mouthFrown.visible = false;
        if (viseme === 'round') {
          rig.mouthO.visible = true;
          rig.mouthOpenGroup.visible = false;
        } else {
          rig.mouthO.visible = false;
          rig.mouthOpenGroup.visible = true;
          const scY = viseme === 'open' ? 1.25 : viseme === 'wide' ? 0.92 : viseme === 'teeth' ? 0.65 : 0.72;
          const scX = viseme === 'wide' ? 1.25 : viseme === 'small' ? 0.78 : 1.0;
          rig.mouthOpenGroup.scale.set(scX, scY, 1);
          rig.mouthTeeth.visible = true;
        }
      } else if (activeExpr === 'surprised') {
        rig.mouthRest.visible = false;
        rig.mouthFrown.visible = false;
        rig.mouthOpenGroup.visible = false;
        rig.mouthO.visible = true;
      } else if (activeExpr === 'laughing' || activeExpr === 'excited' || activeExpr === 'happy') {
        rig.mouthRest.visible = false;
        rig.mouthFrown.visible = false;
        rig.mouthO.visible = false;
        rig.mouthOpenGroup.visible = true;
        rig.mouthOpenGroup.scale.set(activeExpr === 'laughing' ? 1.22 : 1.0, activeExpr === 'laughing' ? 1.18 : 0.84, 1);
      } else {
        const isFrown = ePose.smile < 0;
        rig.mouthRest.visible = !isFrown;
        rig.mouthFrown.visible = isFrown;
        rig.mouthOpenGroup.visible = false;
        rig.mouthO.visible = false;
      }

      // Clavicles, Shoulders, Elbows, Wrists & Finger Curls
      s.lClav = damp(s.lClav, lClav, 10, dt);
      s.rClav = damp(s.rClav, rClav, 10, dt);
      s.lShZ = damp(s.lShZ, lShZ, 11, dt);
      s.lShX = damp(s.lShX, lShX, 11, dt);
      s.lElZ = damp(s.lElZ, lElZ, 11, dt);
      s.lElX = damp(s.lElX, lElX, 11, dt);
      s.lWrZ = damp(s.lWrZ, lWrZ, 12, dt);
      s.lWrX = damp(s.lWrX, lWrX, 12, dt);

      s.rShZ = damp(s.rShZ, rShZ, 11, dt);
      s.rShX = damp(s.rShX, rShX, 11, dt);
      s.rElZ = damp(s.rElZ, rElZ, 11, dt);
      s.rElX = damp(s.rElX, rElX, 11, dt);
      s.rWrZ = damp(s.rWrZ, rWrZ, 12, dt);
      s.rWrX = damp(s.rWrX, rWrX, 12, dt);

      s.lIdx = damp(s.lIdx, lIdx, 14, dt);
      s.lFin = damp(s.lFin, lFin, 14, dt);
      s.rIdx = damp(s.rIdx, rIdx, 14, dt);
      s.rFin = damp(s.rFin, rFin, 14, dt);

      rig.armLeftClavicle.rotation.z = -s.lClav;
      rig.armLeftShoulder.rotation.set(s.lShX, 0, s.lShZ);
      rig.armLeftElbow.rotation.set(s.lElX, 0, s.lElZ);
      rig.armLeftWrist.rotation.set(s.lWrX, 0, s.lWrZ);
      rig.handLeft.indexPivot.rotation.x = -s.lIdx;
      rig.handLeft.fingersPivot.rotation.x = -s.lFin;

      rig.armRightClavicle.rotation.z = s.rClav;
      rig.armRightShoulder.rotation.set(s.rShX, 0, s.rShZ);
      rig.armRightElbow.rotation.set(s.rElX, 0, s.rElZ);
      rig.armRightWrist.rotation.set(s.rWrX, 0, s.rWrZ);
      rig.handRight.indexPivot.rotation.x = -s.rIdx;
      rig.handRight.fingersPivot.rotation.x = -s.rFin;

      // Held props
      rig.magGlass.visible = (showMag || activeGesture === 'inspect-glass') && !isWalking;
      if (rig.magGlass.visible) {
        rig.scanRingGroup.rotation.z = elapsed * 2.5;
        rig.scanRingGroup.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.14);
      }
      rig.handCamera.visible = showHandCam;
      rig.cameraPivot.visible = !showHandCam;
      rig.flashBurst.visible = showFlash;

      // Articulated Legs & Boot Ankles
      const lKneeWeight = isQuietIdle && s.weightDir < 0 ? 0.1 : 0.04;
      const rKneeWeight = isQuietIdle && s.weightDir > 0 ? 0.1 : 0.04;
      rig.legLeftHip.rotation.x = damp(rig.legLeftHip.rotation.x, lHipX, 14, dt);
      rig.legLeftKnee.rotation.x = damp(rig.legLeftKnee.rotation.x, Math.max(lKneeWeight, lKneeX), 14, dt);
      rig.legLeftAnkle.rotation.x = damp(rig.legLeftAnkle.rotation.x, lAnkX, 14, dt);
      rig.legRightHip.rotation.x = damp(rig.legRightHip.rotation.x, rHipX, 14, dt);
      rig.legRightKnee.rotation.x = damp(rig.legRightKnee.rotation.x, Math.max(rKneeWeight, rKneeX), 14, dt);
      rig.legRightAnkle.rotation.x = damp(rig.legRightAnkle.rotation.x, rAnkX, 14, dt);

      // Secondary spring physics for satchel & vintage camera
      const vx = (charX - s.lastX) / dt;
      s.lastX = charX;
      const targetSat = clamp(-vx * 0.08 + Math.sin(elapsed * 1.4) * 0.025, -0.4, 0.4);
      s.satchelVel += (targetSat - s.satchelAng) * 42 * dt;
      s.satchelVel *= Math.exp(-5.5 * dt);
      s.satchelAng += s.satchelVel * dt;
      rig.satchelPivot.rotation.z = s.satchelAng;

      const targetCam = clamp(-vx * 0.06 + Math.sin(elapsed * 1.8) * 0.022, -0.3, 0.3);
      s.camVel += (targetCam - s.camAng) * 52 * dt;
      s.camVel *= Math.exp(-6 * dt);
      s.camAng += s.camVel * dt;
      rig.cameraPivot.rotation.z = s.camAng;

      // Ground shadows
      rig.shadowMesh.scale.set(shadowScale, shadowScale, 1);
      (rig.shadowMesh.material as THREE.MeshBasicMaterial).opacity = shadowScale * 0.85;
      shadowCatcherMat.opacity = shadowScale * 0.34;

      jeep.group.visible = showJeep;
      ropeGroup.visible = showRope;

      // Ambient 3D reaction badges
      const badge =
        cur.state === 'LISTENING'
          ? 'listen'
          : cur.state === 'THINKING'
          ? 'idea'
          : cur.state === 'CELEBRATING'
          ? 'sparkle'
          : EXPRESSION_CONFIGS[activeExpr].badge;
      rig.sparkleGroup.visible = badge === 'sparkle';
      if (rig.sparkleGroup.visible) {
        rig.sparkleGroup.position.y = 2.02 + Math.sin(elapsed * 6) * 0.05;
        rig.sparkleGroup.rotation.y = elapsed * 2;
      }
      rig.questionGroup.visible = badge === 'question';
      if (rig.questionGroup.visible) {
        rig.questionGroup.position.y = 1.98 + Math.sin(elapsed * 4.5) * 0.04;
      }
      rig.ideaGroup.visible = badge === 'idea';
      if (rig.ideaGroup.visible) {
        rig.ideaGroup.position.y = 1.98 + Math.sin(elapsed * 5) * 0.04;
      }
      rig.listenGroup.visible = badge === 'listen';
      if (rig.listenGroup.visible) {
        rig.listenGroup.children.forEach((b, idx) => {
          b.scale.y = 0.7 + Math.abs(Math.sin(elapsed * 8 + idx * 1.3)) * 1.1;
        });
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    const onVis = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
      } else if (!disposed) {
        timer.reset();
        rafId = window.requestAnimationFrame(animate);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    if (propsRef.current.reducedMotion) {
      animate();
    } else {
      rafId = window.requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      ro.disconnect();
      timer.dispose();
      ropeSegGeo.dispose();
      ropeMat.dispose();
      dustGeo.dispose();
      dustPool.forEach((pt) => pt.mat.dispose());
      shadowCatcherGeo.dispose();
      shadowCatcherMat.dispose();
      jeep.dispose();
      rig.dispose();
      textures.dispose();
      scene.environment = null;
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [state === 'HIDDEN']);

  return (
    <div
      ref={containerRef}
      className={`relative select-none pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
}
