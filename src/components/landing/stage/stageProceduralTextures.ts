import * as THREE from 'three';

function pseudoRand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Generates an engraved Hellenistic astronomical degree bezel ring texture
 * (fine 1°/5°/30° tick marks, inner concentric lathe rings, and archaic numeral divisions).
 */
export function createAstrolabeBezelTexture(size = 1024): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const c = size / 2;

  // Base dark oxidized bronze ring fill
  ctx.fillStyle = '#241B12';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  // Subtle concentric lathe striations + pitting
  for (let r = size * 0.36; r < size * 0.495; r += 1.6) {
    const tone = 30 + Math.floor(pseudoRand(r) * 18);
    ctx.strokeStyle = `rgba(${tone + 26}, ${tone + 14}, ${tone}, 0.25)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();

    const bv = 105 + Math.floor(pseudoRand(r + 17) * 28);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.arc(c, c, r, 0, Math.PI * 2);
    bCtx.stroke();
  }

  // Oxidized patina speckles on the bezel edge
  for (let i = 0; i < 420; i++) {
    const ang = pseudoRand(i * 3.1) * Math.PI * 2;
    const rad = size * (0.375 + pseudoRand(i * 7.3) * 0.115);
    const x = c + Math.cos(ang) * rad;
    const y = c + Math.sin(ang) * rad;
    const rr = 2 + pseudoRand(i * 11.7) * 11;
    ctx.fillStyle = pseudoRand(i * 5.9) > 0.38 ? 'rgba(54, 96, 78, 0.28)' : 'rgba(166, 114, 52, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric engraved framing rings
  const ringRadii = [0.478, 0.448, 0.402, 0.384];
  ringRadii.forEach((f, idx) => {
    ctx.strokeStyle = idx === 1 || idx === 2 ? 'rgba(218, 174, 96, 0.72)' : 'rgba(162, 126, 72, 0.42)';
    ctx.lineWidth = idx === 0 ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.arc(c, c, size * f, 0, Math.PI * 2);
    ctx.stroke();

    bCtx.strokeStyle = '#222222';
    bCtx.lineWidth = 2;
    bCtx.beginPath();
    bCtx.arc(c, c, size * f, 0, Math.PI * 2);
    bCtx.stroke();
  });

  // 360 degree tick marks (1°, 5°, 30° major zodiac/lunar stations)
  for (let deg = 0; deg < 360; deg++) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const isMid = deg % 5 === 0;
    const rOuter = size * 0.448;
    const rInner = size * (isMajor ? 0.402 : isMid ? 0.424 : 0.436);
    const x0 = c + Math.cos(rad) * rInner;
    const y0 = c + Math.sin(rad) * rInner;
    const x1 = c + Math.cos(rad) * rOuter;
    const y1 = c + Math.sin(rad) * rOuter;

    ctx.strokeStyle = isMajor ? 'rgba(255, 212, 86, 0.92)' : isMid ? 'rgba(212, 170, 96, 0.7)' : 'rgba(176, 138, 78, 0.45)';
    ctx.lineWidth = isMajor ? 2.6 : isMid ? 1.5 : 0.8;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    bCtx.strokeStyle = isMajor ? '#080808' : '#2e2e2e';
    bCtx.lineWidth = isMajor ? 2.8 : 1.4;
    bCtx.beginPath();
    bCtx.moveTo(x0, y0);
    bCtx.lineTo(x1, y1);
    bCtx.stroke();

    if (isMajor) {
      const labelR = size * 0.463;
      const lx = c + Math.cos(rad + 0.05) * labelR;
      const ly = c + Math.sin(rad + 0.05) * labelR;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rad + Math.PI / 2);
      ctx.fillStyle = 'rgba(232, 194, 114, 0.88)';
      ctx.font = `600 ${Math.round(size * 0.016)}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${deg}°`, 0, 0);
      ctx.restore();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates a subtle matte obsidian-basalt surface texture for architectural gallery plinths.
 */
export function createBasaltTexture(size = 256): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#141415';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i++) {
    const x = pseudoRand(i * 1.7) * size;
    const y = pseudoRand(i * 3.9) * size;
    const r = 0.6 + pseudoRand(i * 8.3) * 2.4;
    const v = 14 + Math.floor(pseudoRand(i * 5.1) * 18);
    ctx.fillStyle = `rgba(${v},${v},${v + 2},0.45)`;
    ctx.fillRect(x, y, r, r);

    const bv = 100 + Math.floor(pseudoRand(i * 9.7) * 56);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.4)`;
    bCtx.fillRect(x, y, r, r);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.needsUpdate = true;

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates radial sedimentary lamination texture for Archive of Earth rings.
 */
export function createStrataRingTexture(size = 512): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const c = size / 2;
  ctx.fillStyle = '#181614';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, size, size);

  // Fine concentric sedimentary mineral bands
  for (let r = size * 0.25; r < size * 0.5; r += 2) {
    const n = pseudoRand(r * 0.71);
    const band = Math.sin(r * 0.42) * 0.5 + 0.5;
    const shade = Math.floor(28 + band * 52 + n * 24);
    ctx.strokeStyle = `rgb(${shade + 14}, ${shade + 4}, ${Math.max(12, shade - 10)})`;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();

    const bv = Math.floor(80 + band * 90 + n * 40);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.lineWidth = 2;
    bCtx.beginPath();
    bCtx.arc(c, c, r, 0, Math.PI * 2);
    bCtx.stroke();
  }

  // Hairline radial caliper graduations
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const major = deg % 45 === 0;
    ctx.strokeStyle = major ? 'rgba(255, 212, 0, 0.7)' : 'rgba(237, 233, 224, 0.25)';
    ctx.lineWidth = major ? 1.8 : 0.9;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(rad) * size * 0.34, c + Math.sin(rad) * size * 0.34);
    ctx.lineTo(c + Math.cos(rad) * size * 0.495, c + Math.sin(rad) * size * 0.495);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}
