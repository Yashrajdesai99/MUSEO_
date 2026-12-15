'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ANTIKYTHERA_OXIDATION_VERTEX,
  ANTIKYTHERA_OXIDATION_FRAGMENT,
} from './stageShaders';
import { createAstrolabeBezelTexture } from './stageProceduralTextures';
import { stageStateRef, useStageStore } from './stageStore';

/**
 * Kinematic Differential Gear Study (inspired by the Antikythera main drive train).
 * NOT claimed as a historically exact museum reproduction — all meshing tooth counts,
 * pitch radii, center distances, and Willis epicyclic ratios are verified below:
 *
 *   Module m = 0.024 world units · Pressure angle α = 20° (triangular Hellenistic profile)
 *   - Main Wheel G1:      z1 = 48  -> r_p1 = 0.576  (external sun/drive, center [0, 0, 0])
 *   - Pinion Wheel G2:    z2 = 24  -> r_p2 = 0.288  (external mesh w/ G1)
 *     Center distance d12 = m * (z1 + z2) / 2 = 0.864, ω2 = -ω1 * (z1 / z2) = -2 * ω1
 *   - Coaxial Pinion G2p: z2p = 16 -> r_p2p = 0.192 (bolted to G2 shaft at z=+0.082, ω2p = ω2)
 *   - Driven Wheel G3:    z3 = 32  -> r_p3 = 0.384  (external mesh w/ G2p at z=+0.082)
 *     Center distance d2p3 = m * (z2p + z3) / 2 = 0.576, ω3 = -ω2p * (z2p / z3) = +ω1
 *   - Fixed Internal Ring Gr: z_r = 64 -> r_pr = 0.768 (z = -0.095, ω_r = 0, inward teeth)
 *   - Epicyclic Planet Gp:    z_p = 16 -> r_pp = 0.192 (internal mesh w/ Gr)
 *     Carrier radius d_cp = m * (z_r - z_p) / 2 = 0.576
 *     Willis equation (internal mesh, stationary ring):
 *       ω_p_rel = -ω_c * (z_r / z_p) = -4 * ω_c
 */
const MODULE = 0.024;
const PRESSURE_ANGLE_DEG = 20;

const Z1 = 48;
const Z2 = 24;
const Z2P = 16;
const Z3 = 32;
const Z_RING = 64;
const Z_PLANET = 16;

const D12 = (MODULE * (Z1 + Z2)) / 2; // 0.864
const D2P3 = (MODULE * (Z2P + Z3)) / 2; // 0.576
const D_CARRIER = (MODULE * (Z_RING - Z_PLANET)) / 2; // 0.576

const ANGLE_12 = 0.68;
const ANGLE_23 = -2.28;

const G2_POS: [number, number] = [Math.cos(ANGLE_12) * D12, Math.sin(ANGLE_12) * D12];
const G3_POS: [number, number] = [
  G2_POS[0] + Math.cos(ANGLE_23) * D2P3,
  G2_POS[1] + Math.sin(ANGLE_23) * D2P3,
];

