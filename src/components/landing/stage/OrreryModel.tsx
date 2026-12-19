'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useMuseoGLTF } from './gltfConfig';
import {
  ORRERY_CENTER_OFFSET_Y,
  ORRERY_MODEL_URL,
  ORRERY_PLANETS,
  ORRERY_WORLD_MIN_Y,
  type OrreryPlanetId,
} from './orreryData';
import {
  createAtmosphereMaterial,
  createBrassGearGeometry,
  createBrushedBrassMaps,
  createContactShadowTexture,
  createMahoganyMaps,
  createMiniMoonTexture,
  createRadialRingGeometry,
  createSaturnRingTexture,
  createSolarCoronaMaterial,
  createSolarPhotosphereMaterial,
  createTwinkleStarTexture,
  createUranusRingTexture,
} from './orreryProcedural';
import { useThreeTimer } from './useThreeTimer';

interface OrreryModelProps {
  /** Base playback toggle */
  playing: boolean;
  /** User speed multiplier (0.25 .. 8) */
  speed: number;
  /** Selected planet ID whose orbital ring & target reticle highlight in cadmium yellow */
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

interface PlanetEnhancement {
  baseWorldRadius: number;
  scaleBoost: number;
  roughness: number;
  metalness: number;
  spinSpeed: number;
  atmoColor?: string;
  atmoIntensity?: number;
}

/**
 * Calibrated planetary scale hierarchy & PBR tuning:
 * Upgrades the originally uniform/tiny GLB beads into a legible astronomical sculpture
 * while seating every enlarged globe cleanly inside a turned brass socket ferrule.
 */
const PLANET_ENHANCE: Record<OrreryPlanetId, PlanetEnhancement> = {
  mercury: { baseWorldRadius: 0.0196, scaleBoost: 1.08, roughness: 0.84, metalness: 0.04, spinSpeed: 0.16 },
  venus:   { baseWorldRadius: 0.0315, scaleBoost: 1.12, roughness: 0.56, metalness: 0.02, spinSpeed: -0.08, atmoColor: '#F2C98A', atmoIntensity: 0.42 },
  earth:   { baseWorldRadius: 0.0329, scaleBoost: 1.24, roughness: 0.44, metalness: 0.06, spinSpeed: 0.55, atmoColor: '#6EB4FF', atmoIntensity: 0.62 },
  mars:    { baseWorldRadius: 0.0255, scaleBoost: 1.16, roughness: 0.86, metalness: 0.03, spinSpeed: 0.52, atmoColor: '#E08458', atmoIntensity: 0.28 },
  jupiter: { baseWorldRadius: 0.0327, scaleBoost: 1.62, roughness: 0.52, metalness: 0.02, spinSpeed: 0.95, atmoColor: '#E8CFA8', atmoIntensity: 0.28 },
  saturn:  { baseWorldRadius: 0.0323, scaleBoost: 1.44, roughness: 0.50, metalness: 0.02, spinSpeed: 0.86, atmoColor: '#EDD9AC', atmoIntensity: 0.26 },
  neptune: { baseWorldRadius: 0.0281, scaleBoost: 1.32, roughness: 0.46, metalness: 0.04, spinSpeed: 0.68, atmoColor: '#5B8BFF', atmoIntensity: 0.52 },
  uranus:  { baseWorldRadius: 0.0313, scaleBoost: 1.26, roughness: 0.48, metalness: 0.03, spinSpeed: -0.62, atmoColor: '#9CE4EC', atmoIntensity: 0.44 },
};

// Exact GLB coordinates verified from public/models/orrery.glb
const STALK_TOP_LOCAL_Z = 0.24715;
const STALK_FOOT_LOCAL_Z = 0.038;
const STAR_DISC_WORLD_Y = -0.0873;
const WOOD_RIM_TOP_Y = -0.0552;
const TRIPOD_FEET_POS: [number, number][] = [
  [1.1742, -0.0002],
  [-0.5869, 1.0170],
  [-0.5873, -1.0168],
];

const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Museum-grade upgraded Solar System Orrery powered by /models/orrery.glb:
 * - Procedural brushed antique-brass & hand-rubbed mahogany PBR maps
 * - Animated GLSL solar photosphere (convection granulation + limb darkening) & soft corona halo
 * - True radial-UV translucent Saturn rings (Cassini Division & Encke Gap, zero clipping) + Uranus rings
 * - Enlarged planetary hierarchy with brass stalk ferrules, track carriages, Fresnel atmospheres & spin
 * - Earth's articulated brass Moon arm with orbiting cratered Moon
 * - Exposed 4-gear counter-rotating brass planetary gear train beneath the Sun spindle
 * - 120-tick instanced graduated ecliptic compass ring + 12 brass house studs on mahogany rim
 * - Twinkling celestial micro-starfield hovering above the midnight-blue bowl disc
 * - 3 antique-brass tripod leveling pads + soft floor contact AO shadows
 * - Dynamic #FFD400 selection reticle, orbital track highlight, and radial ephemeris sightline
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
  const solarLightRef = useRef<THREE.PointLight>(null);
  const gearRefs = useRef<(THREE.Mesh | null)[]>([]);
  const moonPivotRef = useRef<THREE.Group | null>(null);
  const planetSpinRefs = useRef<Array<{ obj: THREE.Object3D; speed: number }>>([]);
  const reticleRefs = useRef<Record<string, THREE.Group>>({});
  const sunTimeRef = useRef(0);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onBoundsRef = useRef(onBoundsChange);
  onBoundsRef.current = onBoundsChange;

