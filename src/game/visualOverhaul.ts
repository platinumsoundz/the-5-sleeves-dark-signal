/**
 * Visual Overhaul patterns adapted from The 5 Sleeves (Three.js):
 * - Calibrated PBR material presets (procedural maps/colors only)
 * - 1.70m Operative landmark proportions & multi-part face layout
 * - Architectural building-kit trim plan (corner boards, eaves fascia, window frames/shutters)
 * Sleeve canon preserved: strictly on LEFT forearm.
 */

export interface MaterialPreset {
  roughness: number;
  metalness: number;
  envMapIntensity: number;
  flatShading: boolean;
}

export const MATERIAL_PRESETS: Readonly<Record<string, MaterialPreset>> = Object.freeze({
  skin: Object.freeze({ roughness: 0.62, metalness: 0, envMapIntensity: 0.55, flatShading: false }),
  hair: Object.freeze({ roughness: 0.92, metalness: 0, envMapIntensity: 0.35, flatShading: false }),
  cloth: Object.freeze({ roughness: 0.86, metalness: 0.02, envMapIntensity: 0.5, flatShading: false }),
  'cloth-worn': Object.freeze({ roughness: 0.95, metalness: 0, envMapIntensity: 0.4, flatShading: true }),
  leather: Object.freeze({ roughness: 0.58, metalness: 0.05, envMapIntensity: 0.7, flatShading: false }),
  boot: Object.freeze({ roughness: 0.46, metalness: 0.12, envMapIntensity: 0.8, flatShading: false }),
  metal: Object.freeze({ roughness: 0.38, metalness: 0.82, envMapIntensity: 1.15, flatShading: false }),
  'metal-worn': Object.freeze({ roughness: 0.55, metalness: 0.65, envMapIntensity: 0.9, flatShading: true }),
  wood: Object.freeze({ roughness: 0.82, metalness: 0, envMapIntensity: 0.45, flatShading: false }),
  'wood-dark': Object.freeze({ roughness: 0.88, metalness: 0, envMapIntensity: 0.4, flatShading: false }),
  plaster: Object.freeze({ roughness: 0.94, metalness: 0, envMapIntensity: 0.35, flatShading: false }),
  stone: Object.freeze({ roughness: 0.9, metalness: 0.02, envMapIntensity: 0.4, flatShading: true }),
  roof: Object.freeze({ roughness: 0.78, metalness: 0.08, envMapIntensity: 0.55, flatShading: false }),
  'glass-lit': Object.freeze({ roughness: 0.22, metalness: 0.1, envMapIntensity: 1.2, flatShading: false }),
  foliage: Object.freeze({ roughness: 0.96, metalness: 0, envMapIntensity: 0.3, flatShading: true }),
  ground: Object.freeze({ roughness: 0.97, metalness: 0, envMapIntensity: 0.3, flatShading: false }),
});

export function materialParams(id: keyof typeof MATERIAL_PRESETS | string): MaterialPreset {
  return MATERIAL_PRESETS[id] ?? MATERIAL_PRESETS.cloth;
}

export const FACE_LAYOUT = Object.freeze({
  eye: Object.freeze({ x: 0.046, y: 0.016, z: 0.118, whiteR: 0.021, irisR: 0.011, pupilR: 0.0055 }),
  brow: Object.freeze({ x: 0.048, y: 0.056, z: 0.119, w: 0.052, h: 0.011, tilt: 0.1 }),
  nose: Object.freeze({ y: -0.012, z: 0.129, w: 0.026, h: 0.048 }),
  mouth: Object.freeze({ y: -0.064, z: 0.122, w: 0.048, h: 0.009 }),
  ear: Object.freeze({ x: 0.124, y: -0.004, z: 0, r: 0.032 }),
});

export const SKIN_TONES = [
  { id: 0, name: 'Warm Umber', hex: 0x8d5524 },
  { id: 1, name: 'Chestnut', hex: 0x6f4328 },
  { id: 2, name: 'Olive Sand', hex: 0xc68642 },
  { id: 3, name: 'Pale Ivory', hex: 0xdcb89e },
] as const;

export interface KitPiece {
  role: 'timber' | 'trim' | 'glass' | 'stone';
  lx: number;
  y: number;
  lz: number;
  sx: number;
  sy: number;
  sz: number;
}