// Sharp triangular Hellenistic tooth profile with thin bevel catches
function buildExternalGearGeometry(teeth: number, depth: number, spokes: number): THREE.ExtrudeGeometry {
  const rp = (MODULE * teeth) / 2;
  const ra = rp + MODULE * 1.05;
  const rd = Math.max(0.06, rp - MODULE * 1.15);
  const step = (Math.PI * 2) / teeth;

  // Tapered triangular tooth flanks evocative of the surviving Athens fragments
  const halfRoot = step * 0.34;
  const halfTip = step * 0.075;

  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const p0x = Math.cos(a - halfRoot) * rd;
    const p0y = Math.sin(a - halfRoot) * rd;
    const p1x = Math.cos(a - halfTip) * ra;
    const p1y = Math.sin(a - halfTip) * ra;
    const p2x = Math.cos(a + halfTip) * ra;
    const p2y = Math.sin(a + halfTip) * ra;
    const p3x = Math.cos(a + halfRoot) * rd;
    const p3y = Math.sin(a + halfRoot) * rd;

    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);
    shape.lineTo(p1x, p1y);
    shape.lineTo(p2x, p2y);
    shape.lineTo(p3x, p3y);
  }
  shape.closePath();

  const bore = new THREE.Path();
  bore.absarc(0, 0, Math.max(0.048, rp * 0.14), 0, Math.PI * 2, true);
  shape.holes.push(bore);

  if (spokes > 0 && rd > 0.24) {
    const rInner = rp * 0.27;
    const rOuter = rd - MODULE * 1.7;
    const arcStep = (Math.PI * 2) / spokes;
    const pad = 0.2;
    for (let s = 0; s < spokes; s++) {
      const a0 = s * arcStep + pad;
      const a1 = (s + 1) * arcStep - pad;
      if (a1 <= a0) continue;
      const hole = new THREE.Path();
      hole.absarc(0, 0, rOuter, a0, a1, false);
      hole.lineTo(Math.cos(a1) * rInner, Math.sin(a1) * rInner);
      hole.absarc(0, 0, rInner, a1, a0, true);
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.center();
  return geo;
}

function buildInternalRingGeometry(teeth: number, depth: number): THREE.ExtrudeGeometry {
  const rp = (MODULE * teeth) / 2;
  const rOuterRim = rp + MODULE * 4.4;
  const rTipIn = rp - MODULE * 1.02;
  const rRootOut = rp + MODULE * 1.16;
  const step = (Math.PI * 2) / teeth;
  const halfRoot = step * 0.34;
  const halfTip = step * 0.075;

  const shape = new THREE.Shape();
  shape.absarc(0, 0, rOuterRim, 0, Math.PI * 2, false);

  const inner = new THREE.Path();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const p0x = Math.cos(a - halfRoot) * rRootOut;
    const p0y = Math.sin(a - halfRoot) * rRootOut;
    const p1x = Math.cos(a - halfTip) * rTipIn;
    const p1y = Math.sin(a - halfTip) * rTipIn;
    const p2x = Math.cos(a + halfTip) * rTipIn;
    const p2y = Math.sin(a + halfTip) * rTipIn;
    const p3x = Math.cos(a + halfRoot) * rRootOut;
    const p3y = Math.sin(a + halfRoot) * rRootOut;

    if (i === 0) inner.moveTo(p0x, p0y);
    else inner.lineTo(p0x, p0y);
    inner.lineTo(p1x, p1y);
    inner.lineTo(p2x, p2y);
    inner.lineTo(p3x, p3y);
  }
  inner.closePath();
  shape.holes.push(inner);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geo.center();
  return geo;
}

const RIVET_COUNT = 12;
const RIVET_RADIUS = (MODULE * Z_RING) / 2 + MODULE * 2.85;

export const GEAR_KINEMATICS_META = {
  module: MODULE,
  pressureAngleDeg: PRESSURE_ANGLE_DEG,
  externalPairRatio: `${Z1}:${Z2} (d=${D12.toFixed(3)})`,
  internalPlanetaryRatio: `Zr=${Z_RING} / Zp=${Z_PLANET} (d=${D_CARRIER.toFixed(3)})`,
};

