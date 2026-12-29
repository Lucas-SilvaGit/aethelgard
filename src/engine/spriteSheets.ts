import { ITEMS } from '../data/items';
import type { ClassId, EquipmentState, Gender, ItemVisual } from '../types/game';

export type SpriteAnimName =
  | 'idle'
  | 'walk'
  | 'run'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'block'
  | 'hurt'
  | 'death';

export interface SpriteAnimDef {
  file: string;
  frames: number;
  fps: number;
}

export interface SpriteRecolorZones {
  helmMaxY: number;
  bootsMinY: number;
  bodyMinX: number;
  bodyMaxX: number;
  capeColors: string[];
  shieldColors: string[];
  steelColors: string[];
  hiltColors: string[];
}

export interface ClassSpriteSheetConfig {
  basePath: string;
  frameWidth: number;
  frameHeight: number;
  anchorX: number;
  feetY: number;
  worldScale: number;
  previewCrop: { x: number; y: number; w: number; h: number };
  animations: {
    idle: SpriteAnimDef;
    walk: SpriteAnimDef;
    run: SpriteAnimDef;
    attack1: SpriteAnimDef;
    attack2?: SpriteAnimDef;
    attack3?: SpriteAnimDef;
    block?: SpriteAnimDef;
    hurt?: SpriteAnimDef;
    death?: SpriteAnimDef;
  };
  recolorZones?: SpriteRecolorZones;
}

const STANDARD_KNIGHT_RIG_ANIMS: ClassSpriteSheetConfig['animations'] = {
  idle: { file: 'idle.png', frames: 14, fps: 9 },
  walk: { file: 'walk.png', frames: 8, fps: 10 },
  run: { file: 'run.png', frames: 8, fps: 12 },
  attack1: { file: 'attack1.png', frames: 8, fps: 16 },
  attack2: { file: 'attack2.png', frames: 9, fps: 16 },
  attack3: { file: 'attack3.png', frames: 11, fps: 16 },
  block: { file: 'block.png', frames: 6, fps: 10 },
  hurt: { file: 'hurt.png', frames: 8, fps: 14 },
  death: { file: 'death.png', frames: 15, fps: 11 },
};

const STARTING_WEAPON_BY_CLASS: Record<ClassId, string> = {
  warrior: 'iron_sword',
  mage: 'oak_staff',
  archer: 'hunter_bow',
  assassin: 'shadow_daggers',
  healer: 'sun_scepter',
};

/**
 * Modular per-class spritesheet registry.
 * All 5 classes share the exact 112x96 9-sheet organization so any pack can be swapped
 * independently by dropping PNGs under public/assets/sprites/<class>/<pack>/ and updating its entry.
 */
