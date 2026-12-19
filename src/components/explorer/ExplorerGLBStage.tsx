'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createStudioEnvScene } from './explorer3DBuilder';
import { Explorer25DStage } from './Explorer25DStage';
import {
  clamp,
  damp,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
} from './explorerExpressions';
import type {
  CompanionState,
  EntranceType,
  FacialExpression,
  GestureType,
} from './explorerTypes';

export interface ExplorerGLBStageProps {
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

const EXPLORER_GLB_URL = '/models/explorer-companion.glb';
const JEEP_GLB_URL = '/models/explorer-jeep.glb';

function exprMorphTargets(expr: FacialExpression) {
  switch (expr) {
    case 'happy':
      return { smile: 1.0, cheek: 0.68, jaw: 0.22, frown: 0.0, oMouth: 0.0, browRaise: 0.22, browFrown: 0.0, browY: 0.015, browTilt: 0.12, lidSquint: 0.20, headTilt: 0.06 };
    case 'curious':
      return { smile: 0.45, cheek: 0.18, jaw: 0.0, frown: 0.0, oMouth: 0.18, browRaise: 0.68, browFrown: 0.0, browY: 0.032, browTilt: 0.22, lidSquint: 0.0, headTilt: -0.15 };
    case 'thinking':
      return { smile: 0.06, cheek: 0.08, jaw: 0.0, frown: 0.18, oMouth: 0.14, browRaise: 0.0, browFrown: 0.56, browY: 0.008, browTilt: -0.22, lidSquint: 0.16, headTilt: 0.12 };
    case 'surprised':
      return { smile: 0.0, cheek: 0.15, jaw: 0.72, frown: 0.0, oMouth: 0.85, browRaise: 1.0, browFrown: 0.0, browY: 0.048, browTilt: 0.16, lidSquint: 0.0, headTilt: 0.0 };
    case 'explaining':
      return { smile: 0.72, cheek: 0.35, jaw: 0.32, frown: 0.0, oMouth: 0.20, browRaise: 0.30, browFrown: 0.0, browY: 0.02, browTilt: 0.10, lidSquint: 0.05, headTilt: -0.05 };
    case 'laughing':
      return { smile: 1.0, cheek: 1.0, jaw: 0.88, frown: 0.0, oMouth: 0.08, browRaise: 0.45, browFrown: 0.0, browY: 0.03, browTilt: 0.18, lidSquint: 0.85, headTilt: 0.10 };
    case 'listening':
      return { smile: 0.52, cheek: 0.22, jaw: 0.0, frown: 0.0, oMouth: 0.0, browRaise: 0.34, browFrown: 0.0, browY: 0.022, browTilt: 0.12, lidSquint: 0.0, headTilt: -0.14 };
    case 'confused':
      return { smile: 0.0, cheek: 0.05, jaw: 0.12, frown: 0.65, oMouth: 0.24, browRaise: 0.12, browFrown: 0.78, browY: 0.005, browTilt: -0.26, lidSquint: 0.14, headTilt: 0.16 };
    case 'excited':
      return { smile: 1.0, cheek: 0.82, jaw: 0.64, frown: 0.0, oMouth: 0.24, browRaise: 0.78, browFrown: 0.0, browY: 0.042, browTilt: 0.18, lidSquint: 0.12, headTilt: -0.04 };
    case 'encouraging':
      return { smile: 0.90, cheek: 0.54, jaw: 0.18, frown: 0.0, oMouth: 0.0, browRaise: 0.36, browFrown: 0.0, browY: 0.024, browTilt: 0.12, lidSquint: 0.22, headTilt: -0.06 };
    case 'goodbye':
      return { smile: 0.92, cheek: 0.62, jaw: 0.24, frown: 0.0, oMouth: 0.12, browRaise: 0.32, browFrown: 0.0, browY: 0.022, browTilt: 0.12, lidSquint: 0.30, headTilt: 0.06 };
    default:
      return { smile: 0.58, cheek: 0.24, jaw: 0.0, frown: 0.0, oMouth: 0.0, browRaise: 0.10, browFrown: 0.0, browY: 0.0, browTilt: 0.0, lidSquint: 0.0, headTilt: 0.0 };
  }
}

function desiredClip(
  state: CompanionState,
  gesture: GestureType,
  expression: FacialExpression,
  entrance: EntranceType,
  st: number
): string {
  if (state === 'ARRIVING') {
    if (entrance === 'walking' && st < 1.8) return 'Walk';
    if (entrance === 'jeep') {
      if (st < 1.48) return 'Sit';
      if (st < 2.28) return 'Cheer';
      if (st < 2.85) return 'Salute';
      return 'Wave';
    }
    if (st > 2.4) return 'Wave';
    return 'Idle';
  }
  if (state === 'GOODBYE') {
    if (st < 0.95) return 'Salute';
    if (st < 1.85) return 'Wave';
    return 'Walk';
  }
  if (state === 'THINKING') return 'Think';
  if (state === 'SPEAKING') return 'Present';
  if (state === 'CELEBRATING') return 'Cheer';
  if (gesture === 'wave') return 'Wave';
  if (gesture === 'salute' || gesture === 'tip-hat') return 'Salute';
  if (gesture === 'chin-think') return 'Think';
  if (gesture === 'point' || gesture === 'inspect-glass') return 'Point';
  if (gesture === 'clap-cheer') return 'Cheer';
  if (gesture === 'shrug') return 'Shrug';
  if (gesture === 'present' || gesture === 'photo-snap') return 'Present';
  if (expression === 'confused') return 'Shrug';
  if (expression === 'excited' || expression === 'laughing') return 'Cheer';
  return 'Idle';
}

function upgradeExplorerMaterial(src: THREE.Material): THREE.Material {
  if (!(src as THREE.MeshStandardMaterial).isMeshStandardMaterial) return src;
  const s = src as THREE.MeshStandardMaterial;
  const n = s.name || '';
  const phys = new THREE.MeshPhysicalMaterial({
    name: n,
    color: s.color.clone(),
    map: s.map,
    normalMap: s.normalMap,
    normalScale: s.normalScale.clone(),
    roughnessMap: s.roughnessMap,
    metalnessMap: s.metalnessMap,
    aoMap: s.aoMap,
    emissive: s.emissive.clone(),
    emissiveIntensity: s.emissiveIntensity,
    emissiveMap: s.emissiveMap,
    metalness: s.metalness,
    roughness: s.roughness,
    transparent: s.transparent,
    opacity: s.opacity,
    alphaTest: s.alphaTest,
    side: s.side,
    envMapIntensity: 0.95,
  });

  if (n.includes('Skin')) {
    phys.roughness = 0.56;
    phys.sheen = 0.36;
    phys.sheenColor = new THREE.Color('#FF8A65');
    phys.sheenRoughness = 0.72;
    phys.envMapIntensity = 0.65;
    if (phys.normalMap) phys.normalScale.set(0.45, 0.45);
  } else if (n.includes('Cornea')) {
    phys.color.set('#FFFFFF');
    phys.roughness = 0.02;
    phys.metalness = 0.0;
    phys.clearcoat = 1.0;
    phys.clearcoatRoughness = 0.015;
    phys.ior = 1.44;
    phys.transparent = true;
    phys.opacity = 0.08;
    phys.depthWrite = false;
    phys.envMapIntensity = 2.0;
  } else if (n.includes('EyeIris')) {
    phys.roughness = 0.12;
    phys.clearcoat = 0.85;
    phys.clearcoatRoughness = 0.05;
    phys.envMapIntensity = 0.92;
  } else if (n.includes('LensGlass')) {
    phys.color.set('#E6F4FF');
    phys.metalness = 0.04;
    phys.roughness = 0.02;
    phys.clearcoat = 1.0;
    phys.clearcoatRoughness = 0.015;
    phys.ior = 1.52;
    phys.transparent = true;
    phys.opacity = 0.06;
    phys.depthWrite = false;
    phys.envMapIntensity = 2.0;
  } else if (n.includes('Hair')) {
    phys.roughness = 0.46;
    phys.sheen = 0.58;
    phys.sheenColor = new THREE.Color('#D49458');
    phys.sheenRoughness = 0.42;
    phys.envMapIntensity = 0.85;
  } else if (n.includes('Neckerchief')) {
    phys.roughness = 0.48;
    phys.sheen = 0.72;
    phys.sheenColor = new THREE.Color('#FF9B72');
    phys.sheenRoughness = 0.46;
  } else if (n.includes('Jacket') || n.includes('Shirt') || n.includes('Hat') || n.includes('Pants')) {
    phys.sheen = 0.42;
    phys.sheenColor = new THREE.Color('#EDE2CE');
    phys.sheenRoughness = 0.86;
    phys.envMapIntensity = 0.72;
  } else if (n.includes('Leather') || n.includes('Boot')) {
    phys.clearcoat = 0.24;
    phys.clearcoatRoughness = 0.36;
    phys.envMapIntensity = 1.05;
  } else if (n.includes('Lip') || n.includes('Tongue') || n.includes('Teeth')) {
    phys.clearcoat = 0.34;
    phys.clearcoatRoughness = 0.22;
    phys.envMapIntensity = 0.9;
  } else if (n.includes('Brass') || n.includes('Bronze') || n.includes('Silver')) {
    phys.envMapIntensity = 1.55;
  } else if (n.includes('Crest')) {
    phys.clearcoat = 0.65;
    phys.clearcoatRoughness = 0.12;
    phys.transparent = false;
    phys.alphaTest = 0.2;
    phys.envMapIntensity = 1.3;
  }

  src.dispose();
  return phys;
}

function createHeadlightBeamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#FFE5A3') },
      uOpacity: { value: 0.28 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        float along = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
        float tip = pow(vUv.y, 1.65);
        vec3 N = normalize(vNormalV);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(abs(dot(N, V)), 1.75);
        float a = (tip * 0.85 + along * 0.15) * fresnel * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Peak-3D Blender 5.2 GLB Character Stage.
 * Renders the Catmull-Clark subdivided, voxel-remeshed, smoothly skinned Explorer
 * and Willys Jeep GLBs with:
 * - Crossfading THREE.AnimationMixer skeletal clips (Idle, Wave, Salute, Walk, Think, Present, Point, Cheer, Shrug)
 * - Real facial morph-target blending (smile, cheek_puff, jaw_open) + bone-driven gaze, blink, brows & mouth
 * - Layered procedural bone overrides (pointer tracking, hat bounce, satchel/camera lag, blink)
 * - Studio softbox PMREM reflections, 2048px PCFShadowMap, portal arrival ring, dust & sparkles
 * - Automatic fallback to Explorer25DStage if GLB fetch ever fails
 */
export function ExplorerGLBStage(props: ExplorerGLBStageProps) {
  const { state, pointerEnabled, reducedMotion, wideStage = false, className = '' } = props;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [glbFailed, setGlbFailed] = useState(false);

  const propsRef = useRef(props);
  propsRef.current = props;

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
  const prevEntRef = useRef(props.entranceType);

  useEffect(() => {
    if (prevStateRef.current !== state || prevEntRef.current !== props.entranceType) {
      phaseRef.current = 0;
      if (state === 'ARRIVING') arrivalDoneRef.current = false;
      if (state === 'GOODBYE') goodbyeDoneRef.current = false;
      prevStateRef.current = state;
      prevEntRef.current = props.entranceType;
    }
  }, [state, props.entranceType]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || state === 'HIDDEN' || glbFailed) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 45);
    camera.position.set(0, 1.24, 5.6);
    camera.lookAt(0, 1.04, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'default',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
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
    scene.environmentIntensity = 0.72;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.pointerEvents = 'none';
    container.appendChild(canvas);

    // ── Cinema Lighting Rig ──
    scene.add(new THREE.HemisphereLight('#FFF5DF', '#4A3A28', 0.96));

    const keyLight = new THREE.DirectionalLight('#FFECD0', 2.25);
    keyLight.position.set(-2.5, 4.8, 4.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.6;
    keyLight.shadow.camera.right = 2.6;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -0.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.022;
    keyLight.shadow.radius = 2.6;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#C4DCFC', 0.7);
    fillLight.position.set(3.2, 2.2, 2.8);
    scene.add(fillLight);

    const bounceLight = new THREE.DirectionalLight('#FFDCA8', 0.48);
    bounceLight.position.set(0.2, -1.6, 2.8);
    scene.add(bounceLight);

    const rimLight = new THREE.DirectionalLight('#FFD36B', 2.25);
    rimLight.position.set(1.6, 3.2, -3.5);
    scene.add(rimLight);

    // Subtle warm under-brim catchlight so amber-hazel eyes sparkle brightly under the fedora!
    const eyeCatchLight = new THREE.PointLight('#FFF1D6', 1.45, 3.8, 1.75);
    eyeCatchLight.position.set(0.18, 1.34, 1.58);
    scene.add(eyeCatchLight);

    // Transparent floor shadow catcher + glowing golden arrival portal ring + curatorial active aura!
    const shadowCatcherGeo = new THREE.PlaneGeometry(10, 6);
    const shadowCatcherMat = new THREE.ShadowMaterial({ opacity: 0.36 });
    const shadowCatcher = new THREE.Mesh(shadowCatcherGeo, shadowCatcherMat);
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0.002;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    const portalGeo = new THREE.RingGeometry(0.46, 0.56, 48);
    const portalMat = new THREE.MeshBasicMaterial({
      color: '#FFD400',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const portalRing = new THREE.Mesh(portalGeo, portalMat);
    portalRing.rotation.x = -Math.PI / 2;
    portalRing.position.y = 0.015;
    scene.add(portalRing);

    // Crisp hairline #FFD400 curatorial floor ring when THINKING / SPEAKING
    const auraGeo = new THREE.RingGeometry(0.42, 0.436, 64);
    const auraMat = new THREE.MeshBasicMaterial({
      color: '#FFD400',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const auraRing = new THREE.Mesh(auraGeo, auraMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.012;
    scene.add(auraRing);

    // Rope prop for rope / rope-swing entrances
    const ropeGeo = new THREE.CylinderGeometry(0.032, 0.032, 5.2, 12);
    const ropeMat = new THREE.MeshStandardMaterial({ color: '#BC965A', roughness: 0.9 });
    const ropeMesh = new THREE.Mesh(ropeGeo, ropeMat);
    ropeMesh.castShadow = true;
    const ropeGroup = new THREE.Group();
    ropeGroup.add(ropeMesh);
    ropeGroup.visible = false;
    scene.add(ropeGroup);

    // Dust & Golden Sparkle Particles
    const dustGeo = new THREE.SphereGeometry(0.085, 10, 8);
    const dustPool: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      life: number;
      maxLife: number;
      vx: number;
      vy: number;
    }> = [];
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? '#FFD400' : i % 2 === 0 ? '#E4D4B0' : '#FFF4D4',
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
    const spawnDust = (x: number, y: number, z: number, count: number, vxBase = 0, golden = false) => {
      for (let i = 0; i < count; i++) {
        const pt = dustPool[dustIdx % dustPool.length]!;
        dustIdx++;
        pt.mesh.position.set(
          x + (Math.random() - 0.5) * 0.42,
          y + Math.random() * 0.14,
          z + (Math.random() - 0.5) * 0.24
        );
        pt.mesh.scale.setScalar(golden ? 0.32 + Math.random() * 0.35 : 0.55 + Math.random() * 0.8);
        pt.mat.color.set(golden ? '#FFD400' : i % 2 === 0 ? '#DFD0AC' : '#F4EAD2');
        pt.mesh.visible = true;
        pt.mat.opacity = golden ? 0.85 : 0.52;
        pt.life = 0;
        pt.maxLife = golden ? 0.65 + Math.random() * 0.4 : 0.45 + Math.random() * 0.35;
        pt.vx = vxBase + (Math.random() - 0.5) * 0.7;
        pt.vy = golden ? 0.55 + Math.random() * 0.85 : 0.32 + Math.random() * 0.42;
      }
    };

    // Loaded GLB runtime references
    let disposed = false;
    let charRoot: THREE.Group | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    const actions: Record<string, THREE.AnimationAction> = {};
    let activeActionName = '';
    const bones: Record<string, THREE.Object3D> = {};
    const restQ: Record<string, THREE.Quaternion> = {};
    const restPos: Record<string, THREE.Vector3> = {};
    const headMeshes: THREE.Mesh[] = [];
    let mouthSmileObj: THREE.Object3D | null = null;
    let mouthOpenObj: THREE.Object3D | null = null;
    let mouthTeethObj: THREE.Object3D | null = null;

    const trackedBoneNames = new Set([
      'Root', 'Pelvis', 'Spine', 'Chest', 'Neck', 'Head',
      'EyeL', 'EyeR', 'EyelidBoneL', 'EyelidBoneR',
      'BrowBoneL', 'BrowBoneR', 'MouthBone', 'TeethBone',
      'Hat', 'Satchel', 'CameraHip',
    ]);

    let jeepRoot: THREE.Group | null = null;
    let jeepChassis: THREE.Object3D | null = null;
    let jeepSW: THREE.Object3D | null = null;
    const jeepWheels: THREE.Object3D[] = [];
    const headlightCones: THREE.Mesh[] = [];
    const beamGeo = new THREE.ConeGeometry(0.42, 1.95, 28, 1, true);
    beamGeo.rotateZ(-Math.PI / 2);
    const beamMat = createHeadlightBeamMaterial();

    const loader = new GLTFLoader();
    loader.load(
      EXPLORER_GLB_URL,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        charRoot = root;
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            const parentName = m.parent?.name || '';
            const matArr = Array.isArray(m.material) ? m.material : [m.material];
            const hasGlassMat = matArr.some((mt) => mt && (mt.name.includes('LensGlass') || mt.name.includes('Cornea')));
            const isGlass =
              m.name.includes('Glasses') ||
              parentName.includes('Glasses') ||
              m.name.includes('Cornea') ||
              parentName.includes('Cornea') ||
              hasGlassMat;
            m.castShadow = !isGlass;
            m.receiveShadow = !isGlass;
            if (m.name.includes('Cornea') || parentName.includes('Cornea') || matArr.some((mt) => mt?.name.includes('Cornea'))) {
              m.renderOrder = 3;
            }
            if (hasGlassMat && !m.name.includes('Cornea') && !parentName.includes('Cornea')) {
              m.renderOrder = 4;
            }
            if (Array.isArray(m.material)) {
              m.material = m.material.map(upgradeExplorerMaterial);
            } else if (m.material) {
              m.material = upgradeExplorerMaterial(m.material);
            }
            // Blender multi-material meshes split into child primitives under Group 'ExplorerHead'
            if (m.morphTargetDictionary && m.morphTargetInfluences) {
              headMeshes.push(m);
            }
          }
          if (obj.name && trackedBoneNames.has(obj.name)) {
            bones[obj.name] = obj;
            restQ[obj.name] = obj.quaternion.clone();
            restPos[obj.name] = obj.position.clone();
          }
          if (obj.name === 'MouthOpen') mouthOpenObj = obj;
          if (obj.name === 'MouthTeeth') mouthTeethObj = obj;
          if (obj.name === 'MouthSmile') mouthSmileObj = obj;
        });

        mixer = new THREE.AnimationMixer(root);
        for (const clip of gltf.animations) {
          const act = mixer.clipAction(clip);
          act.setEffectiveWeight(1);
          actions[clip.name] = act;
        }
        if (actions['Idle']) {
          actions['Idle'].play();
          activeActionName = 'Idle';
        }
        scene.add(root);
        spawnDust(wideStage ? 0.5 : 0, 0.08, 0, 8, 0, true);
      },
      undefined,
      () => {
        if (!disposed) setGlbFailed(true);
      }
    );

    loader.load(
      JEEP_GLB_URL,
      (gltf) => {
        if (disposed) return;
        const jRoot = gltf.scene;
        jeepRoot = jRoot;
        jRoot.visible = false;
        jRoot.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
          if (obj.name === 'Chassis') jeepChassis = obj;
          if (obj.name === 'SteeringWheel') jeepSW = obj;
          if (['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'].includes(obj.name)) {
            jeepWheels.push(obj);
          }
        });
        // Add soft volumetric GLSL headlight cones pointing forward (-X in Jeep space!)
        for (const hz of [-0.35, 0.35]) {
          const c = new THREE.Mesh(beamGeo, beamMat);
          c.position.set(-2.065, 0.755, hz);
          jRoot.add(c);
          headlightCones.push(c);
        }
        scene.add(jRoot);
      },
      undefined,
      () => {
        // Optional Jeep prop failure leaves Explorer 100% functional
      }
    );

    const switchClip = (name: string) => {
      if (!mixer || name === activeActionName || !actions[name]) return;
      const next = actions[name]!;
      const prev = actions[activeActionName];
      next.reset();
      next.setEffectiveTimeScale(name === 'Walk' ? 1.25 : 1.0);
      next.fadeIn(0.3);
      next.play();
      if (prev) prev.fadeOut(0.3);
      activeActionName = name;
    };

    const resize = () => {
      const w = Math.max(10, container.clientWidth);
      const h = Math.max(10, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let contextLost = false;
    const onLost = (e: Event) => { e.preventDefault(); contextLost = true; };
    const onRestored = () => { contextLost = false; };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const timer = new THREE.Timer();
    timer.connect(document);

    const _xAxis = new THREE.Vector3(1, 0, 0);
    const _zAxis = new THREE.Vector3(0, 0, 1);
    const _tmpEuler = new THREE.Euler();
    const _tmpQ = new THREE.Quaternion();

    const s = {
      px: 0, py: 0,
      sacX: 0, sacY: 0, nextSacAt: 1.5,
      blinkAmt: 0, blinkPhase: -1, doubleBlink: false, nextBlinkAt: 2.2,
      smileM: 0.58, cheekM: 0.24, jawM: 0.0, frownM: 0.0, oMouthM: 0.0, browRaiseM: 0.1, browFrownM: 0.0, browY: 0.0, browTilt: 0.0,
      shake: 0,
      dustTimer: 0,
      lastPulse: propsRef.current.lipSyncPulse,
      mouthPhase: 0,
      portalAlpha: 0,
      portalScale: 0.5,
      auraAlpha: 0,
    };

    let rafId = 0;

    const animate = () => {
      if (disposed || document.hidden || contextLost) return;
      timer.update();
      const dt = Math.min(0.05, Math.max(0.001, timer.getDelta()));
      const elapsed = timer.getElapsed();
      phaseRef.current += dt;
      const st = phaseRef.current;

      const cur = propsRef.current;
      const HOME_X = cur.wideStage ? 0.5 : 0;

      // Update camera + micro shake!
      const baseZ = cur.wideStage ? 6.85 : 5.25;
      const lookX = cur.wideStage ? -0.42 : 0;
      s.shake = damp(s.shake, 0, 14, dt);
      const sx = (Math.random() - 0.5) * s.shake;
      const sy = (Math.random() - 0.5) * s.shake;
      camera.position.z = damp(camera.position.z, baseZ, 10, dt);
      camera.position.y = damp(camera.position.y, cur.wideStage ? 1.24 : 1.20, 10, dt) + sy;
      camera.position.x = sx;
      camera.lookAt(lookX, 1.05, 0);
      eyeCatchLight.position.set(HOME_X + 0.18, 1.34, 1.58);

      // Update particles
      for (const pt of dustPool) {
        if (pt.life < pt.maxLife) {
          pt.life += dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          const tN = pt.life / pt.maxLife;
          pt.mesh.scale.multiplyScalar(1 + dt * 0.65);
          pt.mat.opacity = Math.max(0, (1 - tN) * 0.65);
          if (pt.life >= pt.maxLife) pt.mesh.visible = false;
        }
      }

      // Compute entrance / goodbye transforms
      let charX = HOME_X;
      let charY = 0;
      let charZ = 0;
      let charYaw = cur.wideStage ? -0.16 : 0;
      let charScale = 1.0;
      let squashY = 1.0;
      let showJeep = false;
      let showRope = false;
      let activeExpr: FacialExpression = cur.expression;
      let targetClip = desiredClip(cur.state, cur.gesture, cur.expression, cur.entranceType, st);

      if (cur.state === 'ARRIVING') {
        s.portalAlpha = st < 1.2 ? Math.sin((st / 1.2) * Math.PI) * 0.85 : 0;
        s.portalScale = 0.65 + st * 0.85;
        if (cur.entranceType === 'jeep') {
          showJeep = true;
          const parkX = HOME_X - 1.35;
          if (st < 1.48) {
            const p = easeOutCubic(st / 1.48);
            const jx = parkX + 4.4 * (1 - p);
            const dive = p > 0.72 ? Math.sin(((p - 0.72) / 0.28) * Math.PI) * 0.055 : -0.02 * (1 - p);
            if (jeepRoot) jeepRoot.position.set(jx, 0, -0.32);
            if (jeepChassis) { jeepChassis.position.y = Math.sin(st * 24) * (1 - p) * 0.022; jeepChassis.rotation.z = dive; }
            if (jeepSW) jeepSW.rotation.z = (1 - p) * 0.38;
            for (const w of jeepWheels) w.rotation.z += (1 - p) * dt * 16;
            if (p > 0.75 && p < 0.8) s.shake = 0.045;
            s.dustTimer += dt;
            if (s.dustTimer > 0.06 && p < 0.88) { s.dustTimer = 0; spawnDust(jx + 0.9, 0.08, -0.1, 2, 0.5); }
            // True seated driver inside cockpit facing -X (out the windshield!)
            charX = jx + 0.16; charY = 0.08; charZ = -0.10; charYaw = -Math.PI * 0.5; charScale = 0.86;
            activeExpr = 'excited';
          } else if (st < 2.28) {
            const p = (st - 1.48) / 0.80;
            const hop = easeOutCubic(p);
            // Arc forward toward camera (+Z) to clear low door sill, fender, bumper & spare cleanly!
            const arc = Math.sin(p * Math.PI) * 0.86;
            const clearZ = Math.sin(p * Math.PI) * 0.52;
            const land = p > 0.86 ? Math.sin(((p - 0.86) / 0.14) * Math.PI) : 0;
            squashY = 1 - land * 0.12;
            if (jeepRoot) jeepRoot.position.set(parkX, 0, -0.32);
            if (jeepChassis) { jeepChassis.position.y = 0; jeepChassis.rotation.z = 0; }
            charX = parkX + 0.16 + (HOME_X - (parkX + 0.16)) * hop;
            charY = 0.08 * (1 - hop) + arc;
            charZ = -0.10 * (1 - hop) + clearZ;
            charYaw = -Math.PI * 0.5 * (1 - hop) - 0.16 * hop;
            charScale = 0.86 + 0.14 * hop;
            if (p > 0.86 && s.dustTimer >= 0) {
              s.dustTimer = -1; s.shake = 0.04;
              spawnDust(HOME_X, 0.05, 0, 7); spawnDust(HOME_X, 0.35, 0, 5, 0, true);
            }
            activeExpr = 'happy';
          } else if (st < 3.45) {
            if (jeepRoot) jeepRoot.position.set(parkX, 0, -0.32);
            activeExpr = 'happy';
            targetClip = st < 2.85 ? 'Salute' : 'Wave';
          } else if (st < 4.65) {
            const p = easeInCubic((st - 3.45) / 1.2);
            const jx = parkX - 4.8 * p;
            if (jeepRoot) jeepRoot.position.set(jx, 0, -0.32);
            beamMat.uniforms.uOpacity.value = Math.max(0, 0.28 * (1 - p * 1.15));
            for (const w of jeepWheels) w.rotation.z += p * dt * 18;
            s.dustTimer += dt;
            if (s.dustTimer > 0.08) { s.dustTimer = 0; spawnDust(jx + 0.9, 0.08, -0.1, 1, 0.4); }
            targetClip = 'Wave';
          } else if (!arrivalDoneRef.current) {
            arrivalDoneRef.current = true;
            cur.onArrivalComplete();
          }
        } else if (cur.entranceType === 'rope') {
          showRope = true;
          if (st < 1.38) {
            const p = easeOutCubic(st / 1.38);
            charY = 3.2 * (1 - p);
            ropeGroup.position.set(HOME_X, charY + 3.45, -0.05);
            activeExpr = 'excited';
          } else if (st < 1.92) {
            const p = (st - 1.38) / 0.54;
            const bounce = Math.sin(p * Math.PI);
            squashY = 1 - bounce * 0.14;
            ropeGroup.position.set(HOME_X, 3.45 + easeInCubic(p) * 4.2, -0.05);
            if (p < 0.14) { s.shake = 0.05; spawnDust(HOME_X, 0.05, 0, 6); spawnDust(HOME_X, 0.4, 0, 6, 0, true); }
            activeExpr = 'surprised';
          } else if (st < 3.55) {
            showRope = false;
            targetClip = st < 2.65 ? 'Salute' : 'Wave';
            activeExpr = 'happy';
          } else if (!arrivalDoneRef.current) {
            arrivalDoneRef.current = true;
            cur.onArrivalComplete();
          }
        } else if (cur.entranceType === 'walking') {
          if (st < 1.75) {
            const p = easeOutCubic(st / 1.75);
            charX = HOME_X + 3.25 * (1 - p);
            charYaw = -Math.PI * 0.46;
            targetClip = 'Walk';
            s.dustTimer += dt;
            if (s.dustTimer > 0.22) { s.dustTimer = 0; spawnDust(charX + 0.1, 0.05, 0, 1, 0.35); }
          } else if (st < 2.08) {
            const p = easeOutCubic((st - 1.75) / 0.33);
            charYaw = -Math.PI * 0.46 * (1 - p) - 0.16 * p;
            targetClip = 'Salute';
          } else if (st < 3.15) {
            targetClip = 'Wave';
          } else if (!arrivalDoneRef.current) {
            arrivalDoneRef.current = true;
            cur.onArrivalComplete();
          }
        } else if (cur.entranceType === 'rope-swing') {
          showRope = true;
          const pivotX = HOME_X - 0.4, pivotY = 4.6, len = 3.2;
          if (st < 1.25) {
            const p = easeInOutCubic(st / 1.25);
            const ang = -0.8 * (1 - p) + Math.sin(p * Math.PI) * 0.18;
            const ex = pivotX - Math.sin(ang) * len;
            const ey = pivotY - Math.cos(ang) * len;
            ropeGroup.position.set((pivotX + ex) * 0.5, (pivotY + ey) * 0.5, -0.05);
            ropeGroup.rotation.z = -ang;
            charX = ex; charY = Math.max(0.25, ey - 1.05);
            activeExpr = 'excited';
          } else if (st < 1.92) {
            const p = (st - 1.25) / 0.67;
            charY = Math.max(0, 0.72 * (1 - easeOutBack(p)));
            if (p > 0.72 && p < 0.78) { s.shake = 0.05; spawnDust(HOME_X, 0.05, 0, 7); spawnDust(HOME_X, 0.35, 0, 6, 0, true); }
            ropeGroup.position.set(pivotX + 1.1 * p, pivotY + p * 2.2, -0.05);
            activeExpr = 'laughing';
          } else if (st < 3.45) {
            showRope = false; targetClip = 'Wave'; activeExpr = 'happy';
          } else if (!arrivalDoneRef.current) {
            arrivalDoneRef.current = true;
            cur.onArrivalComplete();
          }
        }
      } else if (cur.state === 'GOODBYE') {
        if (st < 0.95) { targetClip = 'Salute'; activeExpr = 'goodbye'; }
        else if (st < 1.85) { targetClip = 'Wave'; activeExpr = 'happy'; }
        else if (st < 3.55) {
          const turnP = easeOutCubic(clamp((st - 1.85) / 0.28, 0, 1));
          const walkP = easeInCubic((st - 1.85) / 1.7);
          charYaw = turnP * (Math.PI * 0.46);
          charX = HOME_X + walkP * 3.45;
          targetClip = 'Walk';
        } else if (!goodbyeDoneRef.current) {
          goodbyeDoneRef.current = true;
          cur.onGoodbyeComplete();
        }
      } else {
        s.portalAlpha = damp(s.portalAlpha, 0, 8, dt);
      }

      if (jeepRoot) jeepRoot.visible = showJeep;
      if (showJeep && st < 3.45) beamMat.uniforms.uOpacity.value = 0.28;
      ropeGroup.visible = showRope;
      portalMat.opacity = s.portalAlpha;
      portalRing.position.x = HOME_X;
      portalRing.scale.setScalar(s.portalScale);

      const auraWant = cur.state === 'THINKING' || cur.state === 'SPEAKING' || cur.state === 'CELEBRATING' ? 0.55 : 0.0;
      s.auraAlpha = damp(s.auraAlpha, auraWant, 7, dt);
      auraMat.opacity = s.auraAlpha * (0.68 + 0.32 * Math.sin(elapsed * 3.8));
      auraRing.position.x = HOME_X;
      auraRing.scale.setScalar(1.0 + 0.06 * Math.sin(elapsed * 2.4));

      // Step AnimationMixer & crossfade smoothly
      if (mixer) {
        switchClip(targetClip);
        mixer.update(dt);
      }

      if (charRoot) {
        charRoot.position.set(charX, charY, charZ);
        charRoot.rotation.y = damp(charRoot.rotation.y, charYaw, 10, dt);
        charRoot.scale.set(charScale * (2 - squashY), charScale * squashY, charScale * (2 - squashY));
      }

      // Layered procedural eye/head cursor tracking + saccadic life!
      if (elapsed > s.nextSacAt) {
        s.sacX = (Math.random() - 0.5) * 0.35;
        s.sacY = (Math.random() - 0.5) * 0.20;
        s.nextSacAt = elapsed + 1.5 + Math.random() * 2.5;
      }
      const pMag = Math.hypot(pointerTargetRef.current.x, pointerTargetRef.current.y);
      const wantPx = cur.pointerEnabled ? pointerTargetRef.current.x + (pMag < 0.06 ? s.sacX : 0) : 0;
      const wantPy = cur.pointerEnabled ? pointerTargetRef.current.y + (pMag < 0.06 ? s.sacY : 0) : 0;
      s.px = damp(s.px, clamp(wantPx, -1, 1), 10, dt);
      s.py = damp(s.py, clamp(wantPy, -1, 1), 10, dt);

      const mTarget = exprMorphTargets(activeExpr);

      // Apply all facial deltas in Head / Neck anatomical space (zero bone-roll spin!)
      if (bones['Head']) {
        _tmpEuler.set(s.py * 0.14, s.px * 0.28, mTarget.headTilt, 'YXZ');
        _tmpQ.setFromEuler(_tmpEuler);
        bones['Head'].quaternion.premultiply(_tmpQ);
      }
      _tmpEuler.set(s.py * 0.16, s.px * 0.24, 0, 'YXZ');
      _tmpQ.setFromEuler(_tmpEuler);
      if (bones['EyeL'] && restQ['EyeL']) {
        bones['EyeL'].quaternion.copy(restQ['EyeL']).premultiply(_tmpQ);
      }
      if (bones['EyeR'] && restQ['EyeR']) {
        bones['EyeR'].quaternion.copy(restQ['EyeR']).premultiply(_tmpQ);
      }

      // Natural rapid blinking (double-blink chance!) via EyelidBoneL/R + attached lashes
      if (elapsed >= s.nextBlinkAt && s.blinkPhase < 0) {
        s.blinkPhase = 0;
        s.doubleBlink = Math.random() < 0.24;
      }
      if (s.blinkPhase >= 0) {
        s.blinkPhase += dt;
        const bDur = 0.15;
        if (s.blinkPhase < bDur) {
          const n = s.blinkPhase / bDur;
          s.blinkAmt = n < 0.4 ? easeInCubic(n / 0.4) : 1 - easeOutCubic((n - 0.4) / 0.6);
        } else if (s.doubleBlink) {
          s.doubleBlink = false; s.blinkPhase = -0.04; s.blinkAmt = 0;
        } else {
          s.blinkPhase = -1; s.blinkAmt = 0; s.nextBlinkAt = elapsed + 2.4 + Math.random() * 3.4;
        }
      }
      const lidClose = clamp(s.blinkAmt + mTarget.lidSquint * 0.52, 0, 1) * 1.48;
      _tmpQ.setFromAxisAngle(_xAxis, lidClose);
      if (bones['EyelidBoneL'] && restQ['EyelidBoneL']) {
        bones['EyelidBoneL'].quaternion.copy(restQ['EyelidBoneL']).premultiply(_tmpQ);
      }
      if (bones['EyelidBoneR'] && restQ['EyelidBoneR']) {
        bones['EyelidBoneR'].quaternion.copy(restQ['EyelidBoneR']).premultiply(_tmpQ);
      }

      s.browY = damp(s.browY, mTarget.browY, 12, dt);
      s.browTilt = damp(s.browTilt, mTarget.browTilt, 12, dt);
      if (bones['BrowBoneL'] && restQ['BrowBoneL'] && restPos['BrowBoneL']) {
        bones['BrowBoneL'].position.y = restPos['BrowBoneL'].y + s.browY;
        _tmpQ.setFromAxisAngle(_zAxis, s.browTilt);
        bones['BrowBoneL'].quaternion.copy(restQ['BrowBoneL']).premultiply(_tmpQ);
      }
      if (bones['BrowBoneR'] && restQ['BrowBoneR'] && restPos['BrowBoneR']) {
        bones['BrowBoneR'].position.y = restPos['BrowBoneR'].y + s.browY;
        _tmpQ.setFromAxisAngle(_zAxis, -s.browTilt);
        bones['BrowBoneR'].quaternion.copy(restQ['BrowBoneR']).premultiply(_tmpQ);
      }

      // Lip-sync driven mouth open/teeth + glTF Morph Targets!
      const speaking = cur.isSpeakingAudio || cur.isSpeechTextPulse;
      let speakOpen = 0;
      if (speaking) {
        if (cur.lipSyncPulse !== s.lastPulse) {
          s.lastPulse = cur.lipSyncPulse;
          s.mouthPhase = 1.0;
        } else {
          s.mouthPhase = 0.5 + 0.5 * Math.sin(elapsed * 16.5);
        }
        speakOpen = clamp(s.mouthPhase, 0.18, 1.0);
      }

      s.smileM = damp(s.smileM, mTarget.smile, 10, dt);
      s.cheekM = damp(s.cheekM, mTarget.cheek, 10, dt);
      s.jawM = damp(s.jawM, Math.max(mTarget.jaw, speakOpen), 14, dt);
      s.frownM = damp(s.frownM, mTarget.frown, 10, dt);
      const speakOMouth = speaking ? clamp(0.18 + 0.28 * Math.sin(elapsed * 9.2), 0, 0.5) : 0;
      s.oMouthM = damp(s.oMouthM, Math.max(mTarget.oMouth, speakOMouth), 12, dt);
      s.browRaiseM = damp(s.browRaiseM, mTarget.browRaise, 12, dt);
      s.browFrownM = damp(s.browFrownM, mTarget.browFrown, 12, dt);

      const blinkV = clamp(s.blinkAmt + mTarget.lidSquint * 0.45, 0, 1);
      for (const hm of headMeshes) {
        const dict = hm.morphTargetDictionary;
        const inf = hm.morphTargetInfluences;
        if (!dict || !inf) continue;
        if (dict['smile'] !== undefined) inf[dict['smile']!] = clamp(s.smileM, 0, 1);
        if (dict['cheek_puff'] !== undefined) inf[dict['cheek_puff']!] = clamp(s.cheekM, 0, 1);
        if (dict['jaw_open'] !== undefined) inf[dict['jaw_open']!] = clamp(s.jawM, 0, 1);
        if (dict['frown'] !== undefined) inf[dict['frown']!] = clamp(s.frownM, 0, 1);
        if (dict['o_mouth'] !== undefined) inf[dict['o_mouth']!] = clamp(s.oMouthM, 0, 1);
        if (dict['brow_raise'] !== undefined) inf[dict['brow_raise']!] = clamp(s.browRaiseM, 0, 1);
        if (dict['brow_frown'] !== undefined) inf[dict['brow_frown']!] = clamp(s.browFrownM, 0, 1);
        if (dict['blink_l'] !== undefined) inf[dict['blink_l']!] = blinkV;
        if (dict['blink_r'] !== undefined) inf[dict['blink_r']!] = blinkV;
      }
      const openAmt = Math.max(speakOpen, mTarget.jaw > 0.35 ? mTarget.jaw : 0);
      const showOpen = openAmt > 0.14;
      if (bones['MouthBone']) {
        // MouthBone points +Z in Blender -> +Y in glTF, so bone local Y is vertical height
        const sy = showOpen ? clamp(0.55 + openAmt * 0.72, 0.5, 1.25) : 0.0001;
        bones['MouthBone'].scale.set(showOpen ? 1 : 0.0001, sy, showOpen ? 1 : 0.0001);
      }
      if (bones['TeethBone']) {
        bones['TeethBone'].scale.setScalar(showOpen ? 1 : 0.0001);
      }
      if (mouthOpenObj) mouthOpenObj.visible = showOpen;
      if (mouthTeethObj) mouthTeethObj.visible = showOpen;
      if (mouthSmileObj) mouthSmileObj.visible = !showOpen;

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    const onVis = () => {
      if (document.hidden) window.cancelAnimationFrame(rafId);
      else if (!disposed) { timer.reset(); rafId = window.requestAnimationFrame(animate); }
    };
    document.addEventListener('visibilitychange', onVis);

    if (propsRef.current.reducedMotion) animate();
    else rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      ro.disconnect();
      timer.dispose();
      shadowCatcherGeo.dispose();
      shadowCatcherMat.dispose();
      portalGeo.dispose();
      portalMat.dispose();
      auraGeo.dispose();
      auraMat.dispose();
      ropeGeo.dispose();
      ropeMat.dispose();
      dustGeo.dispose();
      dustPool.forEach((p) => p.mat.dispose());
      beamGeo.dispose();
      beamMat.dispose();
      if (charRoot) {
        charRoot.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            m.geometry?.dispose();
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            mats.forEach((mm) => mm?.dispose());
          }
        });
      }
      if (jeepRoot) {
        jeepRoot.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            m.geometry?.dispose();
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            mats.forEach((mm) => mm?.dispose());
          }
        });
      }
      scene.environment = null;
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) container.removeChild(canvas);
    };
  }, [state === 'HIDDEN', glbFailed]);

  if (glbFailed) {
    return <Explorer25DStage {...props} />;
  }

  const edgeFade = state === 'ARRIVING' || state === 'GOODBYE';

  return (
    <div
      ref={containerRef}
      style={
        edgeFade
          ? {
              maskImage: 'linear-gradient(to right, transparent 0%, black 16%, black 100%)',
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 16%, black 100%)',
            }
          : undefined
      }
      className={`relative select-none pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
}