  // Procedural PBR textures, shaders & reusable geometries (all cleanly disposed on unmount)
  const assets = useMemo(() => {
    const brassMaps = createBrushedBrassMaps(512);
    const woodMaps = createMahoganyMaps(512);
    const saturnRingTex = createSaturnRingTexture();
    const uranusRingTex = createUranusRingTexture();
    const contactShadowTex = createContactShadowTexture(256);
    const twinkleStarTex = createTwinkleStarTexture(64);
    const moonTex = createMiniMoonTexture(128);

    const solarMat = createSolarPhotosphereMaterial();
    const coronaMat = createSolarCoronaMaterial();

    const turnedBrassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.84, 0.56, 0.14),
      metalness: 0.96,
      roughness: 0.24,
      bumpMap: brassMaps.bumpMap,
      bumpScale: 0.0022,
      roughnessMap: brassMaps.roughnessMap,
      envMapIntensity: 1.38,
    });

    const agedBronzeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.58, 0.36, 0.10),
      metalness: 0.94,
      roughness: 0.32,
      bumpMap: brassMaps.bumpMap,
      bumpScale: 0.003,
      roughnessMap: brassMaps.roughnessMap,
      envMapIntensity: 1.2,
    });

    const activeAccentMat = new THREE.MeshBasicMaterial({
      color: '#FFD400',
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });

    const inactiveTrackMat = new THREE.MeshBasicMaterial({
      color: '#EDE9E0',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });

    const saturnRingMat = new THREE.MeshStandardMaterial({
      map: saturnRingTex,
      transparent: true,
      alphaTest: 0.02,
      side: THREE.DoubleSide,
      roughness: 0.62,
      metalness: 0.02,
      depthWrite: false,
      envMapIntensity: 0.55,
    });

    const uranusRingMat = new THREE.MeshBasicMaterial({
      map: uranusRingTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      opacity: 0.72,
    });

    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.5,
    });

    const contactMainMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });

    const contactFootMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    });

    // Exposed 4-gear central clockwork stack around the Sun pedestal column (r = 0.048..0.155)
    const gears = [
      { geo: createBrassGearGeometry({ teeth: 36, outerRadius: 0.148, innerRadius: 0.056, thickness: 0.009, spokes: 8 }), y: -0.072, speed: 0.12, mat: agedBronzeMat },
      { geo: createBrassGearGeometry({ teeth: 28, outerRadius: 0.122, innerRadius: 0.052, thickness: 0.008, spokes: 6 }), y: -0.056, speed: -0.24, mat: turnedBrassMat },
      { geo: createBrassGearGeometry({ teeth: 22, outerRadius: 0.098, innerRadius: 0.046, thickness: 0.008, spokes: 5 }), y: -0.040, speed: 0.42, mat: agedBronzeMat },
      { geo: createBrassGearGeometry({ teeth: 18, outerRadius: 0.078, innerRadius: 0.040, thickness: 0.007, spokes: 4 }), y: -0.024, speed: -0.68, mat: turnedBrassMat },
    ];

    // Reusable procedural helper geometries
    const ferruleCupGeo = new THREE.CylinderGeometry(0.0115, 0.0062, 0.011, 18);
    ferruleCupGeo.rotateX(Math.PI / 2);
    const ferrulePinGeo = new THREE.CylinderGeometry(0.0044, 0.0044, 0.032, 12);
    ferrulePinGeo.rotateX(Math.PI / 2);
    const carriageGeo = new THREE.CylinderGeometry(0.010, 0.013, 0.009, 16);
    carriageGeo.rotateX(Math.PI / 2);
    const moonArmGeo = new THREE.CylinderGeometry(0.0014, 0.0014, 0.068, 8);
    moonArmGeo.rotateZ(Math.PI / 2);
    const moonSphereGeo = new THREE.SphereGeometry(0.0105, 18, 18);
    const saturnRingGeo = createRadialRingGeometry(0.0465 * 1.28, 0.0465 * 2.34, 96);
    const uranusRingGeo = createRadialRingGeometry(0.0395 * 1.32, 0.0395 * 1.88, 64);
    const atmoSphereGeo = new THREE.SphereGeometry(1, 24, 24);
    const coronaSphereGeo = new THREE.SphereGeometry(0.188, 32, 32);
    const tickGeo = new THREE.BoxGeometry(0.0045, 0.0022, 0.026);
    const studGeo = new THREE.CylinderGeometry(0.009, 0.012, 0.0065, 12);
    const padGeo = new THREE.CylinderGeometry(0.042, 0.056, 0.012, 24);
    const padRingGeo = new THREE.TorusGeometry(0.049, 0.0028, 8, 28);
    const shadowMainGeo = new THREE.PlaneGeometry(2.85, 2.85);
    const shadowFootGeo = new THREE.PlaneGeometry(0.42, 0.42);
    const bezelRimGeo = new THREE.TorusGeometry(1.012, 0.006, 10, 128);
    const outerLipGeo = new THREE.TorusGeometry(1.072, 0.0055, 10, 128);

    // Twinkling celestial micro-starfield hovering just above the midnight-blue bowl disc
    const starCount = 190;
    const starPos = new Float32Array(starCount * 3);
    const starPhase = new Float32Array(starCount);
    const starColors = new Float32Array(starCount * 3);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      const h1 = Math.sin(i * 12.9898 + 1.2) * 43758.5453;
      const h2 = Math.sin(i * 78.233 + 3.7) * 43758.5453;
      const h3 = Math.sin(i * 39.425 + 8.1) * 43758.5453;
      const u1 = h1 - Math.floor(h1);
      const u2 = h2 - Math.floor(h2);
      const u3 = h3 - Math.floor(h3);
      const r = 0.165 + Math.sqrt(u1) * 0.80;
      const a = u2 * Math.PI * 2;
      starPos[i * 3] = Math.cos(a) * r;
      starPos[i * 3 + 1] = STAR_DISC_WORLD_Y + 0.003 + u3 * 0.003;
      starPos[i * 3 + 2] = Math.sin(a) * r;
      starPhase[i] = u3 * Math.PI * 2;
      if (u3 > 0.72) tmpCol.set('#FFDFA0');
      else if (u3 < 0.25) tmpCol.set('#B4D4FF');
      else tmpCol.set('#F5F2EA');
      starColors[i * 3] = tmpCol.r;
      starColors[i * 3 + 1] = tmpCol.g;
      starColors[i * 3 + 2] = tmpCol.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMap: { value: twinkleStarTex },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = color;
          vTwinkle = 0.45 + 0.55 * sin(uTime * 1.9 + aPhase * 6.2831);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp((18.0 + 10.0 * vTwinkle) / max(1.0, -mv.z), 2.5, 9.5);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          float a = tex.a * (0.48 + 0.52 * vTwinkle);
          if (a < 0.02) discard;
          gl_FragColor = vec4(vColor * tex.rgb * (0.75 + 0.45 * vTwinkle), a);
        }
      `,
    });

    // Reusable orbital ring geometries (floor rail + planet equatorial highlight)
    const orbitRingGeos: Record<string, THREE.TorusGeometry> = {};
    for (const p of ORRERY_PLANETS) {
      orbitRingGeos[p.id] = new THREE.TorusGeometry(p.orbitRadius, 0.0026, 8, 96);
    }

    return {
      brassMaps,
      woodMaps,
      saturnRingTex,
      uranusRingTex,
      contactShadowTex,
      twinkleStarTex,
      moonTex,
      solarMat,
      coronaMat,
      turnedBrassMat,
      agedBronzeMat,
      activeAccentMat,
      inactiveTrackMat,
      saturnRingMat,
      uranusRingMat,
      moonMat,
      contactMainMat,
      contactFootMat,
      gears,
      ferruleCupGeo,
      ferrulePinGeo,
      carriageGeo,
      moonArmGeo,
      moonSphereGeo,
      saturnRingGeo,
      uranusRingGeo,
      atmoSphereGeo,
      coronaSphereGeo,
      tickGeo,
      studGeo,
      padGeo,
      padRingGeo,
      shadowMainGeo,
      shadowFootGeo,
      bezelRimGeo,
      outerLipGeo,
      starGeo,
      starMat,
      orbitRingGeos,
    };
  }, []);

  // Clone scene graph, upgrade materials non-destructively, attach ferrules, rings, Moon, atmospheres & reticles
  const { clonedScene, disposedMaterials, disposedGeos, planetSpinList, builtReticles } = useMemo(() => {
    const clone = scene.clone(true);
    const createdMats: THREE.Material[] = [];
    const createdGeos: THREE.BufferGeometry[] = [];
    const spins: Array<{ obj: THREE.Object3D; speed: number }> = [];
    const reticles: Record<string, THREE.Group> = {};

    const nodeByNorm = new Map<string, THREE.Object3D>();
    clone.traverse((node) => {
      if (node.name) nodeByNorm.set(normName(node.name), node);

      if (!(node as THREE.Mesh).isMesh) return;
      const mesh = node as THREE.Mesh;
      mesh.castShadow = false;
      mesh.receiveShadow = false;

      // Replace flat GLB Sun material with animated GLSL photosphere shader
      if (normName(mesh.name) === 'sun0') {
        mesh.material = assets.solarMat;
        return;
      }

      // Hide original clipped opaque Saturn ring washer (replaced with radial-UV Cassini ring)
      if (normName(mesh.name) === 'p6rings0') {
        mesh.visible = false;
        return;
      }

      const cloneAndTune = (mat: THREE.Material): THREE.Material => {
        const cloned = mat.clone();
        createdMats.push(cloned);

        if (cloned instanceof THREE.MeshStandardMaterial) {
          const matName = cloned.name || '';
          if (matName === 'Gold001') {
            cloned.color.setRGB(0.88, 0.59, 0.16);
            cloned.metalness = 0.92;
            cloned.roughness = 0.29;
            cloned.bumpMap = assets.brassMaps.bumpMap;
            cloned.bumpScale = 0.0022;
            cloned.roughnessMap = assets.brassMaps.roughnessMap;
            cloned.envMapIntensity = 1.62;
          } else if (matName === 'wood') {
            cloned.metalness = 0.05;
            cloned.roughness = 0.48;
            cloned.bumpMap = assets.woodMaps.bumpMap;
            cloned.bumpScale = 0.003;
            cloned.roughnessMap = assets.woodMaps.roughnessMap;
            cloned.aoMapIntensity = 0.85;
            cloned.envMapIntensity = 0.9;
          } else if (matName === 'stars') {
            // Deep velvet enamel night-sky disc: eliminates washed-out glare streak so stars pop sharply
            cloned.metalness = 0.0;
            cloned.roughness = 0.88;
            cloned.emissiveIntensity = 1.95;
            cloned.aoMapIntensity = 0.72;
            cloned.envMapIntensity = 0.16;
          } else {
            const pMatch = ORRERY_PLANETS.find((p) => p.id === normName(matName));
            const spec = pMatch ? PLANET_ENHANCE[pMatch.id] : null;
            cloned.metalness = spec?.metalness ?? 0.04;
            cloned.roughness = spec?.roughness ?? 0.52;
            cloned.envMapIntensity = 0.92;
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

    // Enhance every planet arm with brass socket ferrules, track carriages, scale hierarchy, spin, atmospheres & special features
    let foundMoonPivot: THREE.Group | null = null;
    for (const planet of ORRERY_PLANETS) {
      const stkNode = nodeByNorm.get(normName(planet.nodeName));
      if (!stkNode) continue;

      const pPrefix = planet.nodeName.split('.')[0]; // p1..p8
      const planetNode = nodeByNorm.get(normName(`${pPrefix}.${planet.id}`));
      if (!planetNode) continue;

      const spec = PLANET_ENHANCE[planet.id];
      const origPos = planetNode.position.clone();
      const newRadius = spec.baseWorldRadius * spec.scaleBoost;

      // Scale planet cleanly around its center and lift slightly so bottom pole seats into brass ferrule
      planetNode.scale.multiplyScalar(spec.scaleBoost);
      const liftedZ = STALK_TOP_LOCAL_Z + newRadius - 0.002;
      planetNode.position.set(origPos.x, origPos.y, liftedZ);

      // Register child globe mesh for gentle axial self-spin
      const globeChild = planetNode.children[0];
      if (globeChild) {
        spins.push({ obj: globeChild, speed: spec.spinSpeed });
      }

      // Turned brass mounting ferrule cup + pin bridging top of stalk cleanly into planet bottom pole
      const cup = new THREE.Mesh(assets.ferruleCupGeo, assets.turnedBrassMat);
      cup.position.set(origPos.x, origPos.y, STALK_TOP_LOCAL_Z + 0.002);
      stkNode.add(cup);

      const pin = new THREE.Mesh(assets.ferrulePinGeo, assets.agedBronzeMat);
      pin.position.set(origPos.x, origPos.y, STALK_TOP_LOCAL_Z + newRadius * 0.52);
      stkNode.add(pin);

      // Sliding brass track carriage collar seated on starfield track rail
      const radialLen = Math.hypot(origPos.x, origPos.y);
      if (radialLen > 0.001) {
        const footScale = (radialLen - 0.048) / radialLen;
        const carriage = new THREE.Mesh(assets.carriageGeo, assets.agedBronzeMat);
        carriage.position.set(origPos.x * footScale, origPos.y * footScale, STALK_FOOT_LOCAL_Z);
        stkNode.add(carriage);
      }

      // Subtle atmospheric Fresnel scattering rim shell
      if (spec.atmoColor) {
        const atmoMat = createAtmosphereMaterial(spec.atmoColor, spec.atmoIntensity ?? 0.45);
        createdMats.push(atmoMat);
        const atmo = new THREE.Mesh(assets.atmoSphereGeo, atmoMat);
        atmo.scale.setScalar(newRadius * 1.075);
        atmo.position.set(origPos.x, origPos.y, liftedZ);
        stkNode.add(atmo);
      }

      // Translucent radial-UV Cassini-division rings for Saturn
      if (planet.id === 'saturn') {
        const satRing = new THREE.Mesh(assets.saturnRingGeo, assets.saturnRingMat);
        satRing.position.set(origPos.x, origPos.y, liftedZ);
        satRing.rotation.set(0.466, -0.18, 0.25); // 26.7 deg axial tilt
        stkNode.add(satRing);
      }

      // Delicate sideways gossamer ring for Uranus
      if (planet.id === 'uranus') {
        const uraRing = new THREE.Mesh(assets.uranusRingGeo, assets.uranusRingMat);
        uraRing.position.set(origPos.x, origPos.y, liftedZ);
        uraRing.rotation.set(1.42, 0.2, 0.1);
        stkNode.add(uraRing);
      }

      // Earth's articulated mini brass Moon arm & orbiting cratered Moon
      if (planet.id === 'earth') {
        const pivot = new THREE.Group();
        pivot.position.set(origPos.x, origPos.y, liftedZ);
        pivot.rotation.set(0.22, -0.12, 0);

        const arm = new THREE.Mesh(assets.moonArmGeo, assets.turnedBrassMat);
        arm.position.set(0.034, 0, 0);
        pivot.add(arm);

        const moon = new THREE.Mesh(assets.moonSphereGeo, assets.moonMat);
        moon.position.set(0.068, 0, 0);
        pivot.add(moon);

        stkNode.add(pivot);
        foundMoonPivot = pivot;
      }

      // Dynamic #FFD400 selection target reticle + radial ephemeris ray (moves natively with arm!)
      const retGroup = new THREE.Group();
      const targetGeo = new THREE.TorusGeometry(newRadius * 1.48, 0.0022, 8, 40);
      createdGeos.push(targetGeo);
      const targetRing = new THREE.Mesh(targetGeo, assets.activeAccentMat);
      targetRing.position.set(origPos.x, origPos.y, liftedZ);
      retGroup.add(targetRing);

      // Subtle hairline ephemeris ray connecting central Sun column to selected planet
      if (radialLen > 0.14) {
        const rayStart = 0.132;
        const rayEnd = radialLen - newRadius * 1.5;
        if (rayEnd > rayStart) {
          const lineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3((origPos.x / radialLen) * rayStart, (origPos.y / radialLen) * rayStart, liftedZ),
            new THREE.Vector3((origPos.x / radialLen) * rayEnd, (origPos.y / radialLen) * rayEnd, liftedZ),
          ]);
          createdGeos.push(lineGeo);
          const rayMat = new THREE.LineBasicMaterial({
            color: '#FFD400',
            transparent: true,
            opacity: 0.65,
          });
          createdMats.push(rayMat);
          retGroup.add(new THREE.Line(lineGeo, rayMat));
        }
      }

      retGroup.visible = false;
      stkNode.add(retGroup);
      reticles[planet.id] = retGroup;
    }

    // Store moon pivot on clone userData so effect sets ref cleanly without mutating during render
    clone.userData.__moonPivot = foundMoonPivot;

    return {
      clonedScene: clone,
      disposedMaterials: createdMats,
      disposedGeos: createdGeos,
      planetSpinList: spins,
      builtReticles: reticles,
    };
  }, [scene, assets]);

  // Keep imperative refs synced cleanly after commit
  useEffect(() => {
    planetSpinRefs.current = planetSpinList;
    reticleRefs.current = builtReticles;
    moonPivotRef.current = (clonedScene.userData.__moonPivot as THREE.Group | null) ?? null;
  }, [clonedScene, planetSpinList, builtReticles]);

  // Toggle active planet selection reticle visibility
  useEffect(() => {
    for (const planet of ORRERY_PLANETS) {
      const grp = builtReticles[planet.id];
      if (grp) grp.visible = selectedPlanetId === planet.id;
    }
  }, [selectedPlanetId, builtReticles]);

  // Populate instanced 120-tick ecliptic degree compass ring & 12 outer rim house studs
  const ticksMeshRef = useRef<THREE.InstancedMesh>(null);
  const studsMeshRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (ticksMeshRef.current) {
      const total = 120;
      for (let i = 0; i < total; i++) {
        const a = (i / total) * Math.PI * 2;
        const isMajor = i % 10 === 0; // every 30 deg
        const isMed = i % 5 === 0; // every 15 deg
        const lenScale = isMajor ? 1.55 : isMed ? 1.15 : 0.72;
        const r = 1.028;
        dummy.position.set(Math.cos(a) * r, WOOD_RIM_TOP_Y + 0.0012, Math.sin(a) * r);
        dummy.rotation.set(0, -a + Math.PI / 2, 0);
        dummy.scale.set(isMajor ? 1.35 : 0.85, 1, lenScale);
        dummy.updateMatrix();
        ticksMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      ticksMeshRef.current.instanceMatrix.needsUpdate = true;
    }
    if (studsMeshRef.current) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = 1.059;
        dummy.position.set(Math.cos(a) * r, WOOD_RIM_TOP_Y + 0.003, Math.sin(a) * r);
        dummy.rotation.set(0, -a, 0);
        dummy.scale.setScalar(i % 3 === 0 ? 1.18 : 0.88);
        dummy.updateMatrix();
        studsMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      studsMeshRef.current.instanceMatrix.needsUpdate = true;
    }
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

  // Dispose every created texture, shader, geometry & cloned material cleanly on unmount
  useEffect(() => {
    return () => {
      disposedMaterials.forEach((m) => m.dispose());
      disposedGeos.forEach((g) => g.dispose());
      assets.brassMaps.dispose();
      assets.woodMaps.dispose();
      assets.saturnRingTex.dispose();
      assets.uranusRingTex.dispose();
      assets.contactShadowTex.dispose();
      assets.twinkleStarTex.dispose();
      assets.moonTex.dispose();
      assets.solarMat.dispose();
      assets.coronaMat.dispose();
      assets.turnedBrassMat.dispose();
      assets.agedBronzeMat.dispose();
      assets.activeAccentMat.dispose();
      assets.inactiveTrackMat.dispose();
      assets.saturnRingMat.dispose();
      assets.uranusRingMat.dispose();
      assets.moonMat.dispose();
      assets.contactMainMat.dispose();
      assets.contactFootMat.dispose();
      assets.gears.forEach((g) => g.geo.dispose());
      assets.ferruleCupGeo.dispose();
      assets.ferrulePinGeo.dispose();
      assets.carriageGeo.dispose();
      assets.moonArmGeo.dispose();
      assets.moonSphereGeo.dispose();
      assets.saturnRingGeo.dispose();
      assets.uranusRingGeo.dispose();
      assets.atmoSphereGeo.dispose();
      assets.coronaSphereGeo.dispose();
      assets.tickGeo.dispose();
      assets.studGeo.dispose();
      assets.padGeo.dispose();
      assets.padRingGeo.dispose();
      assets.shadowMainGeo.dispose();
      assets.shadowFootGeo.dispose();
      assets.bezelRimGeo.dispose();
      assets.outerLipGeo.dispose();
      assets.starGeo.dispose();
      assets.starMat.dispose();
      Object.values(assets.orbitRingGeos).forEach((g) => g.dispose());
    };
  }, [assets, disposedMaterials, disposedGeos]);

  // Report true tripod pad floor Y & radius whenever scale/position updates
  useEffect(() => {
    const minY = (ORRERY_WORLD_MIN_Y - 0.008 + ORRERY_CENTER_OFFSET_Y) * scale + position[1];
    onBoundsRef.current?.({
      bottomY: minY,
      radius: 1.335 * scale,
    });
  }, [scale, position]);

  useFrame(() => {
    const dt = getDelta ? getDelta() : step().dt;
    const activeMotion = playing && motionEnabled;

    // Advance orbital clockwork mixer
    const mixer = mixerRef.current;
    const action = actionRef.current;
    if (mixer && action) {
      action.timeScale = activeMotion ? 0.25 * speed : 0;
      action.paused = !activeMotion;
      if (activeMotion) {
        mixer.update(dt);
      }
    }

    // Advance living shaders (solar plasma, corona shimmer, twinkling bowl stars) & mechanical sub-assemblies
    if (motionEnabled) {
      sunTimeRef.current += dt * (playing ? 1 + (speed - 1) * 0.12 : 0.35);
      assets.solarMat.uniforms.uTime.value = sunTimeRef.current;
      assets.coronaMat.uniforms.uTime.value = sunTimeRef.current;
      assets.starMat.uniforms.uTime.value = sunTimeRef.current;
      if (solarLightRef.current) {
        solarLightRef.current.intensity = 1.65 + Math.sin(sunTimeRef.current * 1.4) * 0.14;
      }
    }

    if (activeMotion) {
      const rate = 0.25 * speed;
      // Rotate central exposed planetary gear stack
      assets.gears.forEach((g, idx) => {
        const mesh = gearRefs.current[idx];
        if (mesh) mesh.rotation.y += dt * g.speed * (0.6 + speed * 0.55);
      });
      // Spin every planet on its own axis
      for (const entry of planetSpinRefs.current) {
        entry.obj.rotation.z += dt * entry.speed * rate * 2.4;
      }
      // Orbit Earth's mini Moon around Earth
      if (moonPivotRef.current) {
        moonPivotRef.current.rotation.z += dt * 2.2 * rate;
      }
    }

    if (autoDrift && activeMotion && rootRef.current) {
      rootRef.current.rotation.y += dt * 0.045;
    }
  });

  return (
    <group ref={rootRef} position={position} scale={scale}>
      {/* Vertical recentering ONLY — keeps x=0, z=0 strictly locked to Sun's true spin axis */}
      <group position={[0, ORRERY_CENTER_OFFSET_Y, 0]}>
        <primitive object={clonedScene} />

        {/* Soft volumetric additive Fresnel corona halo hugging the animated Sun photosphere */}
        <mesh
          geometry={assets.coronaSphereGeo}
          material={assets.coronaMat}
          position={[0, 0.1484, 0]}
          renderOrder={3}
        />

        {/* Living warm solar illumination casting golden highlights across brass gears & inner globes */}
        <pointLight
          ref={solarLightRef}
          position={[0, 0.1484, 0]}
          color="#FFD180"
          intensity={1.65}
          distance={2.8}
          decay={1.55}
        />

        {/* Exposed 4-gear counter-rotating brass planetary gear stack around the central spindle */}
        <group>
          {assets.gears.map((g, i) => (
            <mesh
              key={`gear-${i}`}
              ref={(el) => {
                gearRefs.current[i] = el;
              }}
              geometry={g.geo}
              material={g.mat}
              position={[0, g.y, 0]}
            />
          ))}
        </group>

        {/* Graduated ecliptic degree compass ring (120 instanced ticks) + 12 brass house studs */}
        <mesh
          geometry={assets.bezelRimGeo}
          material={assets.turnedBrassMat}
          position={[0, WOOD_RIM_TOP_Y + 0.002, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <mesh
          geometry={assets.outerLipGeo}
          material={assets.agedBronzeMat}
          position={[0, WOOD_RIM_TOP_Y + 0.001, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <instancedMesh
          ref={ticksMeshRef}
          args={[assets.tickGeo, assets.turnedBrassMat, 120]}
        />
        <instancedMesh
          ref={studsMeshRef}
          args={[assets.studGeo, assets.turnedBrassMat, 12]}
        />

        {/* Twinkling additive micro-starfield suspended softly above the midnight-blue disc */}
        <points geometry={assets.starGeo} material={assets.starMat} frustumCulled={false} />

        {/* Hairline calibrated orbital rings (active planet track glows bright cadmium yellow) */}
        <group position={[0, 0.125, 0]}>
          {ORRERY_PLANETS.map((planet) => {
            const isSelected = selectedPlanetId === planet.id;
            return (
              <mesh
                key={planet.id}
                geometry={assets.orbitRingGeos[planet.id]}
                material={isSelected ? assets.activeAccentMat : assets.inactiveTrackMat}
                rotation={[Math.PI / 2, 0, 0]}
                scale={isSelected ? [1, 1, 1.55] : [1, 1, 1]}
              />
            );
          })}
        </group>

        {/* Surface-seated recessed disc track glow for the selected planet */}
        {selectedPlanetId && assets.orbitRingGeos[selectedPlanetId] && (
          <mesh
            geometry={assets.orbitRingGeos[selectedPlanetId]}
            material={assets.activeAccentMat}
            position={[0, STAR_DISC_WORLD_Y + 0.0025, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[1, 1, 1.4]}
          />
        )}

        {/* 3 turned antique-brass leveling pads + soft contact AO shadow discs grounding each tripod leg */}
        {TRIPOD_FEET_POS.map(([fx, fz], idx) => (
          <group key={`foot-pad-${idx}`} position={[fx, ORRERY_WORLD_MIN_Y - 0.004, fz]}>
            <mesh geometry={assets.padGeo} material={assets.agedBronzeMat} />
            <mesh
              geometry={assets.padRingGeo}
              material={assets.turnedBrassMat}
              position={[0, 0.002, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            />
            <mesh
              geometry={assets.shadowFootGeo}
              material={assets.contactFootMat}
              position={[0, -0.0065, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              renderOrder={-1}
            />
          </group>
        ))}

        {/* Soft central grounding ambient occlusion disc beneath the mahogany bowl */}
        <mesh
          geometry={assets.shadowMainGeo}
          material={assets.contactMainMat}
          position={[0, ORRERY_WORLD_MIN_Y - 0.011, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={-2}
        />
      </group>
    </group>
  );
}
