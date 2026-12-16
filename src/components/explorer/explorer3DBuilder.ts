import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createExplorerTextures, type ExplorerTextureSet } from './explorerTextures';

export interface SculptedHandRig {
  group: THREE.Group;
  thumbPivot: THREE.Group;
  indexPivot: THREE.Group;
  fingersPivot: THREE.Group;
}

export interface Explorer3DRig {
  root: THREE.Group;
  bodyRoot: THREE.Group;
  pelvisGroup: THREE.Group;
  waistGroup: THREE.Group;
  chestGroup: THREE.Group;
  neckGroup: THREE.Group;
  headGroup: THREE.Group;
  hatGroup: THREE.Group;
  glassesGroup: THREE.Group;
  eyeLeft: THREE.Group;
  eyeRight: THREE.Group;
  pupilLeft: THREE.Group;
  pupilRight: THREE.Group;
  eyelidTopLeft: THREE.Group;
  eyelidTopRight: THREE.Group;
  eyelidBotLeft: THREE.Mesh;
  eyelidBotRight: THREE.Mesh;
  squintLeft: THREE.Mesh;
  squintRight: THREE.Mesh;
  browLeft: THREE.Mesh;
  browRight: THREE.Mesh;
  mouthRest: THREE.Mesh;
  mouthFrown: THREE.Mesh;
  mouthOpenGroup: THREE.Group;
  mouthOpenCavity: THREE.Mesh;
  mouthTeeth: THREE.Mesh;
  mouthTongue: THREE.Mesh;
  mouthO: THREE.Mesh;
  dimpleLeft: THREE.Mesh;
  dimpleRight: THREE.Mesh;
  cheekLeft: THREE.Mesh;
  cheekRight: THREE.Mesh;
  armLeftClavicle: THREE.Group;
  armLeftShoulder: THREE.Group;
  armLeftElbow: THREE.Group;
  armLeftWrist: THREE.Group;
  handLeft: SculptedHandRig;
  armRightClavicle: THREE.Group;
  armRightShoulder: THREE.Group;
  armRightElbow: THREE.Group;
  armRightWrist: THREE.Group;
  handRight: SculptedHandRig;
  magGlass: THREE.Group;
  handCamera: THREE.Group;
  flashBurst: THREE.Group;
  scanRingGroup: THREE.Group;
  legLeftHip: THREE.Group;
  legLeftKnee: THREE.Group;
  legLeftAnkle: THREE.Group;
  legRightHip: THREE.Group;
  legRightKnee: THREE.Group;
  legRightAnkle: THREE.Group;
  satchelPivot: THREE.Group;
  cameraPivot: THREE.Group;
  sparkleGroup: THREE.Group;
  questionGroup: THREE.Group;
  ideaGroup: THREE.Group;
  listenGroup: THREE.Group;
  shadowMesh: THREE.Mesh;
  dispose: () => void;
}

export interface VintageJeep3DRig {
  group: THREE.Group;
  chassis: THREE.Group;
  wheelSteerLeft: THREE.Group;
  wheelSteerRight: THREE.Group;
  wheels: THREE.Group[];
  steeringWheel: THREE.Mesh;
  headlightCones: THREE.Mesh[];
  headlightBulbs: THREE.Mesh[];
  dispose: () => void;
}

/**
 * Custom cinema studio softbox environment scene for PMREMGenerator.
 * Gives glossy corneas, bronze frames, brass buckles, leather & Leica chrome
 * sharp crisp film reflections (far superior to flat default RoomEnvironment).
 */
export function createStudioEnvScene(): THREE.Scene {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#24201A');

  const panel = (w: number, h: number, hex: string, intensity: number, pos: [number, number, number], look: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.lookAt(...look);
    s.add(m);
  };

  // Large warm overhead-left cinema key softbox
  panel(7, 5, '#FFF2DA', 3.4, [-5.5, 6, 4.5], [0, 1, 0]);
  // Cool sky-blue right fill strip
  panel(5.5, 4.5, '#BDD9F8', 1.75, [6, 3.5, 3], [0, 1, 0]);
  // Crisp golden rear rim lightformers (makes hat, hair & shoulders gleam!)
  panel(8, 2.2, '#FFD274', 4.2, [2.5, 4.2, -6], [0, 1, 0]);
  panel(4, 3.5, '#FFE8B8', 2.2, [-4.5, 2.5, -5.5], [0, 1, 0]);
  // Warm sandy museum floor bounce card (soft under-chin fill!)
  panel(14, 14, '#7A6448', 0.85, [0, -3.5, 0], [0, 1, 0]);
  // Small eye-sparkle accent card right front-top
  panel(1.6, 1.1, '#FFFFFF', 5.0, [-1.5, 3.5, 7], [0, 1.5, 0]);

  return s;
}

function trackDisposable(list: Array<{ dispose: () => void }>) {
  return <T extends { dispose: () => void }>(item: T): T => {
    list.push(item);
    return item;
  };
}

/**
 * Injects subtle warm subsurface scatter wrap + crisp grazing champagne Fresnel rim
 * into PBR materials — zero jagged inverted-hull halos, lush feature-film depth.
 */
function enhanceCharacterShader<T extends THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial>(
  mat: T,
  opts: {
    sssColor?: string;
    sssStrength?: number;
    rimColor?: string;
    rimStrength?: number;
    rimPower?: number;
  }
): T {
  const sssCol = new THREE.Color(opts.sssColor ?? '#FF7244');
  const rimCol = new THREE.Color(opts.rimColor ?? '#FFD882');
  const sssAmt = opts.sssStrength ?? 0;
  const rimAmt = opts.rimStrength ?? 0.28;
  const rimPow = opts.rimPower ?? 2.8;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSssColor = { value: sssCol };
    shader.uniforms.uSssStrength = { value: sssAmt };
    shader.uniforms.uRimColor = { value: rimCol };
    shader.uniforms.uRimStrength = { value: rimAmt };
    shader.uniforms.uRimPower = { value: rimPow };

    shader.fragmentShader =
      `
      uniform vec3 uSssColor;
      uniform float uSssStrength;
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform float uRimPower;
      ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        #include <opaque_fragment>
        vec3 _viewDir = normalize(vViewPosition);
        float _ndotv = clamp(dot(normalize(normal), _viewDir), 0.0, 1.0);
        float _fresnel = pow(1.0 - _ndotv, uRimPower);
        if (uSssStrength > 0.001) {
          float _wrap = smoothstep(0.12, 0.92, 1.0 - _ndotv);
          gl_FragColor.rgb += uSssColor * (_wrap * uSssStrength * 0.25);
        }
        if (uRimStrength > 0.001) {
          float _upBias = clamp(normalize(normal).y * 0.45 + 0.65, 0.25, 1.15);
          gl_FragColor.rgb += uRimColor * (_fresnel * uRimStrength * _upBias);
        }
        `
      );
  };
  mat.customProgramCacheKey = () =>
    `museo-v7-${sssAmt.toFixed(2)}-${rimAmt.toFixed(2)}-${rimPow.toFixed(1)}`;
  return mat;
}

/** Bakes smooth vertical cavity AO into geometry vertex colors (simulates Substance Painter AO!). */
function bakeVerticalAO(
  geo: THREE.BufferGeometry,
  yMin: number,
  yMax: number,
  darkFactor = 0.72,
  warmTint = new THREE.Color('#E8C8A0')
): THREE.BufferGeometry {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const span = Math.max(0.0001, yMax - yMin);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, (pos.getY(i) - yMin) / span));
    const ao = darkFactor + (1 - darkFactor) * (t * t * (3 - 2 * t));
    c.setRGB(ao, ao, ao).lerp(warmTint, (1 - ao) * 0.35);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

// Refined Oval-Heart Head Space (local to headGroup)
const HEAD_CY = 0.295;
const HEAD_RX = 0.278;
const HEAD_RY = 0.298;
const HEAD_RZ = 0.268;

function headZ(x: number, y: number): number {
  const q = 1 - (x / HEAD_RX) ** 2 - ((y - HEAD_CY) / HEAD_RY) ** 2;
  return HEAD_RZ * Math.sqrt(Math.max(0, q));
}

/**
 * Pixar-grade sculpted youthful oval-heart head:
 * - Soft cranial dome + narrower jawline & tapered chin (not a wide pancake!)
 * - Soft rounded apple cheekbones + slight supraorbital brow ridge
 * - Deep recessed orbital eye sockets so glossy eyeballs sit authentically inside skull
 */
