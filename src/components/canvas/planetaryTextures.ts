import * as THREE from 'three';

const textureCache: Map<string, EpochTextureSet> = new Map();
let cloudTextureCache: THREE.CanvasTexture | null = null;

export interface EpochTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  thermalMap: THREE.CanvasTexture;
  tectonicMap: THREE.CanvasTexture;
  biosphereMap: THREE.CanvasTexture;
}

// ── Seeded 3D Perlin noise on the unit sphere (zero polar/seam distortion) ──
const P = new Uint8Array(512);
const PERM = [
  151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225, 140, 36, 103, 30, 69, 142, 8, 99,
  37, 240, 21, 10, 23, 190, 6, 148, 247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32,
  57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175, 74, 165, 71, 134, 139, 48, 27,
  166, 77, 146, 158, 231, 83, 111, 229, 122, 60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244,
  102, 143, 54, 65, 25, 63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169, 200, 196, 135, 130,
  116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64, 52, 217, 226, 250, 124, 123, 5, 202, 38, 147,
  118, 126, 255, 82, 85, 212, 207, 206, 59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213,
  119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9, 129, 22, 39, 253, 19, 98, 108,
  110, 79, 113, 224, 232, 178, 185, 112, 104, 218, 246, 97, 228, 251, 34, 242, 193, 238, 210, 144, 12,
  191, 179, 162, 241, 81, 51, 145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157, 184,
  84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93, 222, 114, 67, 29, 24, 72, 243,
  141, 128, 195, 78, 66, 215, 61, 156, 180,
];
for (let i = 0; i < 256; i++) P[i] = P[256 + i] = PERM[i];

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function grad(hash: number, x: number, y: number, z: number): number {
  const h = hash & 15;
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}

function noise3(x: number, y: number, z: number): number {
  const X = Math.floor(x) & 255;
  const Y = Math.floor(y) & 255;
  const Z = Math.floor(z) & 255;
  x -= Math.floor(x);
  y -= Math.floor(y);
  z -= Math.floor(z);
  const u = fade(x);
  const v = fade(y);
  const w = fade(z);
  const A = P[X] + Y;
  const AA = P[A] + Z;
  const AB = P[A + 1] + Z;
  const B = P[X + 1] + Y;
  const BA = P[B] + Z;
  const BB = P[B + 1] + Z;
  return lerp(
    lerp(
      lerp(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u),
      lerp(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u),
      v
    ),
    lerp(
      lerp(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u),
      lerp(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u),
      v
    ),
    w
  );
}