export const CLASS_SPRITE_SHEETS: Partial<Record<ClassId, ClassSpriteSheetConfig>> = {
  warrior: {
    basePath: '/assets/sprites/warrior/knight',
    frameWidth: 112,
    frameHeight: 96,
    anchorX: 54,
    feetY: 83,
    worldScale: 1.55,
    previewCrop: { x: 32, y: 42, w: 46, h: 46 },
    animations: STANDARD_KNIGHT_RIG_ANIMS,
    recolorZones: {
      helmMaxY: 61,
      bootsMinY: 76,
      bodyMinX: 46,
      bodyMaxX: 65,
      capeColors: ['#c64524', '#8e251d', '#571c27'],
      shieldColors: ['#0098dc', '#0069aa', '#00396d'],
      steelColors: ['#ffffff', '#c7cfdd', '#92a1b9', '#657392', '#424c6e'],
      hiltColors: ['#ffc825', '#ffa214'],
    },
  },
  mage: {
    basePath: '/assets/sprites/mage/arcanist',
    frameWidth: 112,
    frameHeight: 96,
    anchorX: 54,
    feetY: 83,
    worldScale: 1.55,
    previewCrop: { x: 32, y: 38, w: 48, h: 50 },
    animations: STANDARD_KNIGHT_RIG_ANIMS,
    recolorZones: {
      helmMaxY: 60,
      bootsMinY: 76,
      bodyMinX: 46,
      bodyMaxX: 62,
      capeColors: ['#c084fc', '#7e22ce', '#4c1d95'],
      shieldColors: ['#cffafe', '#22d3ee', '#0e7490'],
      steelColors: ['#e0e7ff', '#818cf8', '#4f46e5', '#3730a3', '#1e1b4b'],
      hiltColors: ['#fde047', '#ca8a04'],
    },
  },
  archer: {
    basePath: '/assets/sprites/archer/ranger',
    frameWidth: 112,
    frameHeight: 96,
    anchorX: 54,
    feetY: 83,
    worldScale: 1.55,
    previewCrop: { x: 32, y: 40, w: 48, h: 48 },
    animations: STANDARD_KNIGHT_RIG_ANIMS,
    recolorZones: {
      helmMaxY: 60,
      bootsMinY: 76,
      bodyMinX: 46,
      bodyMaxX: 62,
      capeColors: ['#d97706', '#92400e', '#572409'],
      shieldColors: ['#ecfccb', '#a3e635', '#4d7c0f'],
      steelColors: ['#dcfce7', '#4ade80', '#228b4e', '#166534', '#0c3b20'],
      hiltColors: ['#fde68a', '#b45309'],
    },
  },
  assassin: {
    basePath: '/assets/sprites/assassin/shadow',
    frameWidth: 112,
    frameHeight: 96,
    anchorX: 54,
    feetY: 83,
    worldScale: 1.55,
    previewCrop: { x: 32, y: 42, w: 46, h: 46 },
    animations: STANDARD_KNIGHT_RIG_ANIMS,
    recolorZones: {
      helmMaxY: 60,
      bootsMinY: 76,
      bodyMinX: 46,
      bodyMaxX: 62,
      capeColors: ['#f43f5e', '#be123c', '#6b0a24'],
      shieldColors: ['#f5d0fe', '#c026d3', '#701a75'],
      steelColors: ['#cbd5e1', '#6d5c8c', '#473766', '#2c2045', '#19112b'],
      hiltColors: ['#fda4af', '#e11d48'],
    },
  },
  healer: {
    basePath: '/assets/sprites/healer/cleric',
    frameWidth: 112,
    frameHeight: 96,
    anchorX: 54,
    feetY: 83,
    worldScale: 1.55,
    previewCrop: { x: 32, y: 40, w: 48, h: 48 },
    animations: STANDARD_KNIGHT_RIG_ANIMS,
    recolorZones: {
      helmMaxY: 60,
      bootsMinY: 76,
      bodyMinX: 46,
      bodyMaxX: 62,
      capeColors: ['#facc15', '#d97706', '#854d0e'],
      shieldColors: ['#fef9c3', '#fde047', '#ca8a04'],
      steelColors: ['#ffffff', '#fef9e7', '#e2dcc8', '#b8ae93', '#7a7059'],
      hiltColors: ['#fef08a', '#eab308'],
    },
  },
};

const rawImageCache = new Map<string, HTMLImageElement>();
const loadedImageSet = new Set<string>();
const recoloredSheetCache = new Map<string, HTMLCanvasElement>();
const readyListeners = new Set<() => void>();
const MAX_RECOLOR_CACHE = 72;
const SPRITE_ASSET_VERSION = '5';

export function onSpriteSheetReady(listener: () => void): () => void {
  readyListeners.add(listener);
  return () => readyListeners.delete(listener);
}

function notifySheetLoaded(): void {
  for (const fn of readyListeners) {
    fn();
  }
}

export function preloadClassSpriteSheets(): void {
  for (const cfg of Object.values(CLASS_SPRITE_SHEETS)) {
    if (!cfg) continue;
    for (const anim of Object.values(cfg.animations)) {
      if (!anim) continue;
      loadRawImage(`${cfg.basePath}/${anim.file}?v=${SPRITE_ASSET_VERSION}`);
    }
  }
}

