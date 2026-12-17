import * as THREE from 'three';

/**
 * Generates procedural canvas textures with SRGBColorSpace and anisotropy.
 * Zero external image dependencies.
 */
export interface ProceduralTextureSet {
  groundGrass: THREE.CanvasTexture;
  cobbleRoad: THREE.CanvasTexture;
  plasterWall: THREE.CanvasTexture;
  timberPlank: THREE.CanvasTexture;
  roofSlate: THREE.CanvasTexture;
  windBanner: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Night grass / dark earth ground
  const [gCan, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#121820';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const shade = 18 + Math.floor(Math.random() * 22);
    gCtx.fillStyle = `rgb(${shade - 2}, ${shade + 8}, ${shade + 4})`;
    gCtx.fillRect(x, y, 2, 3);
  }
  const groundGrass = finalizeTexture(gCan, 24, 24, maxAnisotropy);

  // 2. Cobble road / plaza stone
  const [cCan, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#1b202b';
  cCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * 16;
    for (let col = 0; col < 8; col++) {
      const v = 36 + Math.floor(Math.random() * 18);
      cCtx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 10})`;
      cCtx.fillRect((col * 32 + offset) % 256, row * 32 + 2, 28, 28);
    }
  }
  const cobbleRoad = finalizeTexture(cCan, 6, 6, maxAnisotropy);

  // 3. Plaster & timber-framed wall
  const [wCan, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#2b303c';
  wCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 800; i++) {
    const v = 38 + Math.floor(Math.random() * 16);
    wCtx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 6}, 0.4)`;
    wCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
  }
  // Timber beams
  wCtx.fillStyle = '#1d1614';
  wCtx.fillRect(0, 0, 256, 16);
  wCtx.fillRect(0, 240, 256, 16);
  wCtx.fillRect(0, 0, 14, 256);
  wCtx.fillRect(242, 0, 14, 256);
  const plasterWall = finalizeTexture(wCan, 2, 1, maxAnisotropy);

  // 4. Timber planks
  const [tCan, tCtx] = makeCanvas(256, 256);
  tCtx.fillStyle = '#261b16';
  tCtx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 8; p++) {
    const y = p * 32;
    const tone = 30 + Math.floor(Math.random() * 14);
    tCtx.fillStyle = `rgb(${tone + 12}, ${tone + 2}, ${tone - 4})`;
    tCtx.fillRect(0, y + 1, 256, 30);
    tCtx.fillStyle = '#120c09';
    tCtx.fillRect(0, y, 256, 2);
  }
  const timberPlank = finalizeTexture(tCan, 2, 2, maxAnisotropy);

  // 5. Roof slate
  const [rCan, rCtx] = makeCanvas(256, 256);
  rCtx.fillStyle = '#161b26';
  rCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 8; col++) {
      const s = 22 + Math.floor(Math.random() * 12);
      rCtx.fillStyle = `rgb(${s}, ${s + 4}, ${s + 12})`;
      rCtx.fillRect(col * 32 + (row % 2) * 16, row * 21, 30, 19);
    }
  }
  const roofSlate = finalizeTexture(rCan, 3, 2, maxAnisotropy);

  // 6. Wind domain torn banner
  const [bCan, bCtx] = makeCanvas(128, 256);
  bCtx.clearRect(0, 0, 128, 256);
  bCtx.fillStyle = '#174e3b';
  bCtx.fillRect(10, 0, 108, 220);
  bCtx.fillStyle = '#34d399';
  bCtx.fillRect(22, 16, 84, 10);
  // Wind swirl emblem
  bCtx.strokeStyle = '#34d399';
  bCtx.lineWidth = 6;
  bCtx.beginPath();
  bCtx.arc(64, 96, 26, 0, Math.PI * 1.5);
  bCtx.stroke();
  // Tattered hem
  bCtx.fillStyle = '#174e3b';
  bCtx.beginPath();
  bCtx.moveTo(10, 220);
  bCtx.lineTo(35, 252);
  bCtx.lineTo(56, 222);
  bCtx.lineTo(82, 254);
  bCtx.lineTo(118, 220);
  bCtx.closePath();
  bCtx.fill();
  const windBanner = finalizeTexture(bCan, 1, 1, maxAnisotropy);

  return {
    groundGrass,
    cobbleRoad,
    plasterWall,
    timberPlank,
    roofSlate,
    windBanner,
    dispose: () => {
      groundGrass.dispose();
      cobbleRoad.dispose();
      plasterWall.dispose();
      timberPlank.dispose();
      roofSlate.dispose();
      windBanner.dispose();
    },
  };
}