function buildSculptedHeadGeo(): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(0.285, 56, 44);
  geo.scale(HEAD_RX / 0.285, HEAD_RY / 0.285, HEAD_RZ / 0.285);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Subtle temple framing above eyes
    if (y > 0.03 && z > -0.04) {
      const t = Math.min(1, y / HEAD_RY);
      x *= 1 - t * 0.04;
    }
    // Delicate supraorbital brow ridge
    if (z > 0.12 && y > 0.075 && y < 0.155) {
      const ridge = Math.exp(-((y - 0.112) ** 2) / 0.0018) * Math.exp(-((Math.abs(x) - 0.085) ** 2) / 0.012);
      z += ridge * 0.016;
    }
    // Youthful cheekbone curve + heart-shaped chin taper
    if (y < 0.035) {
      const t = Math.min(1, (0.035 - y) / HEAD_RY);
      const cheek =
        Math.exp(-((y + 0.045) ** 2) / 0.01) *
        Math.exp(-((Math.abs(x) - 0.145) ** 2) / 0.012);
      x *= 1 - t * 0.22;
      z *= 1 - t * 0.095;
      if (z > 0) z += cheek * 0.022;
      if (y < -0.175 && z > 0.01) {
        z += Math.exp(-(x * x) / 0.0085) * 0.018;
      }
      // Clean jaw underside tuck behind chin
      if (y < -0.21 && z < 0.06) {
        y += Math.exp(-(z * z) / 0.04) * 0.018;
      }
    }
    // Deep recessed orbital eye cavities
    if (z > 0.11) {
      const dL = Math.hypot(x + 0.102, y - 0.02);
      const dR = Math.hypot(x - 0.102, y - 0.02);
      const orbit = Math.exp(-(Math.min(dL, dR) ** 2) / 0.0068);
      z -= orbit * 0.036;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Custom tapered volumetric ribbon-lock hair geometry with baked root-to-tip
 * vertex AO shading (dark embedded root -> sunlit chestnut mid -> warm tip!).
 */
function buildHairLockGeo(
  points: THREE.Vector3[],
  widthProfile: number[],
  thickProfile: number[],
  headCenter: THREE.Vector3,
  bakeRootAO = true,
  tubularSegs = 22,
  radialSegs = 10
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const verts: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const sampleProfile = (prof: number[], t: number) => {
    const f = t * (prof.length - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(prof.length - 1, i0 + 1);
    const u = f - i0;
    return prof[i0]! * (1 - u) + prof[i1]! * u;
  };

  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const out = new THREE.Vector3();
  const side = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const col = new THREE.Color();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPoint(t, p);
    curve.getTangent(t, tan).normalize();
    out.copy(p).sub(headCenter);
    if (out.lengthSq() < 0.0001) out.set(0, 1, 0);
    out.normalize();
    side.crossVectors(tan, out);
    if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
    side.normalize();
    nrm.crossVectors(side, tan).normalize();

    const w = sampleProfile(widthProfile, t);
    const th = sampleProfile(thickProfile, t);

    // Rich root-to-tip stylized hair gradient!
    if (bakeRootAO) {
      const rootDark = 0.56 + 0.44 * Math.sin(Math.min(1, t * 1.18) * (Math.PI * 0.5));
      col.setRGB(rootDark, rootDark * (0.94 + t * 0.06), rootDark * 0.88);
    } else {
      col.setRGB(1, 1, 1);
    }

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const crest = sa > 0 ? sa * 1.18 : sa * 0.72; // slight sculpted ridge!
      verts.push(
        p.x + side.x * ca * w + nrm.x * crest * th,
        p.y + side.y * ca * w + nrm.y * crest * th,
        p.z + side.z * ca * w + nrm.z * crest * th
      );
      uvs.push(j / radialSegs, t);
      colors.push(col.r, col.g, col.b);
    }
  }

  const ring = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * ring + j;
      const b = (i + 1) * ring + j;
      const c = (i + 1) * ring + (j + 1);
      const d = i * ring + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a twist-free flat chamfered leather strap ribbon strictly flush to the torso cylinder/back/shoulders. */
function buildFlatStrapGeo(
  points: THREE.Vector3[],
  halfW: number,
  halfT: number,
  segs = 36
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const section: Array<[number, number]> = [
    [-halfW, -halfT * 0.65],
    [-halfW * 0.85, -halfT],
    [halfW * 0.85, -halfT],
    [halfW, -halfT * 0.65],
    [halfW, halfT * 0.65],
    [halfW * 0.85, halfT],
    [-halfW * 0.85, halfT],
    [-halfW, halfT * 0.65],
  ];
  const nSec = section.length;
  const verts: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const out = new THREE.Vector3();
  const side = new THREE.Vector3();
  const nrm = new THREE.Vector3();

  // Compute strictly surface-aligned outward normal (vertical over shoulder, radial XZ on chest/back!)
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPoint(t, p);
    curve.getTangent(t, tan).normalize();

    const shoulderWeight = Math.max(0, Math.min(1, (p.y - 0.36) / 0.14));
    const xzLen = Math.hypot(p.x, p.z) || 1;
    out.set(p.x / xzLen, 0, p.z / xzLen);
    // Smoothly tilt normal straight upward across top of shoulder arch!
    out.lerp(new THREE.Vector3(0, 1, 0), shoulderWeight * 0.85).normalize();

    // Force `side` perpendicular to tangent and outward normal -> strap always lies FLAT on jacket!
    side.crossVectors(tan, out);
    if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
    side.normalize();
    nrm.crossVectors(side, tan).normalize();

    for (let j = 0; j < nSec; j++) {
      const [sx, sy] = section[j]!;
      verts.push(
        p.x + side.x * sx + nrm.x * sy,
        p.y + side.y * sx + nrm.y * sy,
        p.z + side.z * sx + nrm.z * sy
      );
      uvs.push(t * 2.6, j / (nSec - 1));
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < nSec; j++) {
      const jn = (j + 1) % nSec;
      const a = i * nSec + j;
      const b = (i + 1) * nSec + j;
      const c = (i + 1) * nSec + jn;
      const d = i * nSec + jn;
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Articulated 5-finger stylized hand with contoured palm cushion & knuckle curvature. */
function buildSculptedHand(
  side: -1 | 1,
  matSkin: THREE.Material,
  keep: <T extends { dispose: () => void }>(item: T) => T
): SculptedHandRig {
  const group = new THREE.Group();

  const palm = new THREE.Mesh(
    keep(new RoundedBoxGeometry(0.068, 0.072, 0.034, 4, 0.014)),
    matSkin
  );
  palm.position.y = -0.036;
  group.add(palm);

  const thumbPivot = new THREE.Group();
  thumbPivot.position.set(-side * 0.032, -0.02, 0.008);
  group.add(thumbPivot);
  const t1 = new THREE.Mesh(keep(new THREE.CapsuleGeometry(0.0125, 0.022, 6, 10)), matSkin);
  t1.position.set(-side * 0.013, -0.014, 0.01);
  t1.rotation.z = side * 0.65;
  t1.rotation.x = -0.35;
  const t2 = new THREE.Mesh(keep(new THREE.CapsuleGeometry(0.0102, 0.016, 5, 8)), matSkin);
  t2.position.set(-side * 0.022, -0.032, 0.018);
  t2.rotation.z = side * 0.42;
  thumbPivot.add(t1, t2);

  const indexPivot = new THREE.Group();
  indexPivot.position.set(-side * 0.022, -0.068, 0.004);
  group.add(indexPivot);
  const i1 = new THREE.Mesh(keep(new THREE.CapsuleGeometry(0.0105, 0.024, 6, 10)), matSkin);
  i1.position.y = -0.015;
  const i2 = new THREE.Mesh(keep(new THREE.CapsuleGeometry(0.009, 0.02, 6, 10)), matSkin);
  i2.position.set(0, -0.038, 0.004);
  i2.rotation.x = -0.22;
  indexPivot.add(i1, i2);

  const fingersPivot = new THREE.Group();
  fingersPivot.position.set(side * 0.008, -0.068, 0.002);
  group.add(fingersPivot);
  const specs: Array<[number, number, number]> = [
    [-side * 0.011, 0.044, 0.011],
    [side * 0.007, 0.039, 0.0102],
    [side * 0.023, 0.03, 0.009],
  ];
  for (const [fx, len, rad] of specs) {
    const f1 = new THREE.Mesh(keep(new THREE.CapsuleGeometry(rad, len * 0.56, 5, 8)), matSkin);
    f1.position.set(fx, -len * 0.28, 0.003);
    const f2 = new THREE.Mesh(keep(new THREE.CapsuleGeometry(rad * 0.86, len * 0.44, 5, 8)), matSkin);
    f2.position.set(fx, -len * 0.7, 0.01);
    f2.rotation.x = -0.35;
    fingersPivot.add(f1, f2);
  }

  return { group, thumbPivot, indexPivot, fingersPivot };
}

function makeFivePointStar(outerR: number, innerR: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) s.moveTo(px, py);
    else s.lineTo(px, py);
  }
  s.closePath();
  return s;
}

/**
 * V7 Peak-3D Feature-Film Procedural MUSEO Explorer Rig.
 * Highlights:
 * - Sculpted oval-heart head, recessed eye orbits, fleshy eyelid rims, nose bridge + nostrils
 * - Deep-set hazel cornea eyes + delicate thin bronze glasses with gold nose pads
 * - Voluminous tousled chestnut ribbon locks with root-to-tip vertex AO shading
 * - Sleek classic pinched-crown safari fedora with stitched band & folded bow knot
 * - Seamless trapezius-to-shoulder slope, real open-front safari coat panels + flat lapels
 * - Flat beveled curved leather bandolier straps + brass roller buckles + belt loops
 * - Billowing safari breeches tapering into gathered boot cuffs + 3D lug soles + tied bows!
 */
export function buildExplorer3DRig(sharedTextures?: ExplorerTextureSet): Explorer3DRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const keep = trackDisposable(disposables);
  const ownsTex = !sharedTextures;
  const tex = sharedTextures ?? createExplorerTextures();

  // ── Feature-Film Physically Based Materials with Normal, Roughness & Vertex AO ──
  const matSkin = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.skinMap,
        roughnessMap: tex.skinRoughMap,
        roughness: 0.9,
        metalness: 0.0,
        sheen: 0.45,
        sheenColor: new THREE.Color('#FFD0B2'),
        sheenRoughness: 0.62,
      }),
      { sssColor: '#FF6C42', sssStrength: 0.72, rimColor: '#FFE0B4', rimStrength: 0.24, rimPower: 3.1 }
    )
  );
  const matSkinLid = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        color: '#D88D68',
        roughness: 0.56,
        sheen: 0.3,
        sheenColor: new THREE.Color('#FFC6AA'),
      }),
      { sssColor: '#F06A48', sssStrength: 0.48, rimStrength: 0.14 }
    )
  );
  const matLip = keep(
    enhanceCharacterShader(
      new THREE.MeshStandardMaterial({ color: '#9E4C37', roughness: 0.44 }),
      { sssColor: '#E56048', sssStrength: 0.36, rimStrength: 0.12 }
    )
  );
  const matBlush = keep(
    new THREE.MeshBasicMaterial({
      color: '#E2624A',
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    })
  );
  const matHair = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.hairMap,
        normalMap: tex.hairNormalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        vertexColors: true,
        roughness: 0.48,
        metalness: 0.04,
        sheen: 0.85,
        sheenColor: new THREE.Color('#E09552'),
        sheenRoughness: 0.38,
      }),
      { rimColor: '#FFD07E', rimStrength: 0.44, rimPower: 2.4 }
    )
  );
  const matHairCap = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.hairMap,
        normalMap: tex.hairNormalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.58,
        sheen: 0.55,
        sheenColor: new THREE.Color('#C87D42'),
      }),
      { rimColor: '#FFC978', rimStrength: 0.32, rimPower: 2.6 }
    )
  );
  const matHat = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.hatMap,
        normalMap: tex.jacketNormalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        vertexColors: true,
        roughness: 0.86,
        sheen: 0.45,
        sheenColor: new THREE.Color('#FFF5D8'),
      }),
      { rimColor: '#FFE29E', rimStrength: 0.38, rimPower: 2.6 }
    )
  );
  const matJacket = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.jacketMap,
        normalMap: tex.jacketNormalMap,
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughnessMap: tex.jacketRoughMap,
        vertexColors: true,
        roughness: 0.95,
        sheen: 0.48,
        sheenColor: new THREE.Color('#FAF0D8'),
      }),
      { rimColor: '#FFE29C', rimStrength: 0.32, rimPower: 2.8 }
    )
  );
  const matJacketPlain = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.jacketMap,
        normalMap: tex.jacketNormalMap,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.84,
        sheen: 0.44,
        sheenColor: new THREE.Color('#FAF0D8'),
      }),
      { rimColor: '#FFE09B', rimStrength: 0.28, rimPower: 2.9 }
    )
  );
  const matShirt = keep(
    enhanceCharacterShader(
      new THREE.MeshStandardMaterial({ color: '#F4EDE2', roughness: 0.8 }),
      { rimColor: '#FFF5DD', rimStrength: 0.14, rimPower: 3.4 }
    )
  );
  const matPants = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.pantsMap,
        normalMap: tex.jacketNormalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        vertexColors: true,
        roughness: 0.88,
        sheen: 0.28,
        sheenColor: new THREE.Color('#EDE0BA'),
      }),
      { rimColor: '#FFE09B', rimStrength: 0.26, rimPower: 3.0 }
    )
  );
  const matLeather = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.leatherMap,
        normalMap: tex.leatherNormalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.44,
        metalness: 0.05,
        clearcoat: 0.34,
        clearcoatRoughness: 0.44,
      }),
      { rimColor: '#FFD28A', rimStrength: 0.34, rimPower: 2.6 }
    )
  );
  const matLeatherDark = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.leatherDarkMap,
        normalMap: tex.leatherNormalMap,
        normalScale: new THREE.Vector2(0.48, 0.48),
        roughness: 0.48,
        clearcoat: 0.26,
        clearcoatRoughness: 0.48,
      }),
      { rimColor: '#F5BC72', rimStrength: 0.28, rimPower: 2.8 }
    )
  );
  const matBootLeather = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.bootLeatherMap,
        normalMap: tex.leatherNormalMap,
        normalScale: new THREE.Vector2(0.58, 0.58),
        roughness: 0.36,
        metalness: 0.06,
        clearcoat: 0.48,
        clearcoatRoughness: 0.34,
      }),
      { rimColor: '#FFCE7E', rimStrength: 0.36, rimPower: 2.5 }
    )
  );
  const matSole = keep(new THREE.MeshStandardMaterial({ color: '#22140C', roughness: 0.92 }));
  const matWelt = keep(new THREE.MeshStandardMaterial({ color: '#784824', roughness: 0.72 }));
  const matLace = keep(new THREE.MeshStandardMaterial({ color: '#EAD3A8', roughness: 0.84 }));
  const matBrass = keep(new THREE.MeshStandardMaterial({ color: '#E8BC4A', roughness: 0.22, metalness: 0.92 }));
  const matCrest = keep(new THREE.MeshStandardMaterial({ map: tex.crestMap, roughness: 0.26, metalness: 0.74 }));
  const matNotebook = keep(new THREE.MeshStandardMaterial({ map: tex.notebookMap, roughness: 0.82 }));
  const matSilver = keep(new THREE.MeshStandardMaterial({ color: '#DAD6CC', roughness: 0.18, metalness: 0.94 }));
  const matGlassesRim = keep(new THREE.MeshStandardMaterial({ color: '#5E3B1D', roughness: 0.24, metalness: 0.86 }));
  const matLensGlass = keep(
    new THREE.MeshPhysicalMaterial({
      color: '#ECF7FF',
      transparent: true,
      opacity: 0.14,
      roughness: 0.02,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      depthWrite: false,
    })
  );
  const matCornea = keep(
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.18,
      roughness: 0.02,
      metalness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.01,
      depthWrite: false,
    })
  );
  const matSclera = keep(
    new THREE.MeshPhysicalMaterial({
      color: '#F7F3EA',
      roughness: 0.2,
      clearcoat: 0.45,
    })
  );
  const matIris = keep(new THREE.MeshBasicMaterial({ map: tex.irisMap }));
  const matMouthIn = keep(new THREE.MeshStandardMaterial({ color: '#541612', roughness: 0.76 }));
  const matTongue = keep(new THREE.MeshStandardMaterial({ color: '#DF6E64', roughness: 0.48 }));
  const matTeeth = keep(new THREE.MeshStandardMaterial({ color: '#FBF7EE', roughness: 0.24 }));
  const matDarkLine = keep(new THREE.MeshStandardMaterial({ color: '#2E160B', roughness: 0.62 }));
  const matGoldBadge = keep(
    new THREE.MeshStandardMaterial({
      color: '#FFD400',
      emissive: new THREE.Color('#FFD400'),
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.4,
    })
  );
  const matFlash = keep(
    new THREE.MeshBasicMaterial({
      color: '#FFF9DC',
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const matInkBadge = keep(new THREE.MeshStandardMaterial({ color: '#0A0A0A', roughness: 0.55 }));

  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const shadowMesh = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(1.48, 0.88)),
    keep(new THREE.MeshBasicMaterial({ map: tex.shadowMap, transparent: true, depthWrite: false }))
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.006;
  root.add(shadowMesh);

  // ── 1. PELVIS & BILLOWING SAFARI BREECHES + COLLECTIBLE LUG BOOTS ──
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.82, 0);
  bodyRoot.add(pelvisGroup);

  const pelvisGeo = keep(bakeVerticalAO(new THREE.SphereGeometry(0.195, 24, 16), -0.15, 0.14, 0.72));
  pelvisGeo.scale(1.24, 0.62, 0.86);
  pelvisGroup.add(new THREE.Mesh(pelvisGeo, matPants));

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.rotation.order = 'YXZ';
    hip.position.set(side * 0.148, 0.0, 0);
    pelvisGroup.add(hip);

    // Classic billowing explorer breeches (sculpted outer curve narrowing to knee!)
    const thighPts = [
      new THREE.Vector2(0.01, -0.35),
      new THREE.Vector2(0.088, -0.33),
      new THREE.Vector2(0.118, -0.22), // subtle bloused fullness
      new THREE.Vector2(0.128, -0.12),
      new THREE.Vector2(0.118, -0.02),
      new THREE.Vector2(0.01, 0.05),
    ];
    const thighGeo = keep(bakeVerticalAO(new THREE.LatheGeometry(thighPts, 30), -0.35, 0.05, 0.74));
    const thigh = new THREE.Mesh(thighGeo, matPants);
    hip.add(thigh);

    // Gusseted side cargo pocket + arched flap + brass snap
    const pkt = new THREE.Mesh(
      keep(new RoundedBoxGeometry(0.052, 0.148, 0.128, 3, 0.016)),
      matJacketPlain
    );
    pkt.position.set(side * 0.112, -0.168, 0.008);
    pkt.rotation.z = side * 0.06;
    const flap = new THREE.Mesh(
      keep(new RoundedBoxGeometry(0.058, 0.036, 0.134, 2, 0.01)),
      matHat
    );
    flap.position.set(side * 0.114, -0.09, 0.008);
    const snap = new THREE.Mesh(keep(new THREE.SphereGeometry(0.01, 8, 8)), matBrass);
    snap.position.set(side * 0.144, -0.098, 0.008);
    hip.add(pkt, flap, snap);

    const knee = new THREE.Group();
    knee.position.set(0, -0.35, 0);
    hip.add(knee);

    const kneeCapGeo = keep(bakeVerticalAO(new THREE.SphereGeometry(0.09, 16, 12), -0.1, 0.1, 0.8));
    kneeCapGeo.scale(0.95, 0.8, 0.92);
    knee.add(new THREE.Mesh(kneeCapGeo, matPants));

    // Bloused fabric fold tucked right into leather boot collar!
    const calfPts = [
      new THREE.Vector2(0.01, -0.2),
      new THREE.Vector2(0.08, -0.18),
      new THREE.Vector2(0.112, -0.145), // soft pant puff over cuff!
      new THREE.Vector2(0.106, -0.08),
      new THREE.Vector2(0.092, -0.01),
      new THREE.Vector2(0.086, 0.035),
      new THREE.Vector2(0.01, 0.045),
    ];
    const calfGeo = keep(bakeVerticalAO(new THREE.LatheGeometry(calfPts, 30), -0.2, 0.045, 0.72));
    knee.add(new THREE.Mesh(calfGeo, matPants));

    // Padded dark leather boot cuff collar
    const collar = new THREE.Mesh(keep(new THREE.TorusGeometry(0.089, 0.022, 12, 26)), matLeatherDark);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.175;
    knee.add(collar);

    const shaftPts = [
      new THREE.Vector2(0.01, -0.35),
      new THREE.Vector2(0.086, -0.34),
      new THREE.Vector2(0.082, -0.26),
      new THREE.Vector2(0.092, -0.18),
      new THREE.Vector2(0.01, -0.172),
    ];
    knee.add(new THREE.Mesh(keep(new THREE.LatheGeometry(shaftPts, 28)), matBootLeather));

    // Tongue + crossed laces + brass speed-hook eyelets + tied bow knot!
    const tongue = new THREE.Mesh(
      keep(new RoundedBoxGeometry(0.068, 0.165, 0.03, 2, 0.01)),
      matLeatherDark
    );
    tongue.position.set(0, -0.26, 0.072);
    tongue.rotation.x = -0.1;
    knee.add(tongue);

    const laceGeo = keep(new THREE.CapsuleGeometry(0.0062, 0.068, 4, 6));
    const eyeGeo = keep(new THREE.SphereGeometry(0.0072, 6, 6));
    for (let i = 0; i < 4; i++) {
      const ly = -0.208 - i * 0.032;
      const lz = 0.092 + i * 0.005;
      const l1 = new THREE.Mesh(laceGeo, matLace);
      l1.rotation.z = Math.PI / 2 + 0.34;
      l1.position.set(0, ly, lz);
      const l2 = new THREE.Mesh(laceGeo, matLace);
      l2.rotation.z = Math.PI / 2 - 0.34;
      l2.position.set(0, ly, lz + 0.004);
      knee.add(l1, l2);
      for (const es of [-1, 1]) {
        const ey = new THREE.Mesh(eyeGeo, matBrass);
        ey.position.set(es * 0.036, ly, lz - 0.003);
        knee.add(ey);
      }
    }
    // Tied lace bow loops & dangling aglets!
    for (const bs of [-1, 1]) {
      const loop = new THREE.Mesh(keep(new THREE.TorusGeometry(0.02, 0.005, 6, 12)), matLace);
      loop.position.set(bs * 0.022, -0.19, 0.105);
      loop.rotation.z = bs * 0.4;
      const tail = new THREE.Mesh(keep(new THREE.CapsuleGeometry(0.0045, 0.045, 4, 6)), matLace);
      tail.position.set(bs * 0.018, -0.22, 0.106);
      tail.rotation.z = -bs * 0.25;
      knee.add(loop, tail);
    }

    // Separate articulated ANKLE pivot (smooth heel-to-toe gait + slight toe spring!)
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.35, 0);
    knee.add(ankle);

    const ankleJoint = new THREE.Mesh(keep(new THREE.SphereGeometry(0.086, 18, 14)), matBootLeather);
    ankleJoint.scale.set(0.94, 0.85, 0.94);
    ankle.add(ankleJoint);

    // Heel counter stitched reinforcement pad
    const counter = new THREE.Mesh(
      keep(new THREE.SphereGeometry(0.088, 18, 14, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.25, Math.PI * 0.45)),
      matLeatherDark
    );
    counter.rotation.y = Math.PI;
    counter.position.set(0, -0.025, -0.014);
    ankle.add(counter);

    const toeGeo = keep(new THREE.SphereGeometry(0.094, 28, 20));
    toeGeo.scale(0.97, 0.68, 1.54);
    const toe = new THREE.Mesh(toeGeo, matBootLeather);
    toe.position.set(0, -0.044, 0.088);
    toe.rotation.x = -0.04; // classic subtle upward toe-box spring!
    ankle.add(toe);

    const capGeo = keep(new THREE.SphereGeometry(0.089, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44));
    capGeo.scale(0.95, 0.64, 1.18);
    const cap = new THREE.Mesh(capGeo, matLeatherDark);
    cap.rotation.x = Math.PI * 0.4;
    cap.position.set(0, -0.046, 0.125);
    ankle.add(cap);

    // Rounded contoured leather welt + rubber midsole + 3D perimeter lugs!
    const soleGeo = keep(new THREE.CylinderGeometry(0.088, 0.092, 0.036, 24));
    soleGeo.scale(0.98, 1.0, 1.66);
    const forefootSole = new THREE.Mesh(soleGeo, matSole);
    forefootSole.position.set(0, -0.1, 0.082);

    const weltGeo = keep(new THREE.CylinderGeometry(0.091, 0.093, 0.016, 24));
    weltGeo.scale(0.98, 1.0, 1.65);
    const welt = new THREE.Mesh(weltGeo, matWelt);
    welt.position.set(0, -0.077, 0.082);

    const heelGeo = keep(new THREE.CylinderGeometry(0.078, 0.08, 0.042, 20));
    heelGeo.scale(0.98, 1.0, 1.04);
    const heelSole = new THREE.Mesh(heelGeo, matSole);
    heelSole.position.set(0, -0.098, -0.025);

    const lugGeo = keep(new THREE.BoxGeometry(0.028, 0.018, 0.028));
    for (let i = -2; i <= 2; i++) {
      for (const ls of [-1, 1]) {
        const lug = new THREE.Mesh(lugGeo, matSole);
        lug.position.set(ls * 0.076, -0.118, 0.09 + i * 0.042);
        ankle.add(lug);
      }
    }
    ankle.add(welt, forefootSole, heelSole);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  leftLeg.hip.rotation.y = -0.16;
  rightLeg.hip.rotation.y = 0.16;

  // ── 2. WAIST + BELT LOOPS + SEAMLESS OPEN-FRONT SAFARI JACKET ──
  const waistGroup = new THREE.Group();
  waistGroup.position.set(0, 0.04, 0);
  pelvisGroup.add(waistGroup);

  const skirtPts = [
    new THREE.Vector2(0.01, -0.15),
    new THREE.Vector2(0.282, -0.135),
    new THREE.Vector2(0.272, -0.02),
    new THREE.Vector2(0.236, 0.11),
    new THREE.Vector2(0.01, 0.11),
  ];
  const skirtGeo = keep(bakeVerticalAO(new THREE.LatheGeometry(skirtPts, 40), -0.15, 0.11, 0.72));
  skirtGeo.scale(1.06, 1.0, 0.78);
  waistGroup.add(new THREE.Mesh(skirtGeo, matJacket));

  // Center coat-tail opening shadow seam + stitched piping
  const splitV = new THREE.Mesh(
    keep(new RoundedBoxGeometry(0.018, 0.18, 0.024, 2, 0.005)),
    matLeatherDark
  );
  splitV.position.set(0, -0.032, 0.205);
  waistGroup.add(splitV);

  // Twin hip bellows safari pockets
  for (const s of [-1, 1]) {
    const hipPkt = new THREE.Mesh(
      keep(new RoundedBoxGeometry(0.112, 0.112, 0.034, 3, 0.01)),
      matJacketPlain
    );
    hipPkt.position.set(s * 0.145, -0.03, 0.194);
    hipPkt.rotation.y = s * 0.36;
    const hFlap = new THREE.Mesh(
      keep(new RoundedBoxGeometry(0.118, 0.034, 0.038, 2, 0.008)),
      matHat
    );
    hFlap.position.set(s * 0.145, 0.02, 0.198);
    hFlap.rotation.y = s * 0.36;
    const hBtn = new THREE.Mesh(keep(new THREE.SphereGeometry(0.01, 8, 8)), matBrass);
    hBtn.position.set(s * 0.15, 0.014, 0.22);
    waistGroup.add(hipPkt, hFlap, hBtn);
  }

  // Contoured Saddle Belt + 4 Belt Loops + Open 4-Bar Brass Buckle
  const beltGeo = keep(new THREE.CylinderGeometry(0.256, 0.268, 0.068, 40));
  beltGeo.scale(1.06, 1.0, 0.8);
  const belt = new THREE.Mesh(beltGeo, matLeatherDark);
  belt.position.set(0, 0.08, 0);
  waistGroup.add(belt);

  const loopGeo = keep(new RoundedBoxGeometry(0.022, 0.088, 0.026, 2, 0.005));
  for (const lx of [-0.19, -0.09, 0.09, 0.19]) {
    const loop = new THREE.Mesh(loopGeo, matLeather);
    loop.position.set(lx, 0.08, Math.sqrt(Math.max(0.01, 1 - (lx / 0.275) ** 2)) * 0.214);
    waistGroup.add(loop);
  }

  const buckleGroup = new THREE.Group();
  buckleGroup.position.set(0, 0.08, 0.222);
  waistGroup.add(buckleGroup);
  const bTop = new THREE.Mesh(keep(new RoundedBoxGeometry(0.104, 0.018, 0.022, 2, 0.005)), matBrass);
  bTop.position.y = 0.031;
  const bBot = new THREE.Mesh(keep(new RoundedBoxGeometry(0.104, 0.018, 0.022, 2, 0.005)), matBrass);
  bBot.position.y = -0.031;
  const bL = new THREE.Mesh(keep(new RoundedBoxGeometry(0.018, 0.08, 0.022, 2, 0.005)), matBrass);
  bL.position.x = -0.044;
  const bR = new THREE.Mesh(keep(new RoundedBoxGeometry(0.018, 0.08, 0.022, 2, 0.005)), matBrass);
  bR.position.x = 0.044;
  const bProng = new THREE.Mesh(keep(new THREE.CapsuleGeometry(0.0055, 0.034, 4, 6)), matBrass);
  bProng.rotation.z = Math.PI / 2;
  bProng.position.set(-0.014, 0, 0.006);
  buckleGroup.add(bTop, bBot, bL, bR, bProng);

  // Chest Spine Group
  const chestGroup = new THREE.Group();
  chestGroup.position.set(0, 0.1, 0);
  waistGroup.add(chestGroup);

  // Sculpted upper torso with smooth continuous trapezius-to-shoulder slope!
  const chestPts = [
    new THREE.Vector2(0.01, -0.04),
    new THREE.Vector2(0.236, -0.01),
    new THREE.Vector2(0.264, 0.16),
    new THREE.Vector2(0.288, 0.34), // broader heroic upper chest!
    new THREE.Vector2(0.258, 0.425),
    new THREE.Vector2(0.168, 0.468),
    new THREE.Vector2(0.102, 0.485), // smooth continuous neck slope!
    new THREE.Vector2(0.01, 0.485),
  ];
  const chestGeo = keep(bakeVerticalAO(new THREE.LatheGeometry(chestPts, 42), -0.04, 0.485, 0.78));
  chestGeo.scale(1.06, 1.0, 0.76);
  chestGroup.add(new THREE.Mesh(chestGeo, matJacket));

  // Inner cream linen shirt V-panel recessed cleanly BEHIND leather lapels (zero white bump!)
  const shirtPanel = new THREE.Mesh(
    keep(new RoundedBoxGeometry(0.105, 0.36, 0.036, 3, 0.012)),
    matShirt
  );
  shirtPanel.position.set(0, 0.27, 0.172);
  chestGroup.add(shirtPanel);

  const sBtnGeo = keep(new THREE.SphereGeometry(0.0088, 8, 8));
  for (const by of [0.34, 0.25, 0.16]) {
    const sb = new THREE.Mesh(sBtnGeo, matBrass);
    sb.position.set(0, by, 0.194);
    chestGroup.add(sb);
  }

  // Folded linen shirt collar wrapping cleanly around neck
  const collarRing = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(0.1, 0.125, 0.072, 26, 1, false, 0.35, Math.PI * 1.78)),
    matShirt
  );
  collarRing.position.set(0, 0.465, 0);
  collarRing.rotation.y = Math.PI * 0.11;
  chestGroup.add(collarRing);

  // Clean tailored notched safari collar lapels (solid flat ExtrudeGeometry framing the V-neck!)
  for (const s of [-1, 1]) {
    const lpShape = new THREE.Shape();
    lpShape.moveTo(0, 0.155);
    lpShape.lineTo(s * 0.088, 0.105);
    lpShape.lineTo(s * 0.056, 0.048);
    lpShape.lineTo(s * 0.09, 0.018);
    lpShape.lineTo(s * 0.018, -0.105);
    lpShape.lineTo(0, -0.02);
    lpShape.closePath();
    const lpGeo = keep(
      new THREE.ExtrudeGeometry(lpShape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 3,
      })
    );
    const lapel = new THREE.Mesh(lpGeo, matLeatherDark);
    lapel.position.set(s * 0.04, 0.335, 0.21);
    lapel.rotation.y = -s * 0.24;
    lapel.rotation.x = -0.07;
    chestGroup.add(lapel);
  }

  // Tailored Shoulder Epaulettes + Brass Buttons
  for (const s of [-1, 1]) {
    const ep = new THREE.Mesh(
      keep(new RoundedBoxGeometry(0.118, 0.022, 0.054, 2, 0.008)),
      matHat
    );
    ep.position.set(s * 0.208, 0.448, 0.005);
    ep.rotation.z = -s * 0.28;
    const eb = new THREE.Mesh(keep(new THREE.SphereGeometry(0.01, 8, 8)), matBrass);
    eb.position.set(s * 0.168, 0.464, 0.005);
    chestGroup.add(ep, eb);
  }

  // Gold Shield "M" Crest
  const crestShape = new THREE.Shape();
  crestShape.moveTo(-0.044, 0.05);
  crestShape.lineTo(0.044, 0.05);
  crestShape.lineTo(0.044, -0.008);
  crestShape.quadraticCurveTo(0.044, -0.044, 0, -0.06);
  crestShape.quadraticCurveTo(-0.044, -0.044, -0.044, -0.008);
  crestShape.closePath();
  const crestBase = new THREE.Mesh(
    keep(new THREE.ExtrudeGeometry(crestShape, {
      depth: 0.014, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2,
    })),
    matBrass
  );
  crestBase.position.set(-0.15, 0.258, 0.204);
  crestBase.rotation.y = -0.24;
  const crestFace = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.072, 0.072)), matCrest);
  crestFace.position.set(-0.154, 0.264, 0.224);
  crestFace.rotation.y = -0.24;
  chestGroup.add(crestBase, crestFace);

  // Chest Pocket + Pen
  const chestPocket = new THREE.Mesh(
    keep(new RoundedBoxGeometry(0.106, 0.102, 0.028, 2, 0.008)),
    matJacketPlain
  );
  chestPocket.position.set(0.15, 0.245, 0.204);
  chestPocket.rotation.y = 0.24;
  const cpFlap = new THREE.Mesh(
    keep(new RoundedBoxGeometry(0.112, 0.03, 0.032, 2, 0.007)),
    matHat
  );
  cpFlap.position.set(0.15, 0.285, 0.207);
  cpFlap.rotation.y = 0.24;
  const pen = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(0.009, 0.009, 0.095, 10)),
    keep(new THREE.MeshStandardMaterial({ color: '#395A7A', roughness: 0.28, metalness: 0.68 }))
  );
  pen.position.set(0.145, 0.326, 0.214);
  pen.rotation.z = -0.08;
  const penTip = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 10)), matSilver);
  penTip.position.set(0.141, 0.368, 0.214);
  chestGroup.add(chestPocket, cpFlap, pen, penTip);

  // ONE CONTINUOUS TWIST-FREE FLAT BANDOLIER STRAP looping from back -> shoulder -> front!
  for (const s of [-1, 1]) {
    const continuousPts = [
      new THREE.Vector3(-s * 0.195, -0.015, -0.21),
      new THREE.Vector3(-s * 0.065, 0.12, -0.212),
      new THREE.Vector3(s * 0.085, 0.28, -0.205),
      new THREE.Vector3(s * 0.148, 0.425, -0.145),
      new THREE.Vector3(s * 0.155, 0.468, -0.01),
      new THREE.Vector3(s * 0.132, 0.365, 0.192),
      new THREE.Vector3(0, 0.182, 0.222),
      new THREE.Vector3(-s * 0.188, 0.04, 0.205),
      new THREE.Vector3(-s * 0.285, -0.005, 0.05),
    ];
    chestGroup.add(
      new THREE.Mesh(
        keep(buildFlatStrapGeo(continuousPts, 0.025, 0.008, 44)),
        matLeather
      )
    );

    // Brass adjuster buckle on upper chest strap
    const roller = new THREE.Mesh(keep(new RoundedBoxGeometry(0.056, 0.028, 0.018, 2, 0.004)), matBrass);
    roller.position.set(s * 0.105, 0.315, 0.218);
    roller.rotation.z = s * 0.72;
    chestGroup.add(roller);
  }
  const strapKeep = new THREE.Mesh(keep(new RoundedBoxGeometry(0.044, 0.044, 0.018, 2, 0.005)), matBrass);
  strapKeep.position.set(0, 0.182, 0.232);
  strapKeep.rotation.z = Math.PI / 4;
  chestGroup.add(strapKeep);

  // ── 3. SATCHEL (+ FIELD JOURNAL + BRUSH) & VINTAGE LEICA CAMERA ──
  const satchelPivot = new THREE.Group();
  satchelPivot.position.set(-0.305, 0.025, 0.02);
  chestGroup.add(satchelPivot);

  const bagBody = new THREE.Mesh(keep(new RoundedBoxGeometry(0.145, 0.225, 0.242, 4, 0.026)), matLeather);
  bagBody.position.set(-0.04, -0.1, 0);
  bagBody.rotation.z = 0.09;
  const bagFlap = new THREE.Mesh(keep(new RoundedBoxGeometry(0.16, 0.12, 0.254, 4, 0.022)), matLeatherDark);
  bagFlap.position.set(-0.046, -0.024, 0);
  bagFlap.rotation.z = 0.09;
  const bagBuckle = new THREE.Mesh(keep(new RoundedBoxGeometry(0.026, 0.048, 0.044, 2, 0.006)), matBrass);
  bagBuckle.position.set(-0.122, -0.068, 0);
  const journal = new THREE.Mesh(keep(new RoundedBoxGeometry(0.036, 0.135, 0.105, 2, 0.008)), matNotebook);
  journal.position.set(-0.01, 0.035, -0.048);
  journal.rotation.set(-0.12, 0, 0.18);
  const brushHandle = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(0.014, 0.011, 0.22, 10)),
    keep(new THREE.MeshStandardMaterial({ color: '#B57B40', roughness: 0.62 }))
  );
  brushHandle.position.set(-0.015, 0.04, 0.068);
  brushHandle.rotation.z = -0.35;
  const brushFerrule = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.018, 0.016, 0.026, 10)), matSilver);
  brushFerrule.position.set(0.022, 0.138, 0.068);
  brushFerrule.rotation.z = -0.35;
  const brushBristle = new THREE.Mesh(keep(new THREE.ConeGeometry(0.032, 0.072, 12)), matLace);
  brushBristle.position.set(0.04, 0.18, 0.068);
  brushBristle.rotation.z = -0.35;
  satchelPivot.add(bagBody, bagFlap, bagBuckle, journal, brushHandle, brushFerrule, brushBristle);

  const cameraPivot = new THREE.Group();
  cameraPivot.position.set(0.28, 0.05, 0.138);
  chestGroup.add(cameraPivot);

  const addCamMeshes = (parent: THREE.Object3D) => {
    const camBody = new THREE.Mesh(keep(new RoundedBoxGeometry(0.186, 0.122, 0.088, 3, 0.014)), matSilver);
    camBody.rotation.y = 0.42;
    const camWrap = new THREE.Mesh(keep(new RoundedBoxGeometry(0.19, 0.076, 0.092, 2, 0.01)), matLeatherDark);
    camWrap.position.y = -0.012;
    camWrap.rotation.y = 0.42;
    const camLens = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.045, 0.052, 0.06, 22)), matSilver);
    camLens.rotation.set(Math.PI / 2, 0, -0.42);
    camLens.position.set(0.024, -0.004, 0.056);
    const camGlass = new THREE.Mesh(
      keep(new THREE.CylinderGeometry(0.034, 0.034, 0.014, 18)),
      keep(new THREE.MeshPhysicalMaterial({ color: '#0F253E', roughness: 0.03, clearcoat: 1 }))
    );
    camGlass.rotation.set(Math.PI / 2, 0, -0.42);
    camGlass.position.set(0.036, -0.004, 0.082);
    const camShutter = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.014, 0.014, 0.024, 12)), matBrass);
    camShutter.position.set(-0.048, 0.068, 0.012);
    const camVF = new THREE.Mesh(keep(new RoundedBoxGeometry(0.054, 0.028, 0.05, 2, 0.005)), matInkBadge);
    camVF.position.set(0.012, 0.068, 0.005);
    camVF.rotation.y = 0.42;
    parent.add(camBody, camWrap, camLens, camGlass, camShutter, camVF);
  };
  addCamMeshes(cameraPivot);

  // ── 4. SEAMLESS CLAVICLES + TAPERED CREASED SLEEVES + 5-FINGER HANDS ──
  const buildArm = (side: -1 | 1) => {
    const clavicle = new THREE.Group();
    clavicle.position.set(side * 0.125, 0.42, 0);
    chestGroup.add(clavicle);

    const shoulder = new THREE.Group();
    shoulder.rotation.order = 'ZYX';
    // Tucked deeply inside shoulder slope -> ZERO blocky horizontal shelf!
    shoulder.position.set(side * 0.135, -0.04, 0);
    clavicle.add(shoulder);

    // Large rounded deltoid sphere blending smoothly right into torso trapezius
    const shBall = new THREE.Mesh(keep(new THREE.SphereGeometry(0.086, 20, 16)), matJacketPlain);
    shBall.scale.set(1.06, 1.0, 0.96);
    shoulder.add(shBall);

    const upperPts = [
      new THREE.Vector2(0.01, -0.255),
      new THREE.Vector2(0.06, -0.238),
      new THREE.Vector2(0.066, -0.18), // slight fabric crease pinch!
      new THREE.Vector2(0.072, -0.12),
      new THREE.Vector2(0.082, -0.02),
      new THREE.Vector2(0.07, 0.04),
      new THREE.Vector2(0.01, 0.06),
    ];
    const upperGeo = keep(bakeVerticalAO(new THREE.LatheGeometry(upperPts, 26), -0.255, 0.06, 0.8));
    shoulder.add(new THREE.Mesh(upperGeo, matJacket));

    const elbow = new THREE.Group();
    elbow.rotation.order = 'ZYX';
    elbow.position.set(0, -0.248, 0);
    shoulder.add(elbow);

    elbow.add(new THREE.Mesh(keep(new THREE.SphereGeometry(0.061, 16, 12)), matJacketPlain));

    const forePts = [
      new THREE.Vector2(0.01, -0.215),
      new THREE.Vector2(0.056, -0.2),
      new THREE.Vector2(0.07, -0.155), // soft cuff gather puff!
      new THREE.Vector2(0.062, -0.09),
      new THREE.Vector2(0.064, -0.02),
      new THREE.Vector2(0.058, 0.01),
      new THREE.Vector2(0.01, 0.015),
    ];
    const foreGeo = keep(bakeVerticalAO(new THREE.LatheGeometry(forePts, 26), -0.215, 0.015, 0.78));
    elbow.add(new THREE.Mesh(foreGeo, matJacket));

    const cuff = new THREE.Mesh(keep(new THREE.TorusGeometry(0.063, 0.02, 12, 24)), matLeatherDark);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.195;
    const innerCuff = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.046, 0.042, 0.026, 16)), matShirt);
    innerCuff.position.y = -0.214;
    elbow.add(cuff, innerCuff);

    const wrist = new THREE.Group();
    wrist.rotation.order = 'ZYX';
    wrist.position.set(0, -0.222, 0);
    elbow.add(wrist);

    const hand = buildSculptedHand(side, matSkin, keep);
    wrist.add(hand.group);

    return { clavicle, shoulder, elbow, wrist, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Brass Magnifying Glass + Scan Ring
  const magGlass = new THREE.Group();
  magGlass.position.set(0, -0.05, 0.055);
  magGlass.visible = false;
  const mgHandle = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.015, 0.019, 0.16, 12)), matLeather);
  mgHandle.position.y = 0.06;
  const mgRim = new THREE.Mesh(keep(new THREE.TorusGeometry(0.098, 0.017, 14, 28)), matBrass);
  mgRim.position.y = 0.235;
  const mgLens = new THREE.Mesh(keep(new THREE.CircleGeometry(0.09, 24)), matLensGlass);
  mgLens.position.y = 0.235;
  const scanRingGroup = new THREE.Group();
  scanRingGroup.position.set(0, 0.235, 0.08);
  scanRingGroup.add(
    new THREE.Mesh(
      keep(new THREE.RingGeometry(0.095, 0.105, 28)),
      keep(new THREE.MeshBasicMaterial({ color: '#FFD400', transparent: true, opacity: 0.72, side: THREE.DoubleSide }))
    )
  );
  magGlass.add(mgHandle, mgRim, mgLens, scanRingGroup);
  leftArm.wrist.add(magGlass);

  // Hand-held Leica + Full-Volume 3D Golden Starburst Flash
  const handCamera = new THREE.Group();
  handCamera.position.set(0, -0.03, 0.1);
  handCamera.rotation.y = -0.18;
  handCamera.scale.setScalar(0.92);
  handCamera.visible = false;
  addCamMeshes(handCamera);
  const flashBurst = new THREE.Group();
  flashBurst.position.set(0.036, 0.015, 0.11);
  flashBurst.visible = false;
  flashBurst.add(
    new THREE.Mesh(
      keep(new THREE.SphereGeometry(0.052, 14, 12)),
      keep(new THREE.MeshBasicMaterial({ color: '#FFFBE0', transparent: true, opacity: 0.76, depthWrite: false }))
    ),
    new THREE.Mesh(
      keep(new THREE.OctahedronGeometry(0.105, 0)),
      keep(new THREE.MeshBasicMaterial({ color: '#FFE37A', transparent: true, opacity: 0.4, depthWrite: false }))
    )
  );
  for (let p = 0; p < 2; p++) {
    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(keep(new THREE.CircleGeometry(0.105, 4)), matFlash);
      spike.scale.set(0.1, 1.1, 1);
      spike.rotation.y = p === 1 ? Math.PI / 2 : 0;
      spike.rotation.z = (i * Math.PI) / 4;
      flashBurst.add(spike);
    }
  }
  handCamera.add(flashBurst);
  rightArm.wrist.add(handCamera);

  // ── 5. NECK & REFINED OVAL-HEART HEAD (DEEP-SET EYES + FLUFFY HAIR + FEDORA!) ──
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.47, 0);
  chestGroup.add(neckGroup);

  const neck = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.074, 0.088, 0.125, 22)), matSkin);
  neck.position.y = 0.035;
  neckGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.09, 0);
  neckGroup.add(headGroup);

  const headMesh = new THREE.Mesh(keep(buildSculptedHeadGeo()), matSkin);
  headMesh.position.y = HEAD_CY;
  headGroup.add(headMesh);

  // Sculpted Ears tucked proportionally to narrower oval skull
  for (const s of [-1, 1]) {
    const earOuter = new THREE.Mesh(keep(new THREE.SphereGeometry(0.068, 18, 16)), matSkin);
    earOuter.scale.set(0.42, 1.08, 0.72);
    earOuter.position.set(s * 0.278, 0.295, -0.018);
    const earIn = new THREE.Mesh(keep(new THREE.SphereGeometry(0.036, 12, 10)), matSkinLid);
    earIn.scale.set(0.3, 0.88, 0.54);
    earIn.position.set(s * 0.283, 0.295, -0.01);
    headGroup.add(earOuter, earIn);
  }

  // Sculpted Nose Bridge + Cute Upturned Tip + Subtle Nostril Shadow Dots!
  const nz = headZ(0, 0.252);
  const noseBridge = new THREE.Mesh(keep(new THREE.CapsuleGeometry(0.016, 0.048, 6, 10)), matSkin);
  noseBridge.position.set(0, 0.282, nz - 0.008);
  noseBridge.rotation.x = -0.32;
  const nose = new THREE.Mesh(keep(new THREE.SphereGeometry(0.036, 18, 14)), matSkin);
  nose.scale.set(1.08, 0.76, 1.15);
  nose.position.set(0, 0.246, nz + 0.012);
  const noseGlow = new THREE.Mesh(
    keep(new THREE.CircleGeometry(0.02, 14)),
    keep(new THREE.MeshBasicMaterial({ color: '#E07B5F', transparent: true, opacity: 0.34, depthWrite: false }))
  );
  noseGlow.position.set(0, 0.246, nz + 0.054);
  headGroup.add(noseBridge, nose, noseGlow);

  // Soft Rosy Cheeks
  const cheekGeo = keep(new THREE.CircleGeometry(0.05, 20));
  const cz = headZ(0.168, 0.218);
  const cheekLeft = new THREE.Mesh(cheekGeo, matBlush);
  cheekLeft.position.set(-0.168, 0.218, cz + 0.008);
  cheekLeft.rotation.y = -0.58;
  const cheekRight = new THREE.Mesh(cheekGeo, matBlush);
  cheekRight.position.set(0.168, 0.218, cz + 0.008);
  cheekRight.rotation.y = 0.58;
  headGroup.add(cheekLeft, cheekRight);

  // Subtle youthful blush dots (hidden unless laughing/excited)
  const dimpleGeo = keep(new THREE.CircleGeometry(0.014, 12));
  const dz = headZ(0.08, 0.172);
  const dimpleLeft = new THREE.Mesh(dimpleGeo, matBlush);
  dimpleLeft.position.set(-0.08, 0.172, dz + 0.008);
  dimpleLeft.rotation.y = -0.35;
  dimpleLeft.visible = false;
  const dimpleRight = new THREE.Mesh(dimpleGeo, matBlush);
  dimpleRight.position.set(0.08, 0.172, dz + 0.008);
  dimpleRight.rotation.y = 0.35;
  dimpleRight.visible = false;
  headGroup.add(dimpleLeft, dimpleRight);

  // ── VOLUMINOUS LAYERED CHESTNUT HAIR (ROOT AO + TOUSLED CURLS + NAPE!) ──
  const headCenter = new THREE.Vector3(0, HEAD_CY, 0);
  const hairShellGeo = keep(new THREE.SphereGeometry(0.3, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.56));
  hairShellGeo.scale(1.08, 0.99, 1.04);
  const hairShell = new THREE.Mesh(hairShellGeo, matHairCap);
  hairShell.position.set(0, 0.34, -0.02);
  hairShell.rotation.x = -0.56;
  headGroup.add(hairShell);

  const lockSpecs: Array<{ pts: THREE.Vector3[]; w: number[]; th: number[] }> = [
    // Playful asymmetrical front bangs peeking out below hat brim!
    {
      pts: [
        new THREE.Vector3(0.06, 0.56, 0.12),
        new THREE.Vector3(-0.04, 0.535, 0.22),
        new THREE.Vector3(-0.165, 0.475, 0.224),
        new THREE.Vector3(-0.245, 0.415, 0.165),
      ],
      w: [0.072, 0.074, 0.052, 0.008],
      th: [0.048, 0.056, 0.042, 0.006],
    },
    {
      pts: [
        new THREE.Vector3(0.04, 0.57, 0.1),
        new THREE.Vector3(-0.015, 0.542, 0.22),
        new THREE.Vector3(-0.088, 0.486, 0.24),
        new THREE.Vector3(-0.145, 0.448, 0.228),
      ],
      w: [0.066, 0.064, 0.046, 0.007],
      th: [0.044, 0.052, 0.036, 0.006],
    },
    {
      pts: [
        new THREE.Vector3(0.03, 0.565, 0.11),
        new THREE.Vector3(0.115, 0.528, 0.21),
        new THREE.Vector3(0.205, 0.468, 0.19),
        new THREE.Vector3(0.26, 0.41, 0.135),
      ],
      w: [0.068, 0.068, 0.046, 0.007],
      th: [0.046, 0.054, 0.04, 0.006],
    },
    {
      pts: [
        new THREE.Vector3(0.09, 0.545, 0.13),
        new THREE.Vector3(0.072, 0.505, 0.225),
        new THREE.Vector3(0.03, 0.462, 0.245),
        new THREE.Vector3(-0.018, 0.448, 0.242),
      ],
      w: [0.054, 0.05, 0.034, 0.006],
      th: [0.038, 0.042, 0.03, 0.005],
    },
    // Outer fluffy tousled wave curls peeking cleanly beyond hat brim!
    ...([-1, 1] as const).map((s) => ({
      pts: [
        new THREE.Vector3(s * 0.22, 0.495, 0.08),
        new THREE.Vector3(s * 0.295, 0.415, 0.075),
        new THREE.Vector3(s * 0.305, 0.315, 0.045),
        new THREE.Vector3(s * 0.268, 0.225, 0.025),
      ],
      w: [0.064, 0.066, 0.048, 0.009],
      th: [0.048, 0.054, 0.038, 0.006],
    })),
    ...([-1, 1] as const).map((s) => ({
      pts: [
        new THREE.Vector3(s * 0.245, 0.435, -0.05),
        new THREE.Vector3(s * 0.3, 0.335, -0.075),
        new THREE.Vector3(s * 0.285, 0.23, -0.09),
        new THREE.Vector3(s * 0.23, 0.165, -0.09),
      ],
      w: [0.06, 0.06, 0.042, 0.008],
      th: [0.046, 0.048, 0.034, 0.006],
    })),
    // Layered cascading nape locks covering back of head with rich sculpted volume!
    ...([-0.21, -0.14, -0.07, 0, 0.07, 0.14, 0.21] as const).map((bx, idx) => ({
      pts: [
        new THREE.Vector3(bx * 0.85, 0.47, -0.19),
        new THREE.Vector3(bx * 1.08, 0.33, -0.275),
        new THREE.Vector3(bx * 1.02, 0.19 + (idx % 2) * 0.022, -0.262),
        new THREE.Vector3(bx * 0.86, 0.105 + (idx % 2) * 0.02, -0.195),
      ],
      w: [0.068, 0.076, 0.054, 0.01],
      th: [0.052, 0.058, 0.044, 0.008],
    })),
  ];
  for (const ls of lockSpecs) {
    headGroup.add(
      new THREE.Mesh(keep(buildHairLockGeo(ls.pts, ls.w, ls.th, headCenter, true, 22, 10)), matHair)
    );
  }

  // ── DEEP-SET GLOSSY PIXAR EYES + FLESHY EYELID RIMS + CORNEA DOME ──
  const buildEye = (side: -1 | 1) => {
    const ex = side * 0.102;
    const ey = 0.312;
    const ez = headZ(ex, ey);
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, ey, ez - 0.02); // nested cleanly inside recessed orbital cavity!
    eyeGroup.rotation.y = side * 0.19;
    headGroup.add(eyeGroup);

    const sclera = new THREE.Mesh(keep(new THREE.SphereGeometry(0.068, 28, 24)), matSclera);
    sclera.scale.set(1.02, 1.08, 0.56);
    eyeGroup.add(sclera);

    const pupilGroup = new THREE.Group();
    pupilGroup.position.z = 0.04;
    eyeGroup.add(pupilGroup);
    pupilGroup.add(new THREE.Mesh(keep(new THREE.CircleGeometry(0.046, 36)), matIris));

    const cornea = new THREE.Mesh(
      keep(new THREE.SphereGeometry(0.07, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.45)),
      matCornea
    );
    cornea.rotation.x = Math.PI / 2;
    cornea.scale.set(1.0, 1.06, 0.64);
    cornea.position.z = 0.005;
    cornea.castShadow = false;
    cornea.receiveShadow = false;
    eyeGroup.add(cornea);

    // Sculpted fleshy upper eyelid rim framing sclera in soft almond arc + lash line!
    const upperRimPts = [
      new THREE.Vector3(-0.062, 0.006, 0.028),
      new THREE.Vector3(-0.02, 0.052, 0.044),
      new THREE.Vector3(0.022, 0.05, 0.044),
      new THREE.Vector3(0.062, 0.008, 0.028),
    ];
    eyeGroup.add(
      new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperRimPts), 16, 0.0095, 8, false)), matSkinLid)
    );
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.062, 0.01, 0.032),
      new THREE.Vector3(0, 0.05, 0.048),
      new THREE.Vector3(0.062, 0.012, 0.03),
    ]);
    eyeGroup.add(new THREE.Mesh(keep(new THREE.TubeGeometry(lashCurve, 16, 0.0068, 8, false)), matDarkLine));

    // Upper blinking skin dome shutter
    const lidGroup = new THREE.Group();
    eyeGroup.add(lidGroup);
    const lidGeo = keep(new THREE.SphereGeometry(0.075, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52));
    lidGeo.scale(1.06, 1.12, 0.68);
    const lidCap = new THREE.Mesh(lidGeo, matSkin);
    lidCap.rotation.x = Math.PI / 2;
    const closedLash = new THREE.Mesh(keep(new THREE.TorusGeometry(0.054, 0.0075, 8, 22, Math.PI)), matDarkLine);
    closedLash.position.set(0, -0.006, 0.052);
    closedLash.rotation.z = Math.PI;
    lidGroup.add(lidCap, closedLash);
    lidGroup.rotation.x = -2.28;

    // Lower cheek cushion — strictly hidden at neutral, lifts cleanly on big smiles
    const botLidGeo = keep(new THREE.SphereGeometry(0.074, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.3));
    botLidGeo.scale(1.05, 1.05, 0.68);
    const eyelidBot = new THREE.Mesh(botLidGeo, matSkin);
    eyelidBot.rotation.x = 3.25;
    eyelidBot.visible = false;
    eyeGroup.add(eyelidBot);

    const squint = new THREE.Mesh(keep(new THREE.TorusGeometry(0.052, 0.0115, 10, 22, Math.PI)), matDarkLine);
    squint.position.set(0, -0.01, 0.052);
    squint.visible = false;
    eyeGroup.add(squint);

    return { eyeGroup, cornea, pupilGroup, lidGroup, eyelidBot, squint };
  };

  const leftEye = buildEye(-1);
  const rightEye = buildEye(1);

  // Expressive sculpted eyebrows sitting cleanly on supraorbital ridge!
  const buildBrow = (side: -1 | 1) => {
    const bz = headZ(0.102, 0.42) + 0.024;
    const geo = buildHairLockGeo(
      [
        new THREE.Vector3(-side * 0.05, -0.006, -0.006),
        new THREE.Vector3(0, 0.013, 0.008),
        new THREE.Vector3(side * 0.052, -0.007, -0.012),
      ],
      [0.015, 0.016, 0.004],
      [0.012, 0.014, 0.004],
      new THREE.Vector3(0, 0, -0.05),
      false,
      14,
      8
    );
    keep(geo);
    const b = new THREE.Mesh(geo, matHairCap);
    b.position.set(side * 0.102, 0.42, bz);
    b.rotation.y = side * 0.2;
    headGroup.add(b);
    return b;
  };
  const browLeft = buildBrow(-1);
  const browRight = buildBrow(1);

  // Delicate Thin Antique-Bronze Round Glasses + Tiny Gold Nose Bridge Pads!
  const glassesGroup = new THREE.Group();
  glassesGroup.position.set(0, 0.312, 0.285);
  headGroup.add(glassesGroup);

  for (const s of [-1, 1]) {
    const rx = s * 0.108;
    const ryRot = s * 0.15;
    const rim = new THREE.Mesh(keep(new THREE.TorusGeometry(0.088, 0.0068, 14, 40)), matGlassesRim);
    rim.position.set(rx, 0, -0.004);
    rim.rotation.y = ryRot;
    const glass = new THREE.Mesh(keep(new THREE.CircleGeometry(0.085, 32)), matLensGlass);
    glass.position.set(rx, 0, -0.002);
    glass.rotation.y = ryRot;
    const pad = new THREE.Mesh(keep(new THREE.SphereGeometry(0.0085, 8, 8)), matBrass);
    pad.position.set(s * 0.026, -0.012, -0.018);
    const hx = s * (0.108 + 0.088 * Math.cos(0.15));
    const hz = -0.004 - 0.088 * Math.sin(0.15);
    const templeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx, 0.004, hz),
      new THREE.Vector3(s * 0.258, 0.01, -0.12),
      new THREE.Vector3(s * 0.284, 0.012, -0.275),
      new THREE.Vector3(s * 0.272, -0.024, -0.33),
    ]);
    const temple = new THREE.Mesh(keep(new THREE.TubeGeometry(templeCurve, 18, 0.0052, 6, false)), matGlassesRim);
    glassesGroup.add(rim, glass, pad, temple);
  }
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.021, 0.006, 0.006),
    new THREE.Vector3(0, 0.018, 0.014),
    new THREE.Vector3(0.021, 0.006, 0.006),
  ]);
  glassesGroup.add(new THREE.Mesh(keep(new THREE.TubeGeometry(bridgeCurve, 12, 0.0058, 6, false)), matGlassesRim));

  // Tapered sculpted lips hugging curved jaw surface!
  const makeLipCurve = (sign: 1 | -1) => {
    const pts: THREE.Vector3[] = [];
    const widths: number[] = [];
    const thicks: number[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = (i / 6) * 2 - 1;
      const mx = t * 0.062;
      const my = 0.168 + sign * (t * t * 0.025 - 0.011);
      pts.push(new THREE.Vector3(mx, my, headZ(mx, my) + 0.009));
      const taper = Math.sin((i / 6) * Math.PI);
      widths.push(0.0028 + taper * 0.0068);
      thicks.push(0.0026 + taper * 0.0056);
    }
    return keep(buildHairLockGeo(pts, widths, thicks, new THREE.Vector3(0, 0.165, 0), false, 20, 8));
  };
  const mouthRest = new THREE.Mesh(makeLipCurve(1), matLip);
  const mouthFrown = new THREE.Mesh(makeLipCurve(-1), matLip);
  mouthFrown.visible = false;
  headGroup.add(mouthRest, mouthFrown);

  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, 0.164, headZ(0, 0.164) + 0.005);
  mouthOpenGroup.visible = false;
  const mouthLipRing = new THREE.Mesh(keep(new THREE.TorusGeometry(0.046, 0.009, 10, 22)), matLip);
  mouthLipRing.scale.set(1.22, 0.8, 0.45);
  const mouthOpenCavity = new THREE.Mesh(keep(new THREE.SphereGeometry(0.05, 20, 16)), matMouthIn);
  mouthOpenCavity.scale.set(1.18, 0.76, 0.34);
  const mouthTeeth = new THREE.Mesh(keep(new RoundedBoxGeometry(0.074, 0.019, 0.02, 2, 0.005)), matTeeth);
  mouthTeeth.position.set(0, 0.02, 0.012);
  const mouthTongue = new THREE.Mesh(keep(new THREE.SphereGeometry(0.028, 14, 10)), matTongue);
  mouthTongue.scale.set(1.12, 0.52, 0.48);
  mouthTongue.position.set(0, -0.018, 0.011);
  mouthOpenGroup.add(mouthLipRing, mouthOpenCavity, mouthTeeth, mouthTongue);
  headGroup.add(mouthOpenGroup);

  const mouthO = new THREE.Mesh(keep(new THREE.TorusGeometry(0.023, 0.009, 10, 20)), matLip);
  mouthO.position.set(0, 0.164, headZ(0, 0.164) + 0.01);
  mouthO.visible = false;
  headGroup.add(mouthO);

  // ── 6. SLEEK CLASSIC SAFARI FEDORA HAT (TRIMMED BRIM 0.495 + FOLDED RIBBON BOW!) ──
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.515, -0.018);
  hatGroup.rotation.x = -0.16;
  headGroup.add(hatGroup);

  const crownPts = [
    new THREE.Vector2(0.285, -0.022),
    new THREE.Vector2(0.39, -0.036),
    new THREE.Vector2(0.478, -0.056),
    new THREE.Vector2(0.496, -0.048), // sleek classic brim lip (no mushroom saucer!)
    new THREE.Vector2(0.472, -0.034),
    new THREE.Vector2(0.395, -0.012),
    new THREE.Vector2(0.302, 0.006),
    new THREE.Vector2(0.292, 0.125),
    new THREE.Vector2(0.242, 0.255),
    new THREE.Vector2(0.132, 0.292),
    new THREE.Vector2(0.01, 0.298),
  ];
  const hatGeo = keep(bakeVerticalAO(new THREE.LatheGeometry(crownPts, 52), -0.06, 0.3, 0.72));
  hatGeo.scale(1.06, 1.0, 1.04);
  const hPos = hatGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);
    const r = Math.hypot(x, z);
    if (y > 0.23) y -= Math.exp(-(x * x) / 0.018) * 0.05; // authentic center fedora crease!
    if (y > 0.08 && y < 0.25 && z > 0.1) {
      const pinch = Math.exp(-((Math.abs(x) - 0.115) ** 2) / 0.007) * Math.exp(-((y - 0.175) ** 2) / 0.008);
      x *= 1 - pinch * 0.2;
      z -= pinch * 0.028;
    }
    if (r > 0.31) {
      const bt = (r - 0.31) / 0.2;
      const sideDip = (Math.abs(x) / (r + 0.001)) ** 2;
      y += bt * (0.044 * (1 - sideDip) - 0.032 * sideDip);
    }
    hPos.setXYZ(i, x, y, z);
  }
  hatGeo.computeVertexNormals();
  hatGroup.add(new THREE.Mesh(hatGeo, matHat));

  // Hat band ribbon + folded bow knot + brass side pin
  const hatBand = new THREE.Mesh(
    keep(new THREE.CylinderGeometry(0.3, 0.308, 0.068, 44, 1, true)),
    matLeatherDark
  );
  hatBand.scale.set(1.06, 1.0, 1.04);
  hatBand.position.y = 0.038;
  hatGroup.add(hatBand);

  const hatClasp = new THREE.Mesh(keep(new RoundedBoxGeometry(0.022, 0.062, 0.042, 2, 0.006)), matBrass);
  hatClasp.position.set(0.324, 0.038, 0.055);
  hatClasp.rotation.y = 0.18;
  hatGroup.add(hatClasp);

  for (const s of [-1, 1]) {
    const eyelet = new THREE.Mesh(keep(new THREE.TorusGeometry(0.014, 0.0045, 8, 12)), matBrass);
    eyelet.rotation.y = Math.PI / 2;
    eyelet.position.set(s * 0.315, 0.13, -0.01);
    hatGroup.add(eyelet);
  }

  // ── 7. AMBIENT 3D REACTION BADGES ──
  const sparkleGroup = new THREE.Group();
  sparkleGroup.position.set(0.56, 2.02, 0.14);
  sparkleGroup.visible = false;
  const spGeo = keep(new THREE.OctahedronGeometry(0.072, 0));
  spGeo.scale(0.85, 1.35, 0.4);
  sparkleGroup.add(new THREE.Mesh(spGeo, matGoldBadge));
  const sp2 = new THREE.Mesh(spGeo, matGoldBadge);
  sp2.scale.setScalar(0.56);
  sp2.position.set(-1.08, -0.14, 0);
  sparkleGroup.add(sp2);
  root.add(sparkleGroup);

  const questionGroup = new THREE.Group();
  questionGroup.position.set(0.6, 1.98, 0.14);
  questionGroup.visible = false;
  const qTile = new THREE.Mesh(keep(new RoundedBoxGeometry(0.185, 0.225, 0.032, 2, 0.012)), matInkBadge);
  const qBorder = new THREE.Mesh(keep(new RoundedBoxGeometry(0.21, 0.25, 0.02, 2, 0.012)), matGoldBadge);
  qBorder.position.z = -0.012;
  const qCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.038, 0.048, 0.028),
    new THREE.Vector3(0, 0.078, 0.028),
    new THREE.Vector3(0.042, 0.052, 0.028),
    new THREE.Vector3(0.024, 0.012, 0.028),
    new THREE.Vector3(0, -0.012, 0.028),
    new THREE.Vector3(0, -0.032, 0.028),
  ]);
  questionGroup.add(
    qBorder,
    qTile,
    new THREE.Mesh(keep(new THREE.TubeGeometry(qCurve, 18, 0.014, 8, false)), matGoldBadge)
  );
  const qDot = new THREE.Mesh(keep(new THREE.SphereGeometry(0.018, 10, 10)), matGoldBadge);
  qDot.position.set(0, -0.068, 0.028);
  questionGroup.add(qDot);
  root.add(questionGroup);

  const ideaGroup = new THREE.Group();
  ideaGroup.position.set(0.46, 1.98, 0.14);
  ideaGroup.visible = false;
  const d1 = new THREE.Mesh(keep(new THREE.SphereGeometry(0.028, 12, 12)), matShirt);
  d1.position.set(-0.07, -0.09, 0);
  const d2 = new THREE.Mesh(keep(new THREE.SphereGeometry(0.044, 12, 12)), matGoldBadge);
  d2.position.set(0.02, -0.01, 0);
  const d3 = new THREE.Mesh(keep(new THREE.SphereGeometry(0.064, 14, 14)), matGoldBadge);
  d3.position.set(0.12, 0.1, 0);
  ideaGroup.add(d1, d2, d3);
  root.add(ideaGroup);

  const listenGroup = new THREE.Group();
  listenGroup.position.set(0.52, 1.7, 0.14);
  listenGroup.visible = false;
  const barGeo = keep(new THREE.CapsuleGeometry(0.016, 0.11, 6, 8));
  for (let i = 0; i < 3; i++) {
    const bar = new THREE.Mesh(barGeo, matGoldBadge);
    bar.position.x = i * 0.055;
    bar.scale.y = i === 1 ? 1.35 : 0.85;
    listenGroup.add(bar);
  }
  root.add(listenGroup);

  enableShadows(bodyRoot, true, true);
  shadowMesh.castShadow = false;
  shadowMesh.receiveShadow = false;
  leftEye.eyeGroup.traverse((c) => { c.castShadow = false; });
  rightEye.eyeGroup.traverse((c) => { c.castShadow = false; });
  browLeft.castShadow = false;
  browRight.castShadow = false;
  glassesGroup.traverse((c) => { c.castShadow = false; });

  return {
    root,
    bodyRoot,
    pelvisGroup,
    waistGroup,
    chestGroup,
    neckGroup,
    headGroup,
    hatGroup,
    glassesGroup,
    eyeLeft: leftEye.eyeGroup,
    eyeRight: rightEye.eyeGroup,
    pupilLeft: leftEye.pupilGroup,
    pupilRight: rightEye.pupilGroup,
    eyelidTopLeft: leftEye.lidGroup,
    eyelidTopRight: rightEye.lidGroup,
    eyelidBotLeft: leftEye.eyelidBot,
    eyelidBotRight: rightEye.eyelidBot,
    squintLeft: leftEye.squint,
    squintRight: rightEye.squint,
    browLeft,
    browRight,
    mouthRest,
    mouthFrown,
    mouthOpenGroup,
    mouthOpenCavity,
    mouthTeeth,
    mouthTongue,
    mouthO,
    dimpleLeft,
    dimpleRight,
    cheekLeft,
    cheekRight,
    armLeftClavicle: leftArm.clavicle,
    armLeftShoulder: leftArm.shoulder,
    armLeftElbow: leftArm.elbow,
    armLeftWrist: leftArm.wrist,
    handLeft: leftArm.hand,
    armRightClavicle: rightArm.clavicle,
    armRightShoulder: rightArm.shoulder,
    armRightElbow: rightArm.elbow,
    armRightWrist: rightArm.wrist,
    handRight: rightArm.hand,
    magGlass,
    handCamera,
    flashBurst,
    scanRingGroup,
    legLeftHip: leftLeg.hip,
    legLeftKnee: leftLeg.knee,
    legLeftAnkle: leftLeg.ankle,
    legRightHip: rightLeg.hip,
    legRightKnee: rightLeg.knee,
    legRightAnkle: rightLeg.ankle,
    satchelPivot,
    cameraPivot,
    sparkleGroup,
    questionGroup,
    ideaGroup,
    listenGroup,
    shadowMesh,
    dispose: () => {
      for (const d of disposables) d.dispose();
      if (ownsTex) tex.dispose();
    },
  };
}