function loadRawImage(url: string): HTMLImageElement | null {
  const existing = rawImageCache.get(url);
  if (existing) {
    return loadedImageSet.has(url) ? existing : null;
  }

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    loadedImageSet.add(url);
    notifySheetLoaded();
  };
  img.src = url;
  rawImageCache.set(url, img);
  return null;
}

export function getClassSpriteConfig(classId: ClassId): ClassSpriteSheetConfig | null {
  return CLASS_SPRITE_SHEETS[classId] ?? null;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

function rgbKey(r: number, g: number, b: number): number {
  return (r << 16) | (g << 8) | b;
}

function hexKey(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return rgbKey(r, g, b);
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    clampByte(a[0] + (b[0] - a[0]) * t),
    clampByte(a[1] + (b[1] - a[1]) * t),
    clampByte(a[2] + (b[2] - a[2]) * t),
  ];
}

function buildRampFromVisual(
  visual: ItemVisual,
  levels: number
): Array<[number, number, number]> {
  const primary = hexToRgb(visual.primary);
  const secondary = hexToRgb(visual.secondary ?? visual.primary);
  const glow = hexToRgb(visual.glow ?? visual.primary);
  const darkBase: [number, number, number] = [
    clampByte(secondary[0] * 0.55),
    clampByte(secondary[1] * 0.55),
    clampByte(secondary[2] * 0.55),
  ];
  const brightHi = mixRgb(glow, [255, 255, 255], 0.35);

  if (levels === 2) {
    return [brightHi, primary];
  }
  if (levels === 3) {
    return [mixRgb(primary, brightHi, 0.35), primary, darkBase];
  }
  // 5-tone metallic armor ramp (specular, light, mid, shadow, deep)
  return [
    brightHi,
    mixRgb(primary, brightHi, 0.38),
    primary,
    mixRgb(primary, secondary, 0.65),
    darkBase,
  ];
}

function getEquipmentKey(equipment?: EquipmentState): string {
  if (!equipment) return 'base';
  return `${equipment.helm ?? ''}|${equipment.armor ?? ''}|${equipment.boots ?? ''}|${equipment.weapon ?? ''}|${equipment.cloak ?? ''}|${equipment.accessory ?? ''}`;
}

function hasAnyVisualOverride(classId: ClassId, equipment?: EquipmentState): boolean {
  if (!equipment) return false;
  if (equipment.helm || equipment.armor || equipment.boots || equipment.cloak) return true;
  const starterWeapon = STARTING_WEAPON_BY_CLASS[classId];
  if (equipment.weapon && equipment.weapon !== starterWeapon) return true;
  return false;
}

const FEMALE_HAIR_PALETTE: Record<
  ClassId,
  { outline: string; dark: string; mid: string; light: string; band: string }
> = {
  warrior: {
    outline: '#3b1d06',
    dark: '#a16207',
    mid: '#eab308',
    light: '#fef08a',
    band: '#ef4444',
  },
  mage: {
    outline: '#431407',
    dark: '#c2410c',
    mid: '#f97316',
    light: '#fed7aa',
    band: '#22d3ee',
  },
  archer: {
    outline: '#422006',
    dark: '#b45309',
    mid: '#f59e0b',
    light: '#fef08a',
    band: '#4ade80',
  },
  assassin: {
    outline: '#1e293b',
    dark: '#64748b',
    mid: '#cbd5e1',
    light: '#f8fafc',
    band: '#f43f5e',
  },
  healer: {
    outline: '#291206',
    dark: '#78350f',
    mid: '#b45309',
    light: '#fde68a',
    band: '#facc15',
  },
};

const SKIN_KEYS = new Set<number>([
  rgbKey(0xf6, 0xca, 0x9f),
  rgbKey(0xe6, 0x9c, 0x69),
  rgbKey(0xbf, 0x6f, 0x4a),
]);