/**
 * Generates decorative non-colliding architectural trim (corner timber boards,
 * eaves fascia, doorway frame, and shuttered side/front windows).
 * Never intrudes into the front doorway corridor.
 */
export function buildingKitPlan(
  w: number,
  d: number,
  wallH: number,
  doorW: number,
  doorH: number
): KitPiece[] {
  const pieces: KitPiece[] = [];
  const halfW = w * 0.5;
  const halfD = d * 0.5;

  // 4 Corner timber posts
  const corners: [number, number][] = [
    [-halfW + 0.06, -halfD + 0.06],
    [halfW - 0.06, -halfD + 0.06],
    [-halfW + 0.06, halfD - 0.06],
    [halfW - 0.06, halfD - 0.06],
  ];
  for (const [cx, cz] of corners) {
    pieces.push({
      role: 'timber',
      lx: cx,
      y: wallH * 0.5,
      lz: cz,
      sx: 0.18,
      sy: wallH,
      sz: 0.18,
    });
  }

  // Stone plinth foundation skirting
  pieces.push({ role: 'stone', lx: 0, y: 0.14, lz: -halfD - 0.02, sx: w + 0.08, sy: 0.28, sz: 0.12 });
  pieces.push({ role: 'stone', lx: -halfW - 0.02, y: 0.14, lz: 0, sx: 0.12, sy: 0.28, sz: d + 0.08 });
  pieces.push({ role: 'stone', lx: halfW + 0.02, y: 0.14, lz: 0, sx: 0.12, sy: 0.28, sz: d + 0.08 });

  // Eaves fascia beams
  pieces.push({ role: 'timber', lx: 0, y: wallH - 0.08, lz: halfD + 0.04, sx: w + 0.2, sy: 0.16, sz: 0.12 });
  pieces.push({ role: 'timber', lx: 0, y: wallH - 0.08, lz: -halfD - 0.04, sx: w + 0.2, sy: 0.16, sz: 0.12 });

  // Doorway jambs & header
  pieces.push({
    role: 'timber',
    lx: -doorW * 0.5 - 0.06,
    y: doorH * 0.5,
    lz: halfD + 0.03,
    sx: 0.12,
    sy: doorH,
    sz: 0.12,
  });
  pieces.push({
    role: 'timber',
    lx: doorW * 0.5 + 0.06,
    y: doorH * 0.5,
    lz: halfD + 0.03,
    sx: 0.12,
    sy: doorH,
    sz: 0.12,
  });
  pieces.push({
    role: 'timber',
    lx: 0,
    y: doorH + 0.07,
    lz: halfD + 0.04,
    sx: doorW + 0.28,
    sy: 0.14,
    sz: 0.14,
  });

  // Front shuttered windows flanking doorway if building is wide enough
  if (w >= 6.5) {
    const winX = Math.min(halfW - 1.0, doorW * 0.5 + 1.45);
    for (const side of [-1, 1]) {
      const wx = side * winX;
      pieces.push({ role: 'glass', lx: wx, y: 1.55, lz: halfD + 0.02, sx: 0.72, sy: 0.84, sz: 0.06 });
      pieces.push({ role: 'trim', lx: wx, y: 1.08, lz: halfD + 0.05, sx: 0.88, sy: 0.1, sz: 0.12 });
      pieces.push({ role: 'timber', lx: wx - 0.45, y: 1.55, lz: halfD + 0.04, sx: 0.16, sy: 0.86, sz: 0.06 });
      pieces.push({ role: 'timber', lx: wx + 0.45, y: 1.55, lz: halfD + 0.04, sx: 0.16, sy: 0.86, sz: 0.06 });
    }
  }

  // Side windows
  if (d >= 6.5) {
    for (const side of [-1, 1]) {
      const sx = side * (halfW + 0.02);
      pieces.push({ role: 'glass', lx: sx, y: 1.55, lz: 0, sx: 0.06, sy: 0.84, sz: 0.8 });
      pieces.push({ role: 'trim', lx: side * (halfW + 0.05), y: 1.08, lz: 0, sx: 0.12, sy: 0.1, sz: 0.96 });
    }
  }

  return pieces;
}
