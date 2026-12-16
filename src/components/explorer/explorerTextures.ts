import * as THREE from 'three';

export interface ExplorerTextureSet {
  irisMap: THREE.CanvasTexture;
  skinMap: THREE.CanvasTexture;
  skinRoughMap: THREE.CanvasTexture;
  jacketMap: THREE.CanvasTexture;
  jacketNormalMap: THREE.CanvasTexture;
  jacketRoughMap: THREE.CanvasTexture;
  pantsMap: THREE.CanvasTexture;
  leatherMap: THREE.CanvasTexture;
  leatherDarkMap: THREE.CanvasTexture;
  leatherNormalMap: THREE.CanvasTexture;
  bootLeatherMap: THREE.CanvasTexture;
  hairMap: THREE.CanvasTexture;
  hairNormalMap: THREE.CanvasTexture;
  hatMap: THREE.CanvasTexture;
  crestMap: THREE.CanvasTexture;
  notebookMap: THREE.CanvasTexture;
  jeepOliveMap: THREE.CanvasTexture;
  jeepNormalMap: THREE.CanvasTexture;
  tireTreadMap: THREE.CanvasTexture;
  headlightMap: THREE.CanvasTexture;
  shadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function makeTex(
  canvas: HTMLCanvasElement,
  isColor = true,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Converts a grayscale height canvas into a true tangent-space RGB normal map
 * using Sobel-style gradients (makes fabric twill, pebbled leather & hair catch real light!).
 */
function heightToNormalCanvas(src: HTMLCanvasElement, strength = 2.0): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const [out, octx] = makeCanvas(w, h);
  const sctx = src.getContext('2d');
  if (!octx || !sctx) return out;
  const sData = sctx.getImageData(0, 0, w, h).data;
  const oImg = octx.createImageData(w, h);
  const oData = oImg.data;
  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return sData[(wy * w + wx) * 4]! / 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const idx = (y * w + x) * 4;
      oData[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      oData[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      oData[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      oData[idx + 3] = 255;
    }
  }
  octx.putImageData(oImg, 0, 0);
  return out;
}

/**
 * Generates high-resolution procedural PBR Albedo, Normal & Roughness maps
 * (zero photos, zero external assets) for film-grade 3D character shading.
 */
export function createExplorerTextures(): ExplorerTextureSet {
  const list: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    list.push(t);
    return t;
  };

  // 1. Rich Multi-Layered Warm Hazel Pixar Film Iris (512x512)
  const [irisC, ictx] = makeCanvas(512, 512);
  if (ictx) {
    const cx = 256;
    const cy = 256;
    ictx.fillStyle = '#1E0D05';
    ictx.fillRect(0, 0, 512, 512);

    const ig = ictx.createRadialGradient(cx, cy + 28, 30, cx, cy, 240);
    ig.addColorStop(0.0, '#251006');
    ig.addColorStop(0.24, '#7E4116');
    ig.addColorStop(0.54, '#C8782C');
    ig.addColorStop(0.76, '#9B561B');
    ig.addColorStop(0.92, '#3D1C09');
    ig.addColorStop(1.0, '#1B0B04');
    ictx.fillStyle = ig;
    ictx.beginPath();
    ictx.arc(cx, cy, 246, 0, Math.PI * 2);
    ictx.fill();

    // Warm refractive caustic pool in lower iris (signature Pixar eye sparkle!)
    const lg = ictx.createRadialGradient(cx + 8, cy + 124, 10, cx, cy + 116, 134);
    lg.addColorStop(0, 'rgba(255, 224, 130, 0.94)');
    lg.addColorStop(0.45, 'rgba(232, 148, 48, 0.48)');
    lg.addColorStop(1, 'rgba(232, 148, 48, 0)');
    ictx.fillStyle = lg;
    ictx.beginPath();
    ictx.arc(cx, cy, 228, 0, Math.PI * 2);
    ictx.fill();

    // Delicate radial stroma fibers
    const rand = seededRand(7);
    ictx.save();
    ictx.translate(cx, cy);
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2 + (rand() - 0.5) * 0.035;
      ictx.strokeStyle =
        i % 4 === 0
          ? 'rgba(255, 224, 148, 0.22)'
          : i % 3 === 0
          ? 'rgba(210, 122, 42, 0.16)'
          : 'rgba(38, 14, 5, 0.34)';
      ictx.lineWidth = 1.2 + rand() * 2.8;
      ictx.beginPath();
      ictx.moveTo(Math.cos(a) * 86, Math.sin(a) * 86);
      ictx.lineTo(Math.cos(a) * 218, Math.sin(a) * 218);
      ictx.stroke();
    }
    ictx.restore();

    // Soft feathered outer limbal ring
    ictx.strokeStyle = 'rgba(22, 9, 3, 0.85)';
    ictx.lineWidth = 28;
    ictx.beginPath();
    ictx.arc(cx, cy, 232, 0, Math.PI * 2);
    ictx.stroke();

    // Deep velvet pupil
    ictx.fillStyle = '#090402';
    ictx.beginPath();
    ictx.arc(cx, cy, 102, 0, Math.PI * 2);
    ictx.fill();

    // Soft inner top-eyelid cast shadow gradient
    const sg = ictx.createLinearGradient(0, 0, 0, 215);
    sg.addColorStop(0, 'rgba(18, 7, 2, 0.36)');
    sg.addColorStop(1, 'rgba(18, 7, 2, 0)');
    ictx.fillStyle = sg;
    ictx.fillRect(0, 0, 512, 215);

    // Dual studio softbox catchlights
    ictx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ictx.beginPath();
    ictx.ellipse(cx - 74, cy - 82, 46, 32, -0.4, 0, Math.PI * 2);
    ictx.fill();
    ictx.fillStyle = 'rgba(255, 252, 240, 0.86)';
    ictx.beginPath();
    ictx.arc(cx + 76, cy + 72, 18, 0, Math.PI * 2);
    ictx.fill();
  }
  const irisMap = track(makeTex(irisC, true));