function findFrameHeadAnchor(
  data: Uint8ClampedArray,
  totalW: number,
  frameX0: number,
  fw: number,
  fh: number
): [number, number] | null {
  let sumX = 0;
  let sumY = 0;
  let count = 0;
  for (let y = 0; y < fh; y++) {
    for (let lx = 0; lx < fw; lx++) {
      const idx = (y * totalW + frameX0 + lx) * 4;
      if (data[idx + 3] <= 10) continue;
      if (SKIN_KEYS.has(rgbKey(data[idx], data[idx + 1], data[idx + 2]))) {
        sumX += lx;
        sumY += y;
        count++;
      }
    }
  }
  if (count === 0) return null;
  return [Math.round(sumX / count), Math.round(sumY / count)];
}

function drawFemaleHairOnSheet(
  data: Uint8ClampedArray,
  totalW: number,
  totalH: number,
  fw: number,
  classId: ClassId,
  animName: SpriteAnimName
): void {
  const palHex = FEMALE_HAIR_PALETTE[classId];
  const pal: Record<string, [number, number, number]> = {
    k: hexToRgb(palHex.outline),
    d: hexToRgb(palHex.dark),
    m: hexToRgb(palHex.mid),
    l: hexToRgb(palHex.light),
    b: hexToRgb(palHex.band),
  };

  const nFrames = Math.max(1, Math.floor(totalW / fw));
  let lastHead: [number, number] = [58, 59];

  const put = (frameX0: number, lx: number, y: number, rgb: [number, number, number]): void => {
    if (lx < 0 || lx >= fw || y < 0 || y >= totalH) return;
    const idx = (y * totalW + frameX0 + lx) * 4;
    data[idx] = rgb[0];
    data[idx + 1] = rgb[1];
    data[idx + 2] = rgb[2];
    data[idx + 3] = 255;
  };

  for (let fi = 0; fi < nFrames; fi++) {
    if (animName === 'death' && fi >= 6) continue;

    const frameX0 = fi * fw;
    const found = findFrameHeadAnchor(data, totalW, frameX0, fw, totalH);
    if (found) lastHead = found;
    const [hx, hy] = lastHead;

    const sway = fi % 4 === 1 || fi % 4 === 2 ? 1 : 0;

    // 1. Sleek flowing ponytail tied at back of head/helmet and cascading cleanly behind shoulder
    const ponytail = [
      '.......kkk..',
      '.....kkllmk.',
      '....klmmbbk.',
      '...klmmddk..',
      `${' '.repeat(sway)}..klmmddk...`,
      `${' '.repeat(sway)}.klmddkk....`,
      `${' '.repeat(sway)}.kmmdk......`,
      `${' '.repeat(sway)}..kmdk......`,
      `${' '.repeat(sway)}...kk.......`,
    ];
    const py0 = hy - 4;
    const px0 = hx - 14;
    for (let dy = 0; dy < ponytail.length; dy++) {
      const row = ponytail[dy];
      for (let dx = 0; dx < row.length; dx++) {
        const ch = row[dx];
        const rgb = pal[ch];
        if (!rgb) continue;
        const tx = px0 + dx;
        const ty = py0 + dy;
        // Keep the front edge of the shoulder armor intact so the hair naturally flows behind it
        if (dy >= 4 && tx >= hx - 6) continue;
        put(frameX0, tx, ty, rgb);
      }
    }

    // 2. Delicate forehead bangs above the eyes + slender side-lock framing left cheek/shoulder
    const bangs: Array<[number, number, string]> = [
      [-3, -3, 'k'],
      [-2, -3, 'm'],
      [-1, -3, 'l'],
      [0, -3, 'm'],
      [1, -3, 'd'],
      // Slender cheek-framing side-lock draping cleanly down the temple
      [-4, -2, 'k'],
      [-3, -2, 'l'],
      [-4, -1, 'd'],
      [-3, -1, 'm'],
      [-4, 0, 'd'],
      [-3, 0, 'l'],
      [-4, 1, 'k'],
      [-3, 1, 'm'],
      [-4, 2, 'k'],
      [-3, 2, 'm'],
      [-3, 3, 'd'],
      [-3, 4, 'k'],
    ];
    for (const [dx, dy, key] of bangs) {
      put(frameX0, hx + dx, hy + dy, pal[key]);
    }

    // 3. Subtle rosy cheek pixel (skip on Assassin where crimson mask covers lower face)
    if (classId !== 'assassin') {
      put(frameX0, hx + 2, hy + 1, [244, 138, 138]);
    }
  }
}