export function AntikytheraGearTrain() {
  const rootRef = useRef<THREE.Group>(null);
  const g1Ref = useRef<THREE.Mesh>(null);
  const g2GroupRef = useRef<THREE.Group>(null);
  const g3Ref = useRef<THREE.Mesh>(null);
  const carrierRef = useRef<THREE.Group>(null);
  const planetRef = useRef<THREE.Mesh>(null);
  const ringGroupRef = useRef<THREE.Group>(null);
  const g1GroupRef = useRef<THREE.Group>(null);
  const g2AssemblyRef = useRef<THREE.Group>(null);
  const g3AssemblyRef = useRef<THREE.Group>(null);
  const guideShaft1Ref = useRef<THREE.Mesh>(null);
  const guideShaft2Ref = useRef<THREE.Mesh>(null);
  const guideShaft3Ref = useRef<THREE.Mesh>(null);
  const angleRef = useRef(0);
  const explodeProgressRef = useRef(0);

  const years = useStageStore((s) => s.corrosionYears);
  const gearExploded = useStageStore((s) => s.gearExploded);
  const orbitTarget = useStageStore((s) => s.orbitTarget);
  const motionEnabled = useStageStore((s) => s.stageMotionEnabled);

  const bezelTex = useMemo(() => createAstrolabeBezelTexture(1024), []);

  const geos = useMemo(
    () => ({
      g1: buildExternalGearGeometry(Z1, 0.054, 4),
      g2: buildExternalGearGeometry(Z2, 0.05, 0),
      g2p: buildExternalGearGeometry(Z2P, 0.046, 0),
      g3: buildExternalGearGeometry(Z3, 0.05, 4),
      ring: buildInternalRingGeometry(Z_RING, 0.068),
      planet: buildExternalGearGeometry(Z_PLANET, 0.048, 0),
      axle: new THREE.CylinderGeometry(0.036, 0.036, 0.25, 20),
      guideShaft: new THREE.CylinderGeometry(0.008, 0.008, 1.0, 10),
      collar: new THREE.CylinderGeometry(0.072, 0.078, 0.026, 6),
      rivet: new THREE.CylinderGeometry(0.017, 0.019, 0.032, 12),
      arm: new THREE.BoxGeometry(D_CARRIER + 0.09, 0.062, 0.022),
      bezelDisc: new THREE.RingGeometry(0.92, 1.38, 96),
      outerWireRing: new THREE.TorusGeometry(1.38, 0.012, 10, 96),
      innerHubRing: new THREE.TorusGeometry(0.11, 0.012, 10, 32),
    }),
    []
  );

  const oxidationMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ANTIKYTHERA_OXIDATION_VERTEX,
        fragmentShader: ANTIKYTHERA_OXIDATION_FRAGMENT,
        uniforms: {
          uCorrosion: { value: years / 2000 },
          uKeyDir: { value: new THREE.Vector3(0.65, 0.72, 0.78).normalize() },
          uKeyColor: { value: new THREE.Color('#FFF0D1') },
          uRimColor: { value: new THREE.Color('#FFD400') },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Contrasting real PBR gunmetal steel, aged brass rivets & engraved bezel ring (<Environment>-lit)
  const gunmetalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#222428',
        roughness: 0.28,
        metalness: 0.94,
      }),
    []
  );

  const rivetMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#9C753C',
        roughness: 0.42,
        metalness: 0.84,
      }),
    []
  );

  const bezelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: bezelTex.map,
        bumpMap: bezelTex.bumpMap,
        bumpScale: 0.012,
        roughness: 0.56,
        metalness: 0.68,
        side: THREE.DoubleSide,
      }),
    [bezelTex]
  );

  const rivetPositions = useMemo(() => {
    const arr: [number, number][] = [];
    for (let i = 0; i < RIVET_COUNT; i++) {
      const a = (i / RIVET_COUNT) * Math.PI * 2;
      arr.push([Math.cos(a) * RIVET_RADIUS, Math.sin(a) * RIVET_RADIUS]);
    }
    return arr;
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
      oxidationMaterial.dispose();
      gunmetalMat.dispose();
      rivetMat.dispose();
      bezelMat.dispose();
      bezelTex.dispose();
    };
  }, [geos, oxidationMaterial, gunmetalMat, rivetMat, bezelMat, bezelTex]);

  useFrame(() => {
    const dt = stageStateRef.timeDt;
    const targetC = Math.min(1, Math.max(0, years / 2000));
    oxidationMaterial.uniforms.uCorrosion.value = THREE.MathUtils.lerp(
      oxidationMaterial.uniforms.uCorrosion.value,
      targetC,
      Math.min(1, dt * 6)
    );

    if (motionEnabled) {
      const omega1 = 0.24 * (1 - targetC * 0.55);
      angleRef.current += dt * omega1;
    }

    const theta1 = angleRef.current;
    const theta2 = -theta1 * (Z1 / Z2) + Math.PI / Z2;
    const theta3 = -theta2 * (Z2P / Z3) + Math.PI / Z3;
    const thetaCarrier = theta1 * 0.42;
    const thetaPlanetRel = -thetaCarrier * (Z_RING / Z_PLANET);

    if (g1Ref.current) g1Ref.current.rotation.z = theta1;
    if (g2GroupRef.current) g2GroupRef.current.rotation.z = theta2;
    if (g3Ref.current) g3Ref.current.rotation.z = theta3;
    if (carrierRef.current) carrierRef.current.rotation.z = thetaCarrier;
    if (planetRef.current) planetRef.current.rotation.z = thetaPlanetRel;

    const targetExplode = gearExploded ? 1 : 0;
    if (motionEnabled) {
      explodeProgressRef.current = THREE.MathUtils.lerp(
        explodeProgressRef.current,
        targetExplode,
        Math.min(1, dt * 4.5)
      );
    } else {
      explodeProgressRef.current = targetExplode;
    }
    const ex = explodeProgressRef.current;

    if (ringGroupRef.current) ringGroupRef.current.position.z = -0.14 - ex * 0.48;
    if (g1GroupRef.current) g1GroupRef.current.position.z = ex * 0.04;
    if (g2AssemblyRef.current) g2AssemblyRef.current.position.z = ex * 0.36;
    if (g3AssemblyRef.current) g3AssemblyRef.current.position.z = 0.082 + ex * 0.72;

    // Stretch thin axial brass guide rods while exploded so assembly geometry reads effortlessly
    const shaftVisible = ex > 0.03;
    const shaftLen1 = Math.max(0.01, 0.18 + ex * 0.52);
    const shaftLen2 = Math.max(0.01, 0.14 + ex * 0.36);
    const shaftLen3 = Math.max(0.01, 0.14 + ex * 0.42);
    if (guideShaft1Ref.current) {
      guideShaft1Ref.current.visible = shaftVisible;
      guideShaft1Ref.current.scale.set(1, shaftLen1, 1);
      guideShaft1Ref.current.position.set(0, 0, -0.14 - ex * 0.48 + shaftLen1 * 0.5);
    }
    if (guideShaft2Ref.current) {
      guideShaft2Ref.current.visible = shaftVisible;
      guideShaft2Ref.current.scale.set(1, shaftLen2, 1);
      guideShaft2Ref.current.position.set(G2_POS[0], G2_POS[1], ex * 0.02 + shaftLen2 * 0.5);
    }
    if (guideShaft3Ref.current) {
      guideShaft3Ref.current.visible = shaftVisible;
      guideShaft3Ref.current.scale.set(1, shaftLen3, 1);
      guideShaft3Ref.current.position.set(G3_POS[0], G3_POS[1], ex * 0.36 + shaftLen3 * 0.5);
    }

    if (rootRef.current && orbitTarget !== 'antikythera') {
      const px = motionEnabled ? stageStateRef.pointerX : 0;
      const py = motionEnabled ? stageStateRef.pointerY : 0;
      const targetRotY = gearExploded ? -0.78 + px * 0.18 : -0.32 + px * 0.18;
      const targetRotX = gearExploded ? 0.38 + py * 0.12 : 0.24 + py * 0.12;
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, Math.min(1, dt * 3.5));
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, Math.min(1, dt * 3.5));
    }
  });

  return (
    <group ref={rootRef} scale={0.72} position={[0, 0.08, 0]}>
      {/* Axial alignment guide rods revealed in Exploded cutaway */}
      <mesh ref={guideShaft1Ref} geometry={geos.guideShaft} material={rivetMat} rotation={[Math.PI / 2, 0, 0]} visible={false} />
      <mesh ref={guideShaft2Ref} geometry={geos.guideShaft} material={rivetMat} rotation={[Math.PI / 2, 0, 0]} visible={false} />
      <mesh ref={guideShaft3Ref} geometry={geos.guideShaft} material={rivetMat} rotation={[Math.PI / 2, 0, 0]} visible={false} />

      {/* Stationary engraved astronomical degree bezel + internal ring gear + rivets */}
      <group ref={ringGroupRef} position={[0, 0, -0.14]}>
        <mesh geometry={geos.ring} material={oxidationMaterial} />
        <mesh geometry={geos.bezelDisc} material={bezelMat} position={[0, 0, -0.055]} />
        <mesh geometry={geos.outerWireRing} material={gunmetalMat} position={[0, 0, -0.050]} />

        {rivetPositions.map(([rx, ry], i) => (
          <mesh
            key={i}
            geometry={geos.rivet}
            material={rivetMat}
            rotation={[Math.PI / 2, 0, 0]}
            position={[rx, ry, 0.036]}
          />
        ))}

        <group ref={carrierRef}>
          <mesh geometry={geos.arm} material={gunmetalMat} position={[D_CARRIER / 2, 0, -0.044]} />
          <mesh ref={planetRef} geometry={geos.planet} material={oxidationMaterial} position={[D_CARRIER, 0, 0]} />
          <mesh
            geometry={geos.collar}
            material={gunmetalMat}
            rotation={[Math.PI / 2, 0, 0]}
            position={[D_CARRIER, 0, 0.036]}
          />
        </group>
      </group>

      {/* Main drive wheel G1 with gunmetal shaft + hex collar */}
      <group ref={g1GroupRef}>
        <mesh ref={g1Ref} geometry={geos.g1} material={oxidationMaterial} />
        <mesh geometry={geos.innerHubRing} material={rivetMat} position={[0, 0, 0.032]} />
        <mesh geometry={geos.axle} material={gunmetalMat} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.015]} />
        <mesh geometry={geos.collar} material={gunmetalMat} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.042]} />
      </group>

      {/* Compound external pinion shaft (G2 + coaxial G2p) */}
      <group ref={g2AssemblyRef}>
        <group ref={g2GroupRef} position={[G2_POS[0], G2_POS[1], 0]}>
          <mesh geometry={geos.g2} material={oxidationMaterial} />
          <mesh geometry={geos.g2p} material={oxidationMaterial} position={[0, 0, 0.082]} />
          <mesh geometry={geos.axle} material={gunmetalMat} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.025]} />
          <mesh geometry={geos.collar} material={gunmetalMat} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.118]} />
        </group>
      </group>

      {/* Driven external spoked wheel G3 */}
      <group ref={g3AssemblyRef} position={[0, 0, 0.082]}>
        <mesh ref={g3Ref} geometry={geos.g3} material={oxidationMaterial} position={[G3_POS[0], G3_POS[1], 0]} />
        <mesh
          geometry={geos.axle}
          material={gunmetalMat}
          rotation={[Math.PI / 2, 0, 0]}
          position={[G3_POS[0], G3_POS[1], -0.028]}
        />
        <mesh
          geometry={geos.collar}
          material={gunmetalMat}
          rotation={[Math.PI / 2, 0, 0]}
          position={[G3_POS[0], G3_POS[1], 0.04]}
        />
      </group>
    </group>
  );
}