  // 2. Natural Warm Stylized Skin + T-Zone Roughness Variation (512x512)
  const [skinC, sctx] = makeCanvas(512, 512);
  const [skinR, srctx] = makeCanvas(512, 512);
  if (sctx && srctx) {
    const sg = sctx.createLinearGradient(0, 0, 0, 512);
    sg.addColorStop(0, '#E3A47B');
    sg.addColorStop(0.45, '#F0B890');
    sg.addColorStop(0.82, '#E5A57A');
    sg.addColorStop(1, '#CC875E');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 512, 512);

    // Subtle freckles & soft warm skin mottling
    const rand = seededRand(19);
    for (let i = 0; i < 1100; i++) {
      sctx.fillStyle = rand() > 0.5 ? 'rgba(255,232,214,0.045)' : 'rgba(182,94,58,0.038)';
      sctx.beginPath();
      sctx.arc(rand() * 512, rand() * 512, 2.5 + rand() * 11, 0, Math.PI * 2);
      sctx.fill();
    }

    srctx.fillStyle = '#9C9C9C'; // ~0.61 soft matte cheek roughness
    srctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 650; i++) {
      const v = 136 + Math.floor(rand() * 44);
      srctx.fillStyle = `rgb(${v},${v},${v})`;
      srctx.beginPath();
      srctx.arc(rand() * 512, rand() * 512, 6 + rand() * 18, 0, Math.PI * 2);
      srctx.fill();
    }
  }
  const skinMap = track(makeTex(skinC, true));
  const skinRoughMap = track(makeTex(skinR, false));

  // 3. Safari Jacket Woven Khaki Herringbone Twill + True Normal Map + Roughness Map
  const [jacC, jctx] = makeCanvas(512, 512);
  const [jacH, jhctx] = makeCanvas(512, 512);
  const [jacR, jrctx] = makeCanvas(512, 512);
  if (jctx && jhctx && jrctx) {
    const jg = jctx.createLinearGradient(0, 0, 0, 512);
    jg.addColorStop(0, '#E2D1A6');
    jg.addColorStop(0.55, '#D4BE90');
    jg.addColorStop(1, '#BEAA7C');
    jctx.fillStyle = jg;
    jctx.fillRect(0, 0, 512, 512);

    jhctx.fillStyle = '#808080';
    jhctx.fillRect(0, 0, 512, 512);
    jrctx.fillStyle = '#D4D4D4'; // matte cotton twill ~0.83
    jrctx.fillRect(0, 0, 512, 512);

    // Herringbone twill micro-relief
    for (let i = -512; i < 1024; i += 6) {
      jctx.strokeStyle = i % 12 === 0 ? 'rgba(92,70,38,0.06)' : 'rgba(255,248,224,0.048)';
      jctx.lineWidth = 2;
      jctx.beginPath();
      jctx.moveTo(i, 0);
      jctx.lineTo(i - 512, 512);
      jctx.stroke();

      jhctx.strokeStyle = i % 12 === 0 ? '#A6A6A6' : '#585858';
      jhctx.lineWidth = 2;
      jhctx.beginPath();
      jhctx.moveTo(i, 0);
      jhctx.lineTo(i - 512, 512);
      jhctx.stroke();
    }
    // Soft cross-weave warp threads
    for (let y = 0; y < 512; y += 6) {
      jhctx.strokeStyle = y % 12 === 0 ? 'rgba(210,210,210,0.22)' : 'rgba(60,60,60,0.18)';
      jhctx.lineWidth = 1.5;
      jhctx.beginPath();
      jhctx.moveTo(0, y);
      jhctx.lineTo(512, y);
      jhctx.stroke();
    }
    // Subtle organic drape shading variation
    const rand = seededRand(41);
    for (let i = 0; i < 36; i++) {
      const sx = rand() * 512;
      jctx.strokeStyle = rand() > 0.5 ? 'rgba(104,80,44,0.055)' : 'rgba(255,248,228,0.04)';
      jctx.lineWidth = 8 + rand() * 18;
      jctx.beginPath();
      jctx.moveTo(sx, 0);
      jctx.bezierCurveTo(sx + 28, 170, sx - 28, 340, sx + (rand() - 0.5) * 42, 512);
      jctx.stroke();
    }
  }
  const jacketMap = track(makeTex(jacC, true));
  const jacketNormalMap = track(makeTex(heightToNormalCanvas(jacH, 2.2), false));
  const jacketRoughMap = track(makeTex(jacR, false));

  // 4. Safari Fedora Felt (512x512)
  const [hatC, htctx] = makeCanvas(512, 512);
  if (htctx) {
    const hg = htctx.createLinearGradient(0, 0, 0, 512);
    hg.addColorStop(0, '#E6D6AE');
    hg.addColorStop(0.65, '#D4BE90');
    hg.addColorStop(1, '#B39B6C');
    htctx.fillStyle = hg;
    htctx.fillRect(0, 0, 512, 512);
    const rand = seededRand(53);
    for (let i = 0; i < 1200; i++) {
      htctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,225,0.06)' : 'rgba(102,76,42,0.065)';
      htctx.fillRect(rand() * 512, rand() * 512, 3, 2);
    }
  }
  const hatMap = track(makeTex(hatC, true));

  // 5. Breeches / Cargo Pants Deeper Warm Khaki-Olive (512x512)
  const [panC, pctx] = makeCanvas(512, 512);
  if (pctx) {
    const pg = pctx.createLinearGradient(0, 0, 0, 512);
    pg.addColorStop(0, '#BC9E6C');
    pg.addColorStop(0.55, '#AC8E5D');
    pg.addColorStop(1, '#94774A');
    pctx.fillStyle = pg;
    pctx.fillRect(0, 0, 512, 512);
    for (let i = -512; i < 1024; i += 6) {
      pctx.strokeStyle = i % 12 === 0 ? 'rgba(60,44,22,0.07)' : 'rgba(255,244,214,0.04)';
      pctx.lineWidth = 2;
      pctx.beginPath();
      pctx.moveTo(i, 0);
      pctx.lineTo(i - 512, 512);
      pctx.stroke();
    }
  }
  const pantsMap = track(makeTex(panC, true));

  // 6. Full-Grain Burnished Saddle Leather + Normal Map + Stitch Lines (512x512)
  const makeLeatherTex = (base: string, dark: string, light: string, stitch: boolean) => {
    const [lc, ctx] = makeCanvas(512, 512);
    if (ctx) {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 512);
      const rand = seededRand(stitch ? 99 : 131);
      for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = rand() > 0.5 ? light : dark;
        ctx.beginPath();
        ctx.arc(rand() * 512, rand() * 512, 2 + rand() * 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (stitch) {
        ctx.strokeStyle = 'rgba(244, 212, 156, 0.52)';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 11]);
        ctx.beginPath();
        ctx.moveTo(0, 42);
        ctx.lineTo(512, 42);
        ctx.moveTo(0, 470);
        ctx.lineTo(512, 470);
        ctx.stroke();
      }
    }
    return track(makeTex(lc, true));
  };
  const leatherMap = makeLeatherTex('#864921', 'rgba(38,16,5,0.14)', 'rgba(190,124,68,0.11)', true);
  const leatherDarkMap = makeLeatherTex('#4A2611', 'rgba(14,5,1,0.22)', 'rgba(128,74,40,0.09)', false);

  const [bootC, bctx] = makeCanvas(512, 512);
  if (bctx) {
    const bg = bctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#965429');
    bg.addColorStop(0.55, '#7A401B');
    bg.addColorStop(1, '#4E260E');
    bctx.fillStyle = bg;
    bctx.fillRect(0, 0, 512, 512);
    const rand = seededRand(155);
    for (let i = 0; i < 1400; i++) {
      bctx.fillStyle = rand() > 0.5 ? 'rgba(208,136,76,0.09)' : 'rgba(34,12,4,0.13)';
      bctx.beginPath();
      bctx.arc(rand() * 512, rand() * 512, 2 + rand() * 5, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  const bootLeatherMap = track(makeTex(bootC, true));

  const [lH, lhctx] = makeCanvas(256, 256);
  if (lhctx) {
    lhctx.fillStyle = '#808080';
    lhctx.fillRect(0, 0, 256, 256);
    const rand = seededRand(177);
    for (let i = 0; i < 2200; i++) {
      lhctx.fillStyle = rand() > 0.5 ? '#A2A2A2' : '#5E5E5E';
      lhctx.beginPath();
      lhctx.arc(rand() * 256, rand() * 256, 1.4 + rand() * 3.2, 0, Math.PI * 2);
      lhctx.fill();
    }
  }
  const leatherNormalMap = track(makeTex(heightToNormalCanvas(lH, 2.5), false));

  // 7. Silky Flowing Chestnut Hair + Normal Map (512x512)
  const [hairC, hctx] = makeCanvas(512, 512);
  const [hairH, hhctx] = makeCanvas(512, 512);
  if (hctx && hhctx) {
    const hg = hctx.createLinearGradient(0, 0, 0, 512);
    hg.addColorStop(0, '#723D1E');
    hg.addColorStop(0.5, '#592C13');
    hg.addColorStop(1, '#341708');
    hctx.fillStyle = hg;
    hctx.fillRect(0, 0, 512, 512);

    hhctx.fillStyle = '#808080';
    hhctx.fillRect(0, 0, 512, 512);

    const rand = seededRand(211);
    for (let i = 0; i < 180; i++) {
      const x = rand() * 512;
      const cx1 = x + (rand() - 0.5) * 30;
      const cx2 = x + (rand() - 0.5) * 30;
      hctx.strokeStyle = i % 3 === 0 ? 'rgba(196,126,66,0.24)' : 'rgba(26,10,3,0.2)';
      hctx.lineWidth = 2.5 + rand() * 4.5;
      hctx.beginPath();
      hctx.moveTo(x, 0);
      hctx.bezierCurveTo(cx1, 170, cx2, 340, x, 512);
      hctx.stroke();

      hhctx.strokeStyle = i % 2 === 0 ? '#B8B8B8' : '#4C4C4C';
      hhctx.lineWidth = 3 + rand() * 4;
      hhctx.beginPath();
      hhctx.moveTo(x, 0);
      hhctx.bezierCurveTo(cx1, 170, cx2, 340, x, 512);
      hhctx.stroke();
    }
  }
  const hairMap = track(makeTex(hairC, true));
  const hairNormalMap = track(makeTex(heightToNormalCanvas(hairH, 2.8), false));

  // 8. Brushed Brass Shield "M" Crest (256x256)
  const [crC, cctx] = makeCanvas(256, 256);
  if (cctx) {
    const bg = cctx.createLinearGradient(0, 0, 256, 256);
    bg.addColorStop(0, '#FBE28C');
    bg.addColorStop(0.5, '#D4A236');
    bg.addColorStop(1, '#8C6214');
    cctx.fillStyle = bg;
    cctx.fillRect(0, 0, 256, 256);
    cctx.fillStyle = '#5E3D0B';
    cctx.fillRect(24, 24, 208, 208);
    cctx.fillStyle = '#E0B44A';
    cctx.fillRect(36, 36, 184, 184);
    cctx.fillStyle = '#331E06';
    cctx.font = 'bold 148px Georgia, serif';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    cctx.fillText('M', 128, 136);
  }
  const crestMap = track(makeTex(crC, true));

  // 9. Field Journal Page Texture (128x128)
  const [nbC, nctx] = makeCanvas(128, 128);
  if (nctx) {
    nctx.fillStyle = '#EFE6D0';
    nctx.fillRect(0, 0, 128, 128);
    nctx.fillStyle = '#6E4A2A';
    nctx.fillRect(0, 0, 22, 128);
    nctx.strokeStyle = 'rgba(72,62,48,0.38)';
    nctx.lineWidth = 2;
    for (let y = 22; y < 118; y += 16) {
      nctx.beginPath();
      nctx.moveTo(32, y);
      nctx.lineTo(114, y);
      nctx.stroke();
    }
  }
  const notebookMap = track(makeTex(nbC, true));

  // 10. Vintage Olive Drab Jeep Steel + Subtle Hammered Normal Map (512x512)
  const [jpC, jpctx] = makeCanvas(512, 512);
  const [jpH, jphctx] = makeCanvas(512, 512);
  if (jpctx && jphctx) {
    jpctx.fillStyle = '#5E6036';
    jpctx.fillRect(0, 0, 512, 512);
    jphctx.fillStyle = '#808080';
    jphctx.fillRect(0, 0, 512, 512);
    const rand = seededRand(307);
    for (let i = 0; i < 1100; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 2 + rand() * 14;
      jpctx.fillStyle = rand() > 0.5 ? 'rgba(138,140,84,0.1)' : 'rgba(36,36,16,0.13)';
      jpctx.beginPath();
      jpctx.arc(x, y, r, 0, Math.PI * 2);
      jpctx.fill();
      jphctx.fillStyle = rand() > 0.5 ? '#8C8C8C' : '#747474';
      jphctx.beginPath();
      jphctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
      jphctx.fill();
    }
    // Subtle brushed rust/dust edge streaks
    for (let i = 0; i < 28; i++) {
      jpctx.strokeStyle = 'rgba(164,126,82,0.16)';
      jpctx.lineWidth = 2;
      const x = rand() * 512;
      const y = rand() * 512;
      jpctx.beginPath();
      jpctx.moveTo(x, y);
      jpctx.lineTo(x + (rand() - 0.5) * 32, y + (rand() - 0.5) * 14);
      jpctx.stroke();
    }
  }
  const jeepOliveMap = track(makeTex(jpC, true));
  const jeepNormalMap = track(makeTex(heightToNormalCanvas(jphctx ? jpH : jpC, 1.4), false));

  // 11. Deep Off-road Jeep Tire Tread (256x64)
  const [trC, tctx] = makeCanvas(256, 64);
  if (tctx) {
    tctx.fillStyle = '#1E1D19';
    tctx.fillRect(0, 0, 256, 64);
    tctx.fillStyle = '#3B3830';
    for (let x = 0; x < 256; x += 20) {
      tctx.fillRect(x, 3, 12, 23);
      tctx.fillRect(x + 9, 38, 12, 23);
    }
  }
  const tireTreadMap = track(makeTex(trC, true, 3, 1));

  // 12. Fluted Glass Headlight Lens Texture (128x128)
  const [hlC, hlctx] = makeCanvas(128, 128);
  if (hlctx) {
    const g = hlctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.45, '#FFF3BE');
    g.addColorStop(0.85, '#E4BA62');
    g.addColorStop(1, '#7A6232');
    hlctx.fillStyle = g;
    hlctx.fillRect(0, 0, 128, 128);
    hlctx.strokeStyle = 'rgba(255,255,255,0.4)';
    hlctx.lineWidth = 2;
    for (let x = 16; x < 128; x += 12) {
      hlctx.beginPath();
      hlctx.moveTo(x, 0);
      hlctx.lineTo(x, 128);
      hlctx.stroke();
    }
  }
  const headlightMap = track(makeTex(hlC, true));

  // 13. Soft radial ground AO ellipse (128x128)
  const [shC, shctx] = makeCanvas(128, 128);
  if (shctx) {
    const g = shctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    shctx.fillStyle = g;
    shctx.fillRect(0, 0, 128, 128);
  }
  const shadowMap = track(makeTex(shC, true));

  return {
    irisMap,
    skinMap,
    skinRoughMap,
    jacketMap,
    jacketNormalMap,
    jacketRoughMap,
    pantsMap,
    leatherMap,
    leatherDarkMap,
    leatherNormalMap,
    bootLeatherMap,
    hairMap,
    hairNormalMap,
    hatMap,
    crestMap,
    notebookMap,
    jeepOliveMap,
    jeepNormalMap,
    tireTreadMap,
    headlightMap,
    shadowMap,
    dispose: () => {
      for (const t of list) t.dispose();
    },
  };
}