/**
 * Peak-3D Vintage Olive Willys Expedition Jeep with:
 * - Hammered steel normal map, fluted glass headlights in brass bezels, side-view mirror
 * - Hood cooling louvers, hood latches, 7-slot Willys radiator grille, coiled rope bumper
 * - Visible chassis rails, differential axles, leaf springs, rear jerrycan & exhaust pipe
 * - Split hollow windshield with wipers, 3-spoke steering wheel, side shovel & canvas seats!
 */
export function buildVintageJeep3DRig(sharedTextures?: ExplorerTextureSet): VintageJeep3DRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const keep = trackDisposable(disposables);
  const ownsTex = !sharedTextures;
  const tex = sharedTextures ?? createExplorerTextures();

  const matOlive = keep(
    enhanceCharacterShader(
      new THREE.MeshPhysicalMaterial({
        map: tex.jeepOliveMap,
        normalMap: tex.jeepNormalMap,
        normalScale: new THREE.Vector2(0.38, 0.38),
        roughness: 0.62,
        metalness: 0.18,
        sheen: 0.25,
        sheenColor: new THREE.Color('#A8A870'),
      }),
      { rimColor: '#FFE08A', rimStrength: 0.28, rimPower: 2.8 }
    )
  );
  const matOliveDark = keep(new THREE.MeshStandardMaterial({ color: '#393A1F', roughness: 0.76, metalness: 0.26 }));
  const matTire = keep(new THREE.MeshStandardMaterial({ map: tex.tireTreadMap, roughness: 0.94 }));
  const matTireSide = keep(new THREE.MeshStandardMaterial({ color: '#22211C', roughness: 0.92 }));
  const matSeat = keep(
    new THREE.MeshPhysicalMaterial({
      map: tex.leatherMap,
      normalMap: tex.leatherNormalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.56,
      clearcoat: 0.15,
    })
  );
  const matGlass = keep(
    new THREE.MeshPhysicalMaterial({
      color: '#CBE8F2',
      transparent: true,
      opacity: 0.34,
      roughness: 0.03,
      clearcoat: 1,
      depthWrite: false,
    })
  );
  const matCream = keep(new THREE.MeshStandardMaterial({ color: '#EFE5C8', roughness: 0.7 }));
  const matRope = keep(new THREE.MeshStandardMaterial({ color: '#BE9B60', roughness: 0.92 }));
  const matWood = keep(new THREE.MeshStandardMaterial({ color: '#9D6A3B', roughness: 0.75 }));
  const matMetal = keep(new THREE.MeshStandardMaterial({ color: '#8A8C86', roughness: 0.36, metalness: 0.85 }));
  const matBrass = keep(new THREE.MeshStandardMaterial({ color: '#D8AC42', roughness: 0.26, metalness: 0.9 }));
  const matBulb = keep(
    new THREE.MeshStandardMaterial({
      map: tex.headlightMap,
      emissive: new THREE.Color('#FFE07D'),
      emissiveIntensity: 1.55,
      roughness: 0.14,
    })
  );
  const matCone = keep(
    new THREE.MeshBasicMaterial({
      color: '#FFE28A',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const matRed = keep(
    new THREE.MeshStandardMaterial({
      color: '#C83B28',
      emissive: new THREE.Color('#C83B28'),
      emissiveIntensity: 0.45,
      roughness: 0.32,
    })
  );

  const group = new THREE.Group();
  const chassis = new THREE.Group();
  group.add(chassis);

  // Extruded Willys Tub with crisp beveled open doorway
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-1.05, 0.38);
  bodyShape.lineTo(1.12, 0.38);
  bodyShape.quadraticCurveTo(1.18, 0.38, 1.18, 0.5);
  bodyShape.lineTo(1.16, 0.92);
  bodyShape.quadraticCurveTo(1.15, 0.98, 1.04, 0.98);
  bodyShape.lineTo(0.42, 0.98);
  bodyShape.lineTo(0.36, 0.62);
  bodyShape.lineTo(-0.08, 0.62);
  bodyShape.lineTo(-0.18, 1.0);
  bodyShape.lineTo(-0.98, 1.0);
  bodyShape.quadraticCurveTo(-1.09, 0.98, -1.1, 0.86);
  bodyShape.closePath();

  const tubGeo = keep(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.96,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 4,
    })
  );
  tubGeo.translate(0, 0, -0.48);
  chassis.add(new THREE.Mesh(tubGeo, matOlive));

  // Center raised hood seam ridge + side engine cooling louvers
  const hoodRidge = new THREE.Mesh(keep(new RoundedBoxGeometry(0.84, 0.035, 0.04, 2, 0.008)), matOliveDark);
  hoodRidge.position.set(-0.62, 1.03, 0);
  chassis.add(hoodRidge);
  for (const sz of [-0.515, 0.515]) {
    for (let i = 0; i < 4; i++) {
      const louver = new THREE.Mesh(keep(new THREE.BoxGeometry(0.035, 0.14, 0.015)), matOliveDark);
      louver.position.set(-0.88 + i * 0.11, 0.82, sz);
      chassis.add(louver);
    }
  }

  // Flat-top Willys front fenders + arched rear wheel flares + mudflaps
  const fShape = new THREE.Shape();
  fShape.moveTo(-1.06, 0.68);
  fShape.lineTo(-0.42, 0.68);
  fShape.lineTo(-0.22, 0.42);
  fShape.lineTo(-0.34, 0.42);
  fShape.lineTo(-0.47, 0.62);
  fShape.lineTo(-1.02, 0.62);
  fShape.closePath();
  const frontFenderGeo = keep(
    new THREE.ExtrudeGeometry(fShape, {
      depth: 0.28, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: 2,
    })
  );
  frontFenderGeo.translate(0, 0, -0.14);
  for (const sz of [-0.59, 0.59]) {
    const ff = new THREE.Mesh(frontFenderGeo, matOlive);
    ff.position.z = sz;
    const rearArch = new THREE.Mesh(keep(new THREE.TorusGeometry(0.365, 0.035, 8, 22, Math.PI)), matOliveDark);
    rearArch.position.set(0.72, 0.34, sz);
    const mudflap = new THREE.Mesh(keep(new THREE.BoxGeometry(0.02, 0.2, 0.2)), matTireSide);
    mudflap.position.set(1.06, 0.28, sz);
    chassis.add(ff, rearArch, mudflap);
  }

  // Visible Undercarriage: Twin Frame Rails + Solid Axles + Differential Pumpkins + Exhaust!
  for (const rz of [-0.32, 0.32]) {
    const rail = new THREE.Mesh(keep(new RoundedBoxGeometry(2.14, 0.09, 0.075, 2, 0.015)), matOliveDark);
    rail.position.set(0.02, 0.33, rz);
    chassis.add(rail);
  }
  for (const ax of [-0.68, 0.72]) {
    const axle = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.036, 0.036, 1.18, 12)), matOliveDark);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(ax, 0.31, 0);
    const pumpkin = new THREE.Mesh(keep(new THREE.SphereGeometry(0.088, 12, 10)), matOliveDark);
    pumpkin.position.set(ax, 0.31, 0.08);
    chassis.add(axle, pumpkin);
  }
  const exhaust = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.026, 0.026, 0.9, 10)), matMetal);
  exhaust.rotation.z = Math.PI / 2;
  exhaust.position.set(0.76, 0.27, -0.34);
  chassis.add(exhaust);

  // 7-slot recessed Willys radiator grille + Hood Latches
  const grilleRecess = new THREE.Mesh(keep(new RoundedBoxGeometry(0.05, 0.34, 0.68, 2, 0.01)), matOliveDark);
  grilleRecess.position.set(-1.12, 0.72, 0);
  chassis.add(grilleRecess);
  const slatGeo = keep(new THREE.BoxGeometry(0.06, 0.28, 0.038));
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(slatGeo, matOlive);
    slat.position.set(-1.13, 0.72, i * 0.088);
    chassis.add(slat);
  }
  for (const lz of [-0.36, 0.36]) {
    const latch = new THREE.Mesh(keep(new RoundedBoxGeometry(0.11, 0.035, 0.045, 2, 0.008)), matOliveDark);
    latch.position.set(-0.92, 1.03, lz);
    chassis.add(latch);
  }

  // Heavy Bumper + Coiled Hemp Tow Rope
  const bumper = new THREE.Mesh(keep(new RoundedBoxGeometry(0.12, 0.11, 1.42, 2, 0.02)), matOliveDark);
  bumper.position.set(-1.22, 0.42, 0);
  chassis.add(bumper);
  for (const rz of [-0.28, -0.14, 0, 0.14, 0.28]) {
    const coil = new THREE.Mesh(keep(new THREE.TorusGeometry(0.088, 0.022, 10, 16)), matRope);
    coil.position.set(-1.22, 0.42, rz);
    coil.rotation.y = Math.PI / 2;
    chassis.add(coil);
  }

  // Hollow Split 2-Pane Windshield + Wipers + Round Side-View Mirror!
  const wsGroup = new THREE.Group();
  wsGroup.position.set(-0.22, 1.02, 0);
  wsGroup.rotation.z = -0.22;
  chassis.add(wsGroup);
  const strutBot = new THREE.Mesh(keep(new RoundedBoxGeometry(0.068, 0.14, 1.06, 2, 0.012)), matOlive);
  strutBot.position.set(0, 0.07, 0);
  const strutTop = new THREE.Mesh(keep(new RoundedBoxGeometry(0.058, 0.055, 1.06, 2, 0.01)), matOlive);
  strutTop.position.set(0, 0.54, 0);
  const strutMid = new THREE.Mesh(keep(new THREE.BoxGeometry(0.05, 0.46, 0.036)), matOliveDark);
  strutMid.position.set(0, 0.31, 0);
  wsGroup.add(strutBot, strutTop, strutMid);
  for (const sz of [-0.5, 0.5]) {
    const sideStrut = new THREE.Mesh(keep(new RoundedBoxGeometry(0.06, 0.48, 0.058, 2, 0.01)), matOlive);
    sideStrut.position.set(0, 0.3, sz);
    wsGroup.add(sideStrut);
  }
  const glassPane = new THREE.Mesh(keep(new THREE.BoxGeometry(0.02, 0.39, 0.96)), matGlass);
  glassPane.position.set(0, 0.32, 0);
  wsGroup.add(glassPane);
  for (const wz of [-0.22, 0.24]) {
    const wiper = new THREE.Mesh(keep(new THREE.BoxGeometry(0.022, 0.16, 0.018)), matTireSide);
    wiper.position.set(-0.02, 0.43, wz);
    wiper.rotation.x = 0.42;
    wsGroup.add(wiper);
  }
  // Round Side Mirror on Bent Bracket
  const mArm = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 8)), matOliveDark);
  mArm.rotation.x = Math.PI / 2;
  mArm.position.set(0, 0.28, 0.62);
  const mRim = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.068, 0.068, 0.02, 16)), matOliveDark);
  mRim.rotation.z = Math.PI / 2;
  mRim.position.set(0, 0.28, 0.72);
  const mGlass = new THREE.Mesh(keep(new THREE.CircleGeometry(0.058, 16)), matMetal);
  mGlass.rotation.y = Math.PI / 2;
  mGlass.position.set(0.012, 0.28, 0.72);
  wsGroup.add(mArm, mRim, mGlass);

  // Side Excavation Shovel + Rear Jerrycan!
  const shovelHandle = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 10)), matWood);
  shovelHandle.rotation.z = Math.PI / 2;
  shovelHandle.position.set(0.24, 0.56, 0.54);
  const shovelBlade = new THREE.Mesh(keep(new RoundedBoxGeometry(0.22, 0.17, 0.025, 2, 0.008)), matMetal);
  shovelBlade.position.set(-0.18, 0.56, 0.54);
  chassis.add(shovelHandle, shovelBlade);

  const jerry = new THREE.Mesh(keep(new RoundedBoxGeometry(0.14, 0.34, 0.24, 2, 0.02)), matOliveDark);
  jerry.position.set(1.24, 0.74, -0.34);
  const jCap = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 10)), matMetal);
  jCap.position.set(1.24, 0.93, -0.34);
  chassis.add(jerry, jCap);

  // Steering Column + 3-Spoke Metal Steering Wheel
  const col = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.022, 0.022, 0.38, 10)), matOliveDark);
  col.position.set(-0.1, 0.92, 0.22);
  col.rotation.z = 0.65;
  const steeringWheel = new THREE.Mesh(keep(new THREE.TorusGeometry(0.13, 0.02, 8, 22)), matTireSide);
  steeringWheel.position.set(0.02, 1.05, 0.22);
  steeringWheel.rotation.y = Math.PI / 2;
  steeringWheel.rotation.x = 0.5;
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(keep(new THREE.BoxGeometry(0.125, 0.016, 0.016)), matMetal);
    sp.rotation.z = (i * Math.PI * 2) / 3;
    steeringWheel.add(sp);
  }
  chassis.add(col, steeringWheel);

  for (const [sx, sy] of [[0.14, 0.94], [0.84, 0.98]] as const) {
    const back = new THREE.Mesh(keep(new RoundedBoxGeometry(0.12, 0.4, 0.84, 3, 0.03)), matSeat);
    back.position.set(sx + 0.12, sy, 0);
    back.rotation.z = -0.14;
    const cushion = new THREE.Mesh(keep(new RoundedBoxGeometry(0.32, 0.12, 0.84, 3, 0.03)), matSeat);
    cushion.position.set(sx - 0.04, sy - 0.2, 0);
    chassis.add(back, cushion);
  }

  // Rear Spare Wheel + Mount Bracket
  const spare = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 26)), matTireSide);
  spare.rotation.z = Math.PI / 2;
  spare.position.set(1.24, 0.72, 0.12);
  const spareRim = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.15, 0.15, 0.18, 16)), matOlive);
  spareRim.rotation.z = Math.PI / 2;
  spareRim.position.set(1.24, 0.72, 0.12);
  chassis.add(spare, spareRim);

  // Side 5-Point Cream Star Decal
  const starGeo = keep(new THREE.ShapeGeometry(makeFivePointStar(0.135, 0.055)));
  for (const sz of [-0.525, 0.525]) {
    const star = new THREE.Mesh(starGeo, matCream);
    star.position.set(0.76, 0.72, sz);
    star.rotation.y = sz > 0 ? 0 : Math.PI;
    chassis.add(star);
  }

  for (const tz of [-0.38, 0.38]) {
    const tail = new THREE.Mesh(keep(new THREE.SphereGeometry(0.052, 12, 12)), matRed);
    tail.position.set(1.2, 0.62, tz);
    chassis.add(tail);
  }

  // Fluted Glass Headlights in Brass Bezels + Volumetric Cones
  const headlightBulbs: THREE.Mesh[] = [];
  const headlightCones: THREE.Mesh[] = [];
  for (const hz of [-0.35, 0.35]) {
    const bezel = new THREE.Mesh(keep(new THREE.TorusGeometry(0.095, 0.018, 10, 22)), matBrass);
    bezel.rotation.y = Math.PI / 2;
    bezel.position.set(-1.13, 0.8, hz);
    chassis.add(bezel);

    const bulb = new THREE.Mesh(keep(new THREE.SphereGeometry(0.082, 14, 12)), matBulb);
    bulb.position.set(-1.12, 0.8, hz);
    chassis.add(bulb);
    headlightBulbs.push(bulb);

    const coneGeo = keep(new THREE.ConeGeometry(0.42, 1.85, 20, 1, true));
    coneGeo.rotateZ(-Math.PI / 2);
    const cone = new THREE.Mesh(coneGeo, matCone);
    cone.position.set(-2.02, 0.78, hz);
    chassis.add(cone);
    headlightCones.push(cone);
  }

  const wheels: THREE.Group[] = [];
  const wheelSteerLeft = new THREE.Group();
  const wheelSteerRight = new THREE.Group();
  wheelSteerLeft.position.set(-0.68, 0.32, 0.59);
  wheelSteerRight.position.set(-0.68, 0.32, -0.59);
  group.add(wheelSteerLeft, wheelSteerRight);

  const tireGeo = keep(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 30));
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = keep(new THREE.CylinderGeometry(0.18, 0.18, 0.236, 22));
  rimGeo.rotateX(Math.PI / 2);
  const hubGeo = keep(new THREE.CylinderGeometry(0.068, 0.068, 0.268, 14));
  hubGeo.rotateX(Math.PI / 2);
  const lugGeo = keep(new THREE.SphereGeometry(0.016, 6, 6));

  const addWheel = (parent: THREE.Object3D, px: number, py: number, pz: number, zSign: number) => {
    const wg = new THREE.Group();
    wg.position.set(px, py, pz);
    wg.add(new THREE.Mesh(tireGeo, [matTire, matTireSide, matTireSide]));
    wg.add(new THREE.Mesh(rimGeo, matOlive));
    wg.add(new THREE.Mesh(hubGeo, matOliveDark));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, matBrass);
      lug.position.set(Math.cos(a) * 0.125, Math.sin(a) * 0.125, zSign * 0.122);
      wg.add(lug);
    }
    parent.add(wg);
    wheels.push(wg);
  };
  addWheel(wheelSteerLeft, 0, 0, 0, 1);
  addWheel(wheelSteerRight, 0, 0, 0, -1);
  addWheel(group, 0.72, 0.32, 0.59, 1);
  addWheel(group, 0.72, 0.32, -0.59, -1);

  enableShadows(group, true, true);
  for (const c of headlightCones) {
    c.castShadow = false;
    c.receiveShadow = false;
  }

  return {
    group,
    chassis,
    wheelSteerLeft,
    wheelSteerRight,
    wheels,
    steeringWheel,
    headlightCones,
    headlightBulbs,
    dispose: () => {
      for (const d of disposables) d.dispose();
      if (ownsTex) tex.dispose();
    },
  };
}
