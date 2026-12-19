import * as THREE from 'three';

function hash2D(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Generates seamless brushed antique-brass bump & roughness maps so curved tripod legs,
 * collar rims, and planetary stalks catch tactile micro-anisotropic museum highlights.
 */
export function createBrushedBrassMaps(size = 512): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#3c3c3c'; // ~0.23 base roughness
  rCtx.fillRect(0, 0, size, size);

  // Fine horizontal lathe-brushed hairlines
  for (let y = 0; y < size; y++) {
    const n = hash2D(y, 13.7);
    const n2 = hash2D(y * 0.5, 41.3);
    const bVal = Math.round(112 + n * 28 + (n2 - 0.5) * 14);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, 1);

    // Subtle satin patina variation (roughness 0.16..0.34)
    const rVal = Math.round(42 + n * 32 + (n2 > 0.85 ? 18 : 0));
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, y, size, 1);
  }

  // Soft tarnished blotches for antique character
  for (let i = 0; i < 42; i++) {
    const cx = hash2D(i, 1.3) * size;
    const cy = hash2D(i, 7.9) * size;
    const rad = 18 + hash2D(i, 19.1) * 58;
    const g = rCtx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, 'rgba(110,110,110,0.22)');
    g.addColorStop(1, 'rgba(110,110,110,0)');
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  return {
    bumpMap,
    roughnessMap,
    dispose: () => {
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates hand-rubbed mahogany lacquer grain roughness & bump maps.
 */
export function createMahoganyMaps(size = 512): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#686868'; // ~0.41 satin varnish
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const wave = Math.sin(y * 0.08) * 0.5 + 0.5;
    const fine = hash2D(y, 92.4);
    const bVal = Math.round(115 + wave * 18 + (fine - 0.5) * 16);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, 1);

    const rVal = Math.round(88 + wave * 28 + (fine - 0.5) * 18);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.fillRect(0, y, size, 1);
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return {
    bumpMap,
    roughnessMap,
    dispose: () => {
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates a high-resolution translucent RGBA Saturn ring texture mapped radially (u = 0 inner -> 1 outer):
 * - Inner C-ring (crepe translucent dust)
 * - Bright dense B-ring (warm ivory-champagne bands)
 * - Crisp transparent Cassini Division
 * - Outer A-ring with delicate Encke Gap
 */
export function createSaturnRingTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 16;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(width, height);

  for (let x = 0; x < width; x++) {
    const t = x / (width - 1); // 0 = inner edge, 1 = outer edge
    const bandA = Math.sin(t * 92.0) * 0.5 + 0.5;
    const bandB = Math.sin(t * 240.0 + 1.3) * 0.5 + 0.5;
    const bandC = Math.sin(t * 48.0 - 0.4) * 0.5 + 0.5;
    const grain = hash2D(x, 4.1);

    let alpha = 0;
    let r = 214;
    let g = 194;
    let b = 152;

    if (t < 0.04) {
      alpha = 0;
    } else if (t < 0.22) {
      // Inner C-ring (crepe dust ring)
      const f = (t - 0.04) / 0.18;
      alpha = f * (0.28 + bandA * 0.12);
      r = 148 + bandC * 28;
      g = 136 + bandC * 24;
      b = 118 + bandC * 20;
    } else if (t < 0.59) {
      // Dense bright B-ring
      const lum = 0.78 + bandA * 0.14 + bandB * 0.06 + (grain - 0.5) * 0.05;
      alpha = Math.min(0.95, 0.76 + bandA * 0.18 + bandC * 0.06);
      r = 228 * lum;
      g = 205 * lum;
      b = 160 * lum;
    } else if (t < 0.655) {
      // Cassini Division (sharp dark transparent gap)
      alpha = 0.06 + (grain * 0.04);
      r = 85;
      g = 78;
      b = 70;
    } else if (t < 0.90) {
      // Outer A-ring with Encke Gap around t = 0.84
      const inEncke = Math.abs(t - 0.845) < 0.011;
      if (inEncke) {
        alpha = 0.05;
        r = 95;
        g = 88;
        b = 78;
      } else {
        const lum = 0.72 + bandA * 0.12 + bandB * 0.06;
        alpha = 0.58 + bandC * 0.16;
        r = 208 * lum;
        g = 191 * lum;
        b = 158 * lum;
      }
    } else if (t < 0.95) {
      // Narrow F-ring wisp
      const distF = Math.abs(t - 0.935);
      alpha = distF < 0.008 ? 0.34 * (1 - distF / 0.008) : 0.0;
      r = 212;
      g = 198;
      b = 172;
    }

    const rByte = Math.max(0, Math.min(255, Math.round(r)));
    const gByte = Math.max(0, Math.min(255, Math.round(g)));
    const bByte = Math.max(0, Math.min(255, Math.round(b)));
    const aByte = Math.max(0, Math.min(255, Math.round(alpha * 255)));

    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4;
      imgData.data[idx] = rByte;
      imgData.data[idx + 1] = gByte;
      imgData.data[idx + 2] = bByte;
      imgData.data[idx + 3] = aByte;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Generates a delicate gossamer cyan-silver ring texture for Uranus.
 */
export function createUranusRingTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 8;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(width, height);

  const bands = [
    { pos: 0.25, w: 0.03, a: 0.22 },
    { pos: 0.42, w: 0.04, a: 0.16 },
    { pos: 0.62, w: 0.025, a: 0.28 },
    { pos: 0.80, w: 0.05, a: 0.36 },
  ];

  for (let x = 0; x < width; x++) {
    const t = x / (width - 1);
    let alpha = 0;
    for (const band of bands) {
      const d = Math.abs(t - band.pos) / band.w;
      if (d < 1) alpha = Math.max(alpha, band.a * (1 - d * d));
    }
    const aByte = Math.round(alpha * 255);
    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4;
      imgData.data[idx] = 178;
      imgData.data[idx + 1] = 224;
      imgData.data[idx + 2] = 232;
      imgData.data[idx + 3] = aByte;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Builds a radial-UV flat ring geometry where UV.x runs 0 (innerRadius) -> 1 (outerRadius).
 * Essential for crisp concentric Saturn/Uranus ring textures.
 */
export function createRadialRingGeometry(
  innerRadius: number,
  outerRadius: number,
  segments = 96
): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, segments, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const span = Math.max(0.0001, outerRadius - innerRadius);

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = Math.hypot(v.x, v.y);
    const u = Math.max(0, Math.min(1, (r - innerRadius) / span));
    const angle = (Math.atan2(v.y, v.x) + Math.PI) / (Math.PI * 2);
    uv.setXY(i, u, angle);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Generates a soft circular contact AO shadow disc texture to ground the tripod feet.
 */
export function createContactShadowTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0.0, 'rgba(0,0,0,0.82)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.48)');
  grad.addColorStop(0.75, 'rgba(0,0,0,0.16)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a tiny circular bokeh star texture for twinkling bowl stars.
 */
export function createTwinkleStarTexture(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255,252,240,1.0)');
  grad.addColorStop(0.24, 'rgba(255,232,175,0.82)');
  grad.addColorStop(0.62, 'rgba(180,205,255,0.16)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a crisp extruded horological brass gear wheel with spoked cutouts for the central spindle.
 */
export function createBrassGearGeometry({
  teeth,
  outerRadius,
  innerRadius,
  thickness,
  spokes = 6,
}: {
  teeth: number;
  outerRadius: number;
  innerRadius: number;
  thickness: number;
  spokes?: number;
}): THREE.ExtrudeGeometry {
  const rootRadius = outerRadius * 0.89;
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.8;

    const p0x = Math.cos(a0) * rootRadius;
    const p0y = Math.sin(a0) * rootRadius;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootRadius, Math.sin(a1) * rootRadius);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * rootRadius, Math.sin(a4) * rootRadius);
  }
  shape.closePath();

  // Central bore hole
  const bore = new THREE.Path();
  bore.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  // Decorative spoke sector cutouts
  if (spokes > 0 && rootRadius - innerRadius > 0.024) {
    const rIn = innerRadius + (rootRadius - innerRadius) * 0.28;
    const rOut = rootRadius - (rootRadius - innerRadius) * 0.24;
    const spokeStep = (Math.PI * 2) / spokes;
    const pad = 0.22;

    for (let s = 0; s < spokes; s++) {
      const start = s * spokeStep + pad;
      const end = (s + 1) * spokeStep - pad;
      if (end <= start) continue;

      const hole = new THREE.Path();
      hole.absarc(0, 0, rOut, start, end, false);
      hole.absarc(0, 0, rIn, end, start, true);
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.14,
    bevelSize: thickness * 0.09,
    bevelSegments: 1,
    curveSegments: 8,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thickness * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Animated procedural GLSL solar photosphere with convection granulation & limb darkening.
 */
export function createSolarPhotosphereMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vObjPos;
      void main() {
        vObjPos = normalize(position);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vObjPos;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.05 + vec3(1.7, -1.2, 0.9);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        float ndotv = max(dot(n, v), 0.0);

        vec3 p = vObjPos * 4.6 + vec3(uTime * 0.08, -uTime * 0.05, uTime * 0.04);
        float n1 = fbm(p);
        float n2 = fbm(p * 2.2 - vec3(uTime * 0.11, uTime * 0.07, -uTime * 0.06));
        float plasma = smoothstep(0.18, 0.9, n1 * 0.65 + n2 * 0.45);

        // Warm museum molten-gold solar palette (calibrated for ACES tone mapping)
        vec3 deepAmber = vec3(0.68, 0.18, 0.02);
        vec3 goldenMid = vec3(1.18, 0.56, 0.08);
        vec3 hotIvory  = vec3(1.55, 1.24, 0.62);

        vec3 baseCol = mix(deepAmber, goldenMid, plasma);
        baseCol = mix(baseCol, hotIvory, smoothstep(0.58, 0.96, plasma));

        // Authentic limb darkening with warm glowing chromosphere rim
        float limb = pow(ndotv, 0.42);
        float rim = pow(1.0 - ndotv, 2.8);
        vec3 color = baseCol * (0.62 + 0.55 * limb) + vec3(1.25, 0.58, 0.12) * rim * 0.52;

        gl_FragColor = vec4(color, 1.0);
      }
    `,
    toneMapped: true,
  });
}

/**
 * Soft additive Fresnel corona glow around the Sun (subtle, museum-restrained halo).
 */
export function createSolarCoronaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        // BackSide normal faces away from view center -> peak right behind limb, smooth radial fade outward
        float rim = clamp(dot(-n, v), 0.0, 1.0);
        float glow = pow(rim, 3.6);
        float pulse = 0.94 + 0.06 * sin(uTime * 1.4);
        vec3 col = mix(vec3(0.95, 0.36, 0.05), vec3(1.0, 0.80, 0.35), pow(rim, 1.4));
        gl_FragColor = vec4(col * glow * 0.72 * pulse, glow * 0.65);
      }
    `,
  });
}

/**
 * Subtle Fresnel atmospheric scattering rim shader for planets.
 */
export function createAtmosphereMaterial(colorHex: string, intensity = 0.52): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.1);
        gl_FragColor = vec4(uColor * fresnel * uIntensity, fresnel * uIntensity);
      }
    `,
  });
}

/**
 * Procedural cratered Moon canvas texture (for Earth's orbiting mini-Moon).
 */
export function createMiniMoonTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size / 2;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#B8B3AA';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 42; i++) {
    const cx = hash2D(i, 2.7) * canvas.width;
    const cy = (0.15 + hash2D(i, 8.1) * 0.7) * canvas.height;
    const r = 2 + hash2D(i, 15.9) * 9;
    ctx.fillStyle = `rgba(92,89,84,${0.25 + hash2D(i, 21.3) * 0.25})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