function fbm(x: number, y: number, z: number, octaves = 5): number {
  let val = 0;
  let freq = 1;
  let amp = 0.5;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += noise3(x * freq, y * freq, z * freq) * amp;
    norm += amp;
    freq *= 2.08;
    amp *= 0.5;
  }
  return clamp01((val / norm) * 0.58 + 0.5);
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = clamp01(t);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function configureTex(canvas: HTMLCanvasElement, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates seamless spherical fBM planetary maps (albedo, bump, roughness,
 * emissive, thermal, tectonic, biosphere) with zero MS-Paint rectangles or seams.
 */
export function getEpochTexture(epochIndex: number): EpochTextureSet {
  const key = `epoch_fbm_v5_${epochIndex}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const W = 512;
  const H = 256;

  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d')!;
    return { c, ctx, img: ctx.createImageData(W, H) };
  };

  const diff = makeCanvas();
  const bump = makeCanvas();
  const rough = makeCanvas();
  const emis = makeCanvas();
  const therm = makeCanvas();
  const tect = makeCanvas();
  const bio = makeCanvas();

  // Distinct deterministic phase offset per geological eon
  const seedOff = epochIndex * 3.7 + 1.3;
  const seaLevel =
    epochIndex === 0 ? 0.99 :
    epochIndex === 1 ? 0.61 :
    epochIndex === 2 ? 0.54 :
    epochIndex === 3 ? 0.52 :
    epochIndex === 4 ? 0.45 :
    0.49;

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const latAbs = Math.abs(cosPhi); // 0 equator .. 1 pole

    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const theta = u * Math.PI * 2;
      const sx = sinPhi * Math.cos(theta);
      const sy = cosPhi;
      const sz = sinPhi * Math.sin(theta);

      // Domain-warped spherical continent elevation
      const warp = fbm(sx * 1.4 + seedOff, sy * 1.4 - seedOff * 0.5, sz * 1.4, 3) - 0.5;
      const freq = epochIndex === 4 ? 1.55 : epochIndex === 1 ? 2.6 : 2.1;
      const h = fbm(
        sx * freq + warp * 0.9 + seedOff,
        sy * freq + warp * 0.6,
        sz * freq - warp * 0.8 - seedOff * 0.4,
        5
      );
      const detail = fbm(sx * 8.5 + seedOff, sy * 8.5, sz * 8.5, 3);
      const ridged = 1 - Math.abs(noise3(sx * 5.2 + seedOff, sy * 5.2, sz * 5.2));

      const idx = (y * W + x) * 4;
      let col: [number, number, number] = [12, 24, 52];
      let eCol: [number, number, number] = [0, 0, 0];
      let bVal = 40;
      let rVal = 72; // oceans glossy-ish
      let thCol: [number, number, number] = [40, 120, 200];
      let bioCol: [number, number, number] = [4, 14, 10];
      let tcAlpha = 0;

      // Fault line ribbon derived cleanly from ridged noise
      if (ridged > 0.945) tcAlpha = Math.round(((ridged - 0.945) / 0.055) * 230);

      if (epochIndex === 0) {
        // 0 · Hadean: Cooling dark basalt crust cracked with incandescent lava veins
        const crack = Math.pow(ridged, 7.0);
        const crust = mixRgb([18, 12, 11], [54, 32, 24], h * 0.7 + detail * 0.3);
        const magma = mixRgb([210, 46, 6], [255, 196, 68], clamp01((crack - 0.35) * 2.2));
        col = mixRgb(crust, magma, clamp01(crack * 1.45));
        eCol = crack > 0.28 ? mixRgb([160, 24, 0], [255, 175, 48], clamp01((crack - 0.28) * 1.8)) : [0, 0, 0];
        bVal = Math.round(clamp01(h * 0.7 - crack * 0.4 + 0.3) * 255);
        rVal = Math.round(lerp(220, 80, crack));
        thCol = mixRgb([140, 18, 0], [255, 220, 80], crack * 0.65 + h * 0.35);
      } else if (epochIndex === 1) {
        // 1 · Archean: Iron-rich teal oceans & barren volcanic basalt cratons
        if (h < seaLevel) {
          const depth = clamp01(h / seaLevel);
          col = mixRgb([4, 32, 42], [18, 86, 98], Math.pow(depth, 2.2));
          rVal = 58;
          bVal = 24;
        } else {
          const elev = clamp01((h - seaLevel) / (1 - seaLevel));
          col = mixRgb([68, 52, 40], [116, 92, 74], elev * 0.7 + detail * 0.3);
          rVal = 215;
          bVal = Math.round(120 + elev * 135);
          if (elev < 0.14) bioCol = [28, 72, 54];
        }
        if (ridged > 0.93 && h < seaLevel - 0.08) {
          eCol = [0, 130, 165];
        }
        thCol = mixRgb([12, 92, 110], [88, 170, 148], h);
      } else if (epochIndex === 2) {
        // 2 · Proterozoic (Snowball Earth): Glaciated seas & banded iron nunataks
        const iceMask = clamp01((latAbs * 0.65 + 0.55 - h * 0.45) * 2.1);
        const ocean = mixRgb([22, 64, 98], [168, 212, 232], detail * 0.45 + 0.35);
        const ice = mixRgb([198, 220, 236], [244, 248, 252], h * 0.6 + detail * 0.4);
        const iron = mixRgb([108, 42, 34], [148, 78, 62], detail);
        col = mixRgb(ocean, ice, iceMask);
        if (h > 0.72) col = mixRgb(col, iron, clamp01((h - 0.72) * 5.0));
        rVal = Math.round(lerp(65, 135, iceMask));
        bVal = Math.round(90 + h * 155);
        thCol = mixRgb([24, 38, 112], [110, 190, 230], 1 - latAbs);
      } else if (epochIndex === 3) {
        // 3 · Paleozoic: Shallow turquoise Cambrian shelves & fern-green Gondwana
        if (h < seaLevel) {
          const d = clamp01(h / seaLevel);
          col = mixRgb([5, 34, 68], [26, 128, 148], Math.pow(d, 3.0));
          rVal = 52;
          bVal = 20;
        } else {
          const elev = clamp01((h - seaLevel) / (1 - seaLevel));
          const moss = mixRgb([44, 94, 48], [94, 128, 72], detail);
          const upland = mixRgb([118, 102, 74], [170, 162, 148], clamp01((elev - 0.42) * 2.2));
          col = mixRgb(moss, upland, clamp01(elev * 1.4 - 0.25));
          rVal = 212;
          bVal = Math.round(115 + elev * 140);
          bioCol = [34, 124, 68];
        }
        thCol = mixRgb([36, 98, 140], [218, 126, 36], 1 - latAbs * 0.85);
      } else if (epochIndex === 4) {
        // 4 · Mesozoic: Warm greenhouse Pangaea with arid interiors & lush coasts
        if (h < seaLevel) {
          const d = clamp01(h / seaLevel);
          col = mixRgb([4, 30, 68], [24, 112, 152], Math.pow(d, 3.2));
          rVal = 50;
          bVal = 22;
        } else {
          const elev = clamp01((h - seaLevel) / (1 - seaLevel));
          const jungle = mixRgb([34, 82, 42], [72, 114, 58], detail);
          const desert = mixRgb([168, 126, 76], [198, 158, 102], detail);
          const aridity = clamp01(elev * 1.3 + (1 - Math.abs(latAbs - 0.3)) * 0.45 - 0.65);
          col = mixRgb(jungle, desert, aridity);
          if (elev > 0.72) col = mixRgb(col, [186, 178, 164], (elev - 0.72) * 3.5);
          rVal = 218;
          bVal = Math.round(110 + elev * 145);
          bioCol = mixRgb([28, 112, 56], [88, 96, 48], aridity);
        }
        thCol = mixRgb([90, 56, 20], [230, 96, 34], 1 - latAbs * 0.7);
      } else {
        // 5 · Cenozoic / Modern Earth: Smoothly feathered oceans, shelves, biomes, deserts, alpine snow & city lights
        const coast = clamp01((h - (seaLevel - 0.018)) / 0.036);
        const d = clamp01(h / seaLevel);
        const abyss: [number, number, number] = [4, 24, 58];
        const mid: [number, number, number] = [12, 58, 114];
        const shelf: [number, number, number] = [32, 128, 158];
        const oceanCol = d < 0.8 ? mixRgb(abyss, mid, d / 0.8) : mixRgb(mid, shelf, Math.pow((d - 0.8) / 0.2, 1.4));

        const elev = clamp01((h - seaLevel) / (1 - seaLevel));
        const desertMask = clamp01(1 - Math.abs(latAbs - 0.34) * 5.2) * clamp01((detail - 0.22) * 1.8);
        const forest = mixRgb([30, 74, 38], [66, 108, 56], detail);
        const savanna = mixRgb([152, 134, 86], [192, 166, 118], detail);
        let landCol = mixRgb(forest, savanna, desertMask);
        if (elev > 0.52) landCol = mixRgb(landCol, [118, 106, 92], clamp01((elev - 0.52) * 2.8));
        if (elev > 0.74) landCol = mixRgb(landCol, [238, 242, 246], clamp01((elev - 0.74) * 4.5));

        col = mixRgb(oceanCol, landCol, coast);
        rVal = Math.round(lerp(56, 214, coast));
        bVal = Math.round(lerp(24, 112 + elev * 140, coast));
        if (coast > 0.2) {
          bioCol = mixRgb([26, 128, 72], [116, 108, 52], desertMask);
        }
        // Organic coastal golden city lights on Cenozoic night side
        if (coast > 0.55 && elev < 0.22 && latAbs < 0.62 && latAbs > 0.08) {
          const cluster = fbm(sx * 16.0, sy * 16.0, sz * 16.0, 2);
          if (cluster > 0.72) {
            const g = clamp01((cluster - 0.72) * 6.5);
            eCol = [Math.round(255 * g), Math.round(196 * g), Math.round(82 * g)];
          }
        }
        // Smooth natural polar ice caps (curved by noise, never straight fillRect!)
        const polarIce = clamp01((latAbs - 0.76 + (detail - 0.5) * 0.14) * 7.5);
        if (polarIce > 0.01) {
          col = mixRgb(col, [236, 242, 248], polarIce);
          rVal = Math.round(lerp(rVal, 110, polarIce));
        }
        thCol = mixRgb([12, 58, 152], [228, 146, 52], 1 - latAbs);
      }

      diff.img.data[idx] = Math.round(col[0]);
      diff.img.data[idx + 1] = Math.round(col[1]);
      diff.img.data[idx + 2] = Math.round(col[2]);
      diff.img.data[idx + 3] = 255;

      bump.img.data[idx] = bump.img.data[idx + 1] = bump.img.data[idx + 2] = bVal;
      bump.img.data[idx + 3] = 255;

      rough.img.data[idx] = rough.img.data[idx + 1] = rough.img.data[idx + 2] = rVal;
      rough.img.data[idx + 3] = 255;

      emis.img.data[idx] = Math.round(eCol[0]);
      emis.img.data[idx + 1] = Math.round(eCol[1]);
      emis.img.data[idx + 2] = Math.round(eCol[2]);
      emis.img.data[idx + 3] = 255;

      therm.img.data[idx] = Math.round(thCol[0]);
      therm.img.data[idx + 1] = Math.round(thCol[1]);
      therm.img.data[idx + 2] = Math.round(thCol[2]);
      therm.img.data[idx + 3] = 255;

      bio.img.data[idx] = Math.round(bioCol[0]);
      bio.img.data[idx + 1] = Math.round(bioCol[1]);
      bio.img.data[idx + 2] = Math.round(bioCol[2]);
      bio.img.data[idx + 3] = 255;

      tect.img.data[idx] = epochIndex === 0 ? 255 : 255;
      tect.img.data[idx + 1] = epochIndex === 0 ? 96 : 212;
      tect.img.data[idx + 2] = epochIndex === 0 ? 24 : 0;
      tect.img.data[idx + 3] = tcAlpha;
    }
  }

  diff.ctx.putImageData(diff.img, 0, 0);
  bump.ctx.putImageData(bump.img, 0, 0);
  rough.ctx.putImageData(rough.img, 0, 0);
  emis.ctx.putImageData(emis.img, 0, 0);
  therm.ctx.putImageData(therm.img, 0, 0);
  bio.ctx.putImageData(bio.img, 0, 0);
  tect.ctx.putImageData(tect.img, 0, 0);

  const result: EpochTextureSet = {
    map: configureTex(diff.c, true),
    bumpMap: configureTex(bump.c, false),
    roughnessMap: configureTex(rough.c, false),
    emissiveMap: configureTex(emis.c, true),
    thermalMap: configureTex(therm.c, true),
    tectonicMap: configureTex(tect.c, true),
    biosphereMap: configureTex(bio.c, true),
  };

  textureCache.set(key, result);
  return result;
}

/**
 * Seamless spherical fBM atmospheric cloud layer (zero overlapping ellipses or boxes).
 */
export function getCloudTexture(): THREE.CanvasTexture {
  if (cloudTextureCache) return cloudTextureCache;

  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);

  for (let y = 0; y < H; y++) {
    const phi = ((y + 0.5) / H) * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    for (let x = 0; x < W; x++) {
      const theta = ((x + 0.5) / W) * Math.PI * 2;
      const sx = sinPhi * Math.cos(theta);
      const sy = cosPhi;
      const sz = sinPhi * Math.sin(theta);

      // Trade-wind zonal swirl via latitude-dependent longitude warp
      const swirl = fbm(sx * 2.1 + 4.2, sy * 3.8, sz * 2.1, 3) - 0.5;
      const density = fbm(sx * 3.4 + swirl * 1.4, sy * 5.2, sz * 3.4 - swirl * 1.2, 5);
      const alpha = clamp01((density - 0.5) * 2.8);

      const idx = (y * W + x) * 4;
      img.data[idx] = 248;
      img.data[idx + 1] = 250;
      img.data[idx + 2] = 255;
      img.data[idx + 3] = Math.round(alpha * 220);
    }
  }

  ctx.putImageData(img, 0, 0);
  cloudTextureCache = configureTex(canvas, true);
  return cloudTextureCache;
}