/**
 * Returns a ready-to-draw spritesheet canvas (cached per animation + equipment + gender)
 * with pixel-accurate palette recoloring per equipment slot and feminine hair overlay.
 */
export function getEquippedSpriteSheet(
  classId: ClassId,
  animName: SpriteAnimName,
  equipment?: EquipmentState,
  gender: Gender = 'male'
): {
  canvas: HTMLImageElement | HTMLCanvasElement;
  config: ClassSpriteSheetConfig;
  anim: SpriteAnimDef;
} | null {
  const config = CLASS_SPRITE_SHEETS[classId];
  if (!config) return null;

  const anim = config.animations[animName] ?? config.animations.idle;
  const url = `${config.basePath}/${anim.file}?v=${SPRITE_ASSET_VERSION}`;
  const rawImg = loadRawImage(url);
  if (!rawImg) return null;

  const needsRecolor = Boolean(config.recolorZones && hasAnyVisualOverride(classId, equipment));
  const needsFemaleHair = gender === 'female';
  if (!needsRecolor && !needsFemaleHair) {
    return { canvas: rawImg, config, anim };
  }

  const cacheKey = `${classId}:${gender}:${animName}:${getEquipmentKey(equipment)}`;
  const cached = recoloredSheetCache.get(cacheKey);
  if (cached) {
    return { canvas: cached, config, anim };
  }

  const canvas = document.createElement('canvas');
  canvas.width = rawImg.width;
  canvas.height = rawImg.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvas: rawImg, config, anim };

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(rawImg, 0, 0);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  const fw = config.frameWidth;
  const totalW = canvas.width;
  const totalH = canvas.height;

  if (needsRecolor && config.recolorZones) {
    const zones = config.recolorZones;
    const capeLookup = new Map(zones.capeColors.map((c, idx) => [hexKey(c), idx]));
    const shieldLookup = new Map(zones.shieldColors.map((c, idx) => [hexKey(c), idx]));
    const steelLookup = new Map(zones.steelColors.map((c, idx) => [hexKey(c), idx]));
    const hiltLookup = new Map(zones.hiltColors.map((c, idx) => [hexKey(c), idx]));

    const cloakVis = equipment?.cloak ? ITEMS[equipment.cloak]?.visual : undefined;
    const helmVis = equipment?.helm ? ITEMS[equipment.helm]?.visual : undefined;
    const armorVis = equipment?.armor ? ITEMS[equipment.armor]?.visual : undefined;
    const bootsVis = equipment?.boots ? ITEMS[equipment.boots]?.visual : undefined;
    const starterWeapon = STARTING_WEAPON_BY_CLASS[classId];
    const weaponItem = equipment?.weapon ? ITEMS[equipment.weapon] : undefined;
    const weaponVis =
      weaponItem && weaponItem.id !== starterWeapon ? weaponItem.visual : undefined;

    const capeRamp = cloakVis ? buildRampFromVisual(cloakVis, 3) : null;
    const plumeRamp = !cloakVis && helmVis ? buildRampFromVisual(helmVis, 3) : null;
    // For Warrior, shield follows armor; for other classes, accent channel is the weapon crystal/slash energy
    const shieldRamp =
      classId === 'warrior'
        ? armorVis
          ? buildRampFromVisual(armorVis, 3)
          : weaponVis
            ? buildRampFromVisual(weaponVis, 3)
            : null
        : weaponVis
          ? buildRampFromVisual(weaponVis, 3)
          : null;
    const helmRamp = helmVis ? buildRampFromVisual(helmVis, 5) : null;
    const armorRamp = armorVis ? buildRampFromVisual(armorVis, 5) : null;
    const bootsRamp = bootsVis ? buildRampFromVisual(bootsVis, 5) : null;
    const weaponSteelRamp = weaponVis ? buildRampFromVisual(weaponVis, 5) : null;
    const weaponHiltRamp = weaponVis ? buildRampFromVisual(weaponVis, 2) : null;

    const isAttackAnim = animName === 'attack1' || animName === 'attack2' || animName === 'attack3';

    for (let y = 0; y < totalH; y++) {
      for (let x = 0; x < totalW; x++) {
        const idx = (y * totalW + x) * 4;
        if (data[idx + 3] < 12) continue;

        const key = rgbKey(data[idx], data[idx + 1], data[idx + 2]);
        const localX = x % fw;

        // 1. Flowing cape & helmet plume fabric
        const capeIdx = capeLookup.get(key);
        if (capeIdx !== undefined) {
          const ramp = capeRamp ?? (y <= zones.helmMaxY ? plumeRamp : null);
          if (ramp) {
            const [nr, ng, nb] = ramp[capeIdx];
            data[idx] = nr;
            data[idx + 1] = ng;
            data[idx + 2] = nb;
          }
          continue;
        }

        // 2. Knight shield front face
        const shieldIdx = shieldLookup.get(key);
        if (shieldIdx !== undefined) {
          if (shieldRamp) {
            const [nr, ng, nb] = shieldRamp[shieldIdx];
            data[idx] = nr;
            data[idx + 1] = ng;
            data[idx + 2] = nb;
          }
          continue;
        }

        // 3. Sword hilt / pommel
        const hiltIdx = hiltLookup.get(key);
        if (hiltIdx !== undefined) {
          if (weaponHiltRamp) {
            const [nr, ng, nb] = weaponHiltRamp[hiltIdx];
            data[idx] = nr;
            data[idx + 1] = ng;
            data[idx + 2] = nb;
          }
          continue;
        }

        // 4. Steel pixels segmented by equipment zone (weapon arc, helm, boots, chestplate)
        const steelIdx = steelLookup.get(key);
        if (steelIdx === undefined) continue;

        const isOuterWeaponOrSlash =
          localX < zones.bodyMinX ||
          localX > zones.bodyMaxX ||
          (isAttackAnim && y < 48);

        let chosenRamp: Array<[number, number, number]> | null = null;
        if (isOuterWeaponOrSlash && weaponSteelRamp) {
          chosenRamp = weaponSteelRamp;
        } else if (y <= zones.helmMaxY && helmRamp) {
          chosenRamp = helmRamp;
        } else if (y >= zones.bootsMinY && bootsRamp) {
          chosenRamp = bootsRamp;
        } else if (y > zones.helmMaxY && y < zones.bootsMinY && armorRamp) {
          chosenRamp = armorRamp;
        }

        if (chosenRamp) {
          const [nr, ng, nb] = chosenRamp[steelIdx];
          data[idx] = nr;
          data[idx + 1] = ng;
          data[idx + 2] = nb;
        }
      }
    }
  }

  if (needsFemaleHair) {
    drawFemaleHairOnSheet(data, totalW, totalH, fw, classId, animName);
  }

  ctx.putImageData(imgData, 0, 0);

  if (recoloredSheetCache.size >= MAX_RECOLOR_CACHE) {
    const oldestKey = recoloredSheetCache.keys().next().value;
    if (oldestKey) recoloredSheetCache.delete(oldestKey);
  }
  recoloredSheetCache.set(cacheKey, canvas);

  return { canvas, config, anim };
}
