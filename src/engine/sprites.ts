import { ITEMS } from '../data/items';
import type { ClassId, EquipmentState, Gender, MapProp, MonsterSpecies, TileType } from '../types/game';
import { HALF_H, HALF_W, TILE_H, TILE_W } from './iso';
import { getMonsterSpriteConfig, getMonsterSpriteSheet } from './monsterSpriteSheets';
import { getClassSpriteConfig, getEquippedSpriteSheet } from './spriteSheets';

const spriteCache = new Map<string, HTMLCanvasElement>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  palette: Record<string, string>,
  scale: number,
  offsetX = 0,
  offsetY = 0
): void {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(offsetX + x * scale, offsetY + y * scale, scale, scale);
    }
  }
}

function drawIsoDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  fill: string,
  stroke?: string,
  sideColor?: string,
  depth = 8
): void {
  if (sideColor && depth > 0) {
    ctx.fillStyle = sideColor;
    ctx.beginPath();
    ctx.moveTo(cx - HALF_W, cy);
    ctx.lineTo(cx, cy + HALF_H);
    ctx.lineTo(cx, cy + HALF_H + depth);
    ctx.lineTo(cx - HALF_W, cy + depth);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shadeHex(sideColor, -18);
    ctx.beginPath();
    ctx.moveTo(cx + HALF_W, cy);
    ctx.lineTo(cx, cy + HALF_H);
    ctx.lineTo(cx, cy + HALF_H + depth);
    ctx.lineTo(cx + HALF_W, cy + depth);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - HALF_H);
  ctx.lineTo(cx + HALF_W, cy);
  ctx.lineTo(cx, cy + HALF_H);
  ctx.lineTo(cx - HALF_W, cy);
  ctx.closePath();
  ctx.fill();

  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function shadeHex(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

export function getTileSprite(type: TileType, variant = 0): HTMLCanvasElement {
  const key = `tile_${type}_${variant}`;
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(TILE_W, TILE_H + 12);
  const cx = HALF_W;
  const cy = HALF_H;

  const drawPixelSpecks = (colors: string[], seed: number, count: number): void => {
    for (let i = 0; i < count; i++) {
      const n = (seed * 31 + i * 97) % 1000;
      const rx = ((n % 40) - 20);
      const ry = (((n >> 3) % 18) - 9);
      if (Math.abs(rx) / HALF_W + Math.abs(ry) / HALF_H > 0.85) continue;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(Math.floor(cx + rx), Math.floor(cy + ry), 2, 2);
    }
  };

  if (type === 'grass' || type === 'grass_flower') {
    const base = variant % 2 === 0 ? '#3f7d44' : '#39733e';
    drawIsoDiamond(ctx, cx, cy, base, 'rgba(20,45,25,0.22)', '#2b5330', 8);
    drawPixelSpecks(['#4e9452', '#2f6234', '#5ca85d'], variant + 11, 14);
    if (type === 'grass_flower') {
      const petals = ['#fde047', '#f472b6', '#ffffff', '#60a5fa'];
      const petal = petals[variant % petals.length];
      ctx.fillStyle = '#24522a';
      ctx.fillRect(cx - 8, cy - 1, 2, 4);
      ctx.fillRect(cx + 8, cy + 2, 2, 4);
      ctx.fillStyle = petal;
      ctx.fillRect(cx - 9, cy - 3, 4, 3);
      ctx.fillRect(cx + 7, cy, 4, 3);
    }
  } else if (type === 'dirt_path') {
    drawIsoDiamond(ctx, cx, cy, '#9b7653', 'rgba(70,48,30,0.25)', '#6e4e34', 8);
    drawPixelSpecks(['#b08963', '#825f41', '#c29d75'], variant + 31, 12);
  } else if (type === 'stone_camp') {
    drawIsoDiamond(ctx, cx, cy, '#767c84', 'rgba(30,36,44,0.35)', '#4f555e', 8);
    drawPixelSpecks(['#8f969e', '#5d636c', '#a1a8b0'], variant + 47, 10);
    // Subtle cobblestone cross highlight
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(cx - 8, cy - 4, 6, 2);
    ctx.fillRect(cx + 3, cy + 2, 7, 2);
  } else if (type === 'water') {
    drawIsoDiamond(ctx, cx, cy + 3, '#256fa8', 'rgba(15,45,80,0.3)', '#184b73', 5);
    const shimmer = variant % 2 === 0 ? 0 : 4;
    ctx.fillStyle = '#5bb5e8';
    ctx.fillRect(cx - 10 + shimmer, cy + 1, 8, 2);
    ctx.fillRect(cx + 2 - shimmer, cy + 6, 7, 2);
    ctx.fillStyle = '#9be2ff';
    ctx.fillRect(cx - 6 + shimmer, cy + 1, 3, 2);
  } else if (type === 'bridge') {
    drawIsoDiamond(ctx, cx, cy, '#8a5a32', '#4a2d16', '#5c391c', 7);
    ctx.fillStyle = '#633d1e';
    for (let i = -20; i <= 20; i += 8) {
      ctx.fillRect(cx + i, cy - 7 + Math.abs(i) * 0.25, 2, 12);
    }
    ctx.fillStyle = '#a8703f';
    ctx.fillRect(cx - 12, cy - 2, 24, 2);
  } else if (type === 'ruins') {
    drawIsoDiamond(ctx, cx, cy, '#67746d', 'rgba(28,38,34,0.4)', '#44504a', 8);
    drawPixelSpecks(['#3f7d44', '#85948c', '#4c5952'], variant + 61, 14);
  } else if (type === 'portal') {
    drawIsoDiamond(ctx, cx, cy, '#4c2b7a', '#a855f7', '#2f1654', 8);
    drawPixelSpecks(['#c084fc', '#67e8f9', '#f0abfc'], variant + 91, 18);
  } else if (type === 'ash_ground' || type === 'scorched_crack') {
    const base = variant % 2 === 0 ? '#3b3234' : '#342b2d';
    drawIsoDiamond(ctx, cx, cy, base, 'rgba(18,12,14,0.34)', '#241b1d', 8);
    drawPixelSpecks(['#4e4245', '#271f21', '#6e3726'], variant + 19, 13);
    if (type === 'scorched_crack') {
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(cx - 10, cy - 2, 10, 2);
      ctx.fillRect(cx - 2, cy, 8, 2);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(cx - 8, cy - 2, 6, 2);
      ctx.fillRect(cx, cy, 5, 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(cx - 4, cy - 2, 2, 2);
    }
  } else if (type === 'obsidian_path') {
    drawIsoDiamond(ctx, cx, cy, '#50454c', 'rgba(20,14,18,0.42)', '#332b30', 8);
    drawPixelSpecks(['#685a63', '#3b3238', '#806e78'], variant + 37, 11);
  } else if (type === 'obsidian_camp') {
    drawIsoDiamond(ctx, cx, cy, '#4a4654', 'rgba(24,20,30,0.44)', '#302c38', 8);
    drawPixelSpecks(['#625d70', '#383440', '#b45309'], variant + 53, 10);
    ctx.fillStyle = 'rgba(251,191,36,0.14)';
    ctx.fillRect(cx - 7, cy - 3, 5, 2);
    ctx.fillRect(cx + 3, cy + 2, 6, 2);
  } else if (type === 'lava') {
    drawIsoDiamond(ctx, cx, cy + 3, '#c2410c', 'rgba(124,45,18,0.55)', '#7c2d12', 5);
    const shift = variant % 2 === 0 ? 0 : 4;
    ctx.fillStyle = '#f97316';
    ctx.fillRect(cx - 12 + shift, cy + 1, 10, 3);
    ctx.fillRect(cx + 1 - shift, cy + 6, 9, 2);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(cx - 8 + shift, cy + 1, 4, 2);
    ctx.fillRect(cx + 4 - shift, cy + 6, 3, 2);
  } else if (type === 'basalt_bridge') {
    drawIsoDiamond(ctx, cx, cy, '#3f383d', '#1c171a', '#262124', 7);
    ctx.fillStyle = '#241e22';
    for (let i = -20; i <= 20; i += 8) {
      ctx.fillRect(cx + i, cy - 7 + Math.abs(i) * 0.25, 2, 12);
    }
    ctx.fillStyle = '#f97316';
    ctx.fillRect(cx - 12, cy - 2, 4, 2);
    ctx.fillRect(cx + 8, cy - 2, 4, 2);
  } else if (type === 'volcanic_ruins') {
    drawIsoDiamond(ctx, cx, cy, '#544340', 'rgba(28,18,16,0.48)', '#362927', 8);
    drawPixelSpecks(['#ea580c', '#6e5a56', '#3a2c29'], variant + 71, 13);
  } else if (type === 'coral_sand') {
    const base = variant % 2 === 0 ? '#d9c59a' : '#d0ba8c';
    drawIsoDiamond(ctx, cx, cy, base, 'rgba(138,116,74,0.28)', '#a89062', 8);
    drawPixelSpecks(['#efe3c4', '#b89f6f', '#8c7b5c', '#f8fafc'], variant + 13, 12);
  } else if (type === 'shallow_water') {
    drawIsoDiamond(ctx, cx, cy + 1, '#28a9cc', 'rgba(12,74,110,0.32)', '#187c9c', 7);
    const shift = variant % 2 === 0 ? 0 : 3;
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(cx - 11 + shift, cy - 2, 8, 2);
    ctx.fillRect(cx + 3 - shift, cy + 2, 7, 2);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(cx - 4 + shift, cy + 4, 5, 1);
  } else if (type === 'deep_abyss') {
    drawIsoDiamond(ctx, cx, cy + 3, '#0d4f8b', 'rgba(7,37,68,0.52)', '#07325c', 5);
    const shift = variant % 2 === 0 ? 0 : 4;
    ctx.fillStyle = '#2589c4';
    ctx.fillRect(cx - 12 + shift, cy + 1, 10, 2);
    ctx.fillRect(cx + 1 - shift, cy + 5, 8, 2);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(cx - 3 + shift, cy + 1, 4, 1);
  } else if (type === 'coral_bridge') {
    drawIsoDiamond(ctx, cx, cy, '#9c7148', '#5c3f24', '#6e4c2d', 7);
    ctx.fillStyle = '#b88c5e';
    ctx.fillRect(cx - 14, cy - 3, 28, 2);
    ctx.fillRect(cx - 12, cy + 1, 24, 2);
    ctx.fillStyle = '#5c3f24';
    ctx.fillRect(cx - 12, cy - 1, 24, 1);
  } else if (type === 'coral_camp') {
    drawIsoDiamond(ctx, cx, cy, '#7f9dad', 'rgba(30,58,76,0.38)', '#557182', 8);
    drawPixelSpecks(['#cbd5e1', '#5f7e90', '#e0f2fe'], variant + 41, 10);
  } else if (type === 'abyssal_path') {
    drawIsoDiamond(ctx, cx, cy, '#bda578', 'rgba(116,96,60,0.32)', '#8f7950', 8);
    drawPixelSpecks(['#d8c49c', '#948265', '#e2e8f0'], variant + 29, 10);
  } else if (type === 'sunken_ruins') {
    drawIsoDiamond(ctx, cx, cy, '#4a6e82', 'rgba(16,42,58,0.45)', '#2f4b5c', 8);
    drawPixelSpecks(['#38bdf8', '#7aa0b5', '#2dd4bf'], variant + 67, 13);
  } else if (type === 'snow_ground') {
    const base = variant % 2 === 0 ? '#cbd9e8' : '#bfd0e2';
    drawIsoDiamond(ctx, cx, cy, base, 'rgba(71,95,128,0.28)', '#8ca3bd', 8);
    drawPixelSpecks(['#ffffff', '#94a3b8', '#e0f2fe'], variant + 17, 12);
  } else if (type === 'ice_sheet') {
    drawIsoDiamond(ctx, cx, cy, '#7dd3fc', 'rgba(2,132,199,0.42)', '#38bdf8', 8);
    const shift = variant % 2 === 0 ? 0 : 4;
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(cx - 10 + shift, cy - 3, 9, 2);
    ctx.fillRect(cx + 1 - shift, cy + 2, 8, 2);
  } else if (type === 'frozen_chasm') {
    drawIsoDiamond(ctx, cx, cy + 3, '#172554', 'rgba(15,23,42,0.58)', '#0f172a', 5);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cx - 8, cy + 2, 6, 2);
    ctx.fillRect(cx + 3, cy + 6, 5, 2);
  } else if (type === 'ice_bridge') {
    drawIsoDiamond(ctx, cx, cy, '#93c5fd', '#1d4ed8', '#3b82f6', 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 12, cy - 2, 24, 2);
  } else if (type === 'frost_camp') {
    drawIsoDiamond(ctx, cx, cy, '#8ba2bd', 'rgba(30,41,59,0.38)', '#5e738c', 8);
    drawPixelSpecks(['#e0f2fe', '#64748b', '#93c5fd'], variant + 51, 10);
  } else if (type === 'snow_path') {
    drawIsoDiamond(ctx, cx, cy, '#a5b8cf', 'rgba(51,65,85,0.3)', '#788ca6', 8);
    drawPixelSpecks(['#e2e8f0', '#7e93ad', '#ffffff'], variant + 23, 10);
  } else if (type === 'glacial_ruins') {
    drawIsoDiamond(ctx, cx, cy, '#6e87a8', 'rgba(30,41,59,0.45)', '#475c78', 8);
    drawPixelSpecks(['#67e8f9', '#93c5fd', '#334155'], variant + 73, 13);
  } else if (type === 'cloud_stone') {
    const base = variant % 2 === 0 ? '#dbd5e6' : '#cfc7de';
    drawIsoDiamond(ctx, cx, cy, base, 'rgba(91,75,120,0.28)', '#9a8eb3', 8);
    drawPixelSpecks(['#ffffff', '#fde68a', '#b6a8cf'], variant + 15, 12);
  } else if (type === 'wind_stream') {
    drawIsoDiamond(ctx, cx, cy, '#c4b5fd', 'rgba(124,58,237,0.35)', '#8b5cf6', 8);
    const shift = variant % 2 === 0 ? 0 : 4;
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx - 11 + shift, cy - 2, 10, 2);
    ctx.fillRect(cx + 1 - shift, cy + 3, 8, 2);
  } else if (type === 'sky_void') {
    drawIsoDiamond(ctx, cx, cy + 4, '#241b45', 'rgba(76,29,149,0.38)', '#171030', 4);
    ctx.fillStyle = '#a78bfa';
    ctx.fillRect(cx - 6, cy + 2, 4, 2);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx + 5, cy + 5, 2, 2);
  } else if (type === 'sky_bridge') {
    drawIsoDiamond(ctx, cx, cy, '#eab308', '#854d0e', '#a16207', 7);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(cx - 12, cy - 2, 24, 2);
  } else if (type === 'celestial_camp') {
    drawIsoDiamond(ctx, cx, cy, '#c7b89c', 'rgba(120,90,45,0.38)', '#8c7b5e', 8);
    drawPixelSpecks(['#fef08a', '#ffffff', '#a855f7'], variant + 43, 12);
  } else if (type === 'golden_path') {
    drawIsoDiamond(ctx, cx, cy, '#d9c598', 'rgba(133,94,35,0.32)', '#9c8657', 8);
    drawPixelSpecks(['#fef08a', '#b89f69', '#ffffff'], variant + 31, 10);
  } else if (type === 'sky_ruins') {
    drawIsoDiamond(ctx, cx, cy, '#8c7ab8', 'rgba(59,7,100,0.45)', '#5b4b85', 8);
    drawPixelSpecks(['#fde047', '#c4b5fd', '#ffffff'], variant + 79, 14);
  } else if (type === 'rift_floor') {
    const base = variant % 2 === 0 ? '#2e1d4a' : '#261740';
    drawIsoDiamond(ctx, cx, cy, base, 'rgba(168,85,247,0.38)', '#1a0e30', 8);
    drawPixelSpecks(['#c084fc', '#38bdf8', '#fde047'], variant + 83, 14);
  } else if (type === 'rift_void') {
    drawIsoDiamond(ctx, cx, cy + 4, '#0c0617', 'rgba(88,28,135,0.28)', '#07030f', 4);
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(cx - 4, cy + 2, 3, 2);
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function getHeroSprite(
  classId: ClassId,
  gender: Gender,
  stepFrame: number,
  equipment?: EquipmentState
): HTMLCanvasElement {
  const frame = stepFrame % 2;
  const equipKey = equipment
    ? `${equipment.helm ?? ''}|${equipment.armor ?? ''}|${equipment.boots ?? ''}|${equipment.weapon ?? ''}|${equipment.cloak ?? ''}|${equipment.accessory ?? ''}`
    : 'default';
  const key = `hero_${classId}_${gender}_${frame}_${equipKey}`;
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(52, 60);
  const scale = 2;

  const classPalettes: Record<
    ClassId,
    { main: string; shade: string; accent: string; weapon: string; glow: string }
  > = {
    warrior: { main: '#b9382c', shade: '#7a1f18', accent: '#cbd5e1', weapon: '#e2e8f0', glow: '#f59e0b' },
    mage: { main: '#3b5bdb', shade: '#23358c', accent: '#67e8f9', weapon: '#8b5a2b', glow: '#38bdf8' },
    archer: { main: '#2b8a4b', shade: '#19542d', accent: '#d99b38', weapon: '#9c6631', glow: '#a3e635' },
    assassin: { main: '#5b21b6', shade: '#34116b', accent: '#e11d48', weapon: '#e2e8f0', glow: '#c084fc' },
    healer: { main: '#f1f5f9', shade: '#cbd5e1', accent: '#eab308', weapon: '#d97706', glow: '#fde047' },
  };

  const armorVisual = equipment?.armor ? ITEMS[equipment.armor]?.visual : undefined;
  const bootsVisual = equipment?.boots ? ITEMS[equipment.boots]?.visual : undefined;
  const weaponItem = equipment?.weapon ? ITEMS[equipment.weapon] : undefined;
  const weaponVisual = weaponItem?.visual;
  const helmVisual = equipment?.helm ? ITEMS[equipment.helm]?.visual : undefined;
  const cloakVisual = equipment?.cloak ? ITEMS[equipment.cloak]?.visual : undefined;
  const accVisual = equipment?.accessory ? ITEMS[equipment.accessory]?.visual : undefined;

  const base = classPalettes[classId];
  const mainColor = armorVisual?.primary ?? base.main;
  const shadeColor = armorVisual?.secondary ?? base.shade;
  const accentColor = armorVisual?.glow ?? base.accent;
  const bootColor = bootsVisual?.primary ?? '#3b2820';
  const bootTrim = bootsVisual?.glow ?? '#5c4033';
  const weaponColor = weaponVisual?.primary ?? base.weapon;
  const glowColor = weaponVisual?.glow ?? base.glow;

  const hair = gender === 'female' ? '#6b3324' : '#3b2416';
  const hairHi = gender === 'female' ? '#9c4f38' : '#5e3c25';

  // Layer 0: Flowing Cloak behind character if equipped
  if (cloakVisual) {
    const sway = frame === 0 ? 0 : 2;
    const cloakGrid = [
      '.....kkkkkkkkkk.....',
      '....kcccccccccck....',
      '...kCccccccccccCk...',
      '...kCccccccccccCk...',
      '..kCccccccccccccCk..',
      '..kCccccccccccccCk..',
      '..kCccggggggggccCk..',
      '...kCCccccccccCCk...',
      '...kkkkkkkkkkkkkk...',
    ];
    drawGrid(
      ctx,
      cloakGrid,
      {
        k: '#121218',
        c: cloakVisual.primary,
        C: cloakVisual.secondary ?? cloakVisual.primary,
        g: cloakVisual.glow ?? cloakVisual.primary,
      },
      scale,
      4 - sway,
      26
    );
  }

  const palette: Record<string, string> = {
    k: '#16141c',
    s: '#f3c6a5',
    d: '#d49e7a',
    h: hair,
    H: hairHi,
    m: mainColor,
    M: shadeColor,
    a: accentColor,
    w: weaponColor,
    g: glowColor,
    b: bootColor,
    B: bootTrim,
    e: '#18181b',
  };

  const legsA = [
    '.......kBbk..kBbk...',
    '.......kkkk..kkkk...',
  ];
  const legsB = [
    '......kBbk....kBbk..',
    '......kkkk....kkkk..',
  ];
  const legs = frame === 0 ? legsA : legsB;

  const headFemale =
    classId === 'mage'
      ? [
          '.........kkk........',
          '........kmmmk.......',
          '.......kmmmmmk......',
          '......kaaaaaaak.....',
          '.....khhhhhhhhhk....',
          '.....khhssssshhk....',
          '.....khhsesseshk....',
          '.....khhssssshhk....',
          '.....khhkdddkhhk....',
        ]
      : classId === 'warrior'
        ? [
            '....................',
            '.......kaaaak.......',
            '......kaaaaaak......',
            '.....kHaaaaaaHk.....',
            '.....khhssssshhk....',
            '.....khhsesseshk....',
            '.....khhssssshhk....',
            '.....khhkdddkhhk....',
            '.....khhkmmmkhhk....',
          ]
        : [
            '....................',
            '.......kHHHHk.......',
            '......kHhhhhHk......',
            '.....khhhhhhhhk.....',
            '.....khhssssshhk....',
            '.....khhsesseshk....',
            '.....khhssssshhk....',
            '.....khhkdddkhhk....',
            '.....khhkmmmkhhk....',
          ];

  const headMale =
    classId === 'mage'
      ? [
          '.........kkk........',
          '........kmmmk.......',
          '.......kmmmmmk......',
          '......kaaaaaaak.....',
          '......khhhhhhhk.....',
          '......khssssshk.....',
          '......khsessesk.....',
          '......khssssshk.....',
          '.......kkdddkk......',
        ]
      : classId === 'warrior'
        ? [
            '....................',
            '.......kaaaak.......',
            '......kaaaaaak......',
            '......kaaaaaak......',
            '......khssssshk.....',
            '......khsessesk.....',
            '......khssssshk.....',
            '.......kkdddkk......',
            '.......kmmmmmk......',
          ]
        : [
            '....................',
            '.......kHHHHk.......',
            '......kHhhhhHk......',
            '......khhhhhhhk.....',
            '......khssssshk.....',
            '......khsessesk.....',
            '......khssssshk.....',
            '.......kkdddkk......',
            '.......kmmmmmk......',
          ];

  const head = gender === 'female' ? headFemale : headMale;
  const unarmed = equipment !== undefined && equipment.weapon === null;

  const torsoByClass: Record<ClassId, string[]> = {
    warrior: [
      '.....kkmaaaamkk..kk.',
      '....kmmmaaaammmkkwk.',
      '...kMmmmammammmkwwk.',
      '...kMkaammmmaamkwwk.',
      '...kMkaammmmaamkkwk.',
      '....kMkammmmak..kk..',
      '.....kkMmmmmMk......',
      '......kMmmmmMk......',
    ],
    mage: [
      '.....kkmmmmmmkk.kgk.',
      '....kmmmaaaammmkggk.',
      '....kMmmammammmkwk..',
      '....kMmmammammmkwk..',
      '....kMmmmmmmmmmkwk..',
      '....kMmmaaaammmkwk..',
      '....kMmmmmmmmmmkk...',
      '.....kMmmmmmmmMk....',
    ],
    archer: [
      '....kkmmmmmmmmkk.kk.',
      '...kMmmaaaammmmkkwk.',
      '...kMmmammammmmkw.k.',
      '....kMmmmmmmmmmkw.k.',
      '....kMmmaaaammmkw.k.',
      '.....kMmmmmmmmkkwk..',
      '......kMmmmmMk..kk..',
      '......kMmmmmMk......',
    ],
    assassin: [
      '....kkmaaaaaamkk....',
      '...kMmmaaaammmmkk...',
      '..kwwkmmmmmmmmmkwwk.',
      '..kwwkMmmmmmmmMkwwk.',
      '...kk.kMmmaamMk.kk..',
      '......kMmmmmMk......',
      '......kMmmmmMk......',
      '......kMmmmmMk......',
    ],
    healer: [
      '.....kkmaaaamkk.kgk.',
      '....kmmmaaaammmkggk.',
      '....kMmmammammmkwk..',
      '....kMmmaaaammmkwk..',
      '....kMmmmmmmmmmkwk..',
      '....kMmmaaaammmkwk..',
      '....kMmmmmmmmmmkk...',
      '.....kMmmmmmmmMk....',
    ],
  };

  const torso = unarmed
    ? torsoByClass[classId].map((row) => row.replace(/[wg]/g, '.').replace(/k\.\.k/g, '....'))
    : torsoByClass[classId];

  const fullGrid = [...head, ...torso, ...legs];
  drawGrid(ctx, fullGrid, palette, scale, 6, 10);

  // Layer 2: Equipped Helm / Crown / Hood overlay on head
  if (helmVisual) {
    if (helmVisual.style === 'crown') {
      const crownGrid = [
        '....kk........kk....',
        '...kggk..kk..kggk...',
        '...kppkkpggpkpppk...',
        '....kppppppppppk....',
        '.....kppggggppk.....',
        '.....kkkkkkkkkk.....',
      ];
      drawGrid(
        ctx,
        crownGrid,
        {
          k: '#16141c',
          p: helmVisual.primary,
          g: helmVisual.glow ?? '#fef08a',
        },
        scale,
        6,
        6
      );
    } else {
      const hoodGrid = [
        '......kkkkkkkk......',
        '.....kppppppppk.....',
        '....kppggggggppk....',
        '....kPpp....ppPk....',
        '....kPp......pPk....',
      ];
      drawGrid(
        ctx,
        hoodGrid,
        {
          k: '#141714',
          p: helmVisual.primary,
          P: helmVisual.secondary ?? helmVisual.primary,
          g: helmVisual.glow ?? '#bbf7d0',
        },
        scale,
        6,
        10
      );
    }
  }

  // Layer 3: Rare/Uncommon Weapon special aura & tip upgrade per archetype
  if (weaponItem && (weaponItem.rarity === 'uncommon' || weaponItem.rarity === 'rare') && weaponVisual) {
    const tipX = 40;
    const tipY = 20;
    const glow = weaponVisual.glow ?? '#fef08a';
    ctx.fillStyle = glow;

    if (weaponVisual.style === 'relic') {
      // Glowing mage staff crown / trident prongs
      ctx.fillRect(tipX - 2, tipY - 6, 2, 8);
      ctx.fillRect(tipX + 2, tipY - 8, 2, 10);
      ctx.fillRect(tipX + 6, tipY - 6, 2, 8);
      ctx.fillStyle = weaponVisual.primary;
      ctx.fillRect(tipX - 2, tipY + 2, 10, 4);
    } else if (weaponVisual.style === 'bow') {
      // Glowing curved archer bow limbs & nocked arrow tip
      ctx.fillStyle = weaponVisual.primary;
      ctx.fillRect(tipX + 2, tipY + 2, 4, 16);
      ctx.fillStyle = glow;
      ctx.fillRect(tipX, tipY + 4, 2, 12);
      ctx.fillRect(tipX + 6, tipY + 8, 4, 2);
    } else if (weaponVisual.style === 'daggers') {
      // Dual gleaming assassin blades on both hands
      ctx.fillStyle = weaponVisual.primary;
      ctx.fillRect(6, 28, 4, 10);
      ctx.fillRect(42, 28, 4, 10);
      ctx.fillStyle = glow;
      ctx.fillRect(6, 26, 2, 6);
      ctx.fillRect(44, 26, 2, 6);
    } else if (weaponVisual.style === 'scepter') {
      // Radiant solar orb on healer scepter
      ctx.fillStyle = glow;
      ctx.fillRect(tipX, tipY - 6, 8, 8);
      ctx.fillStyle = weaponVisual.primary;
      ctx.fillRect(tipX + 2, tipY - 4, 4, 4);
    } else {
      // Broad gleaming greatsword blade for warrior
      ctx.fillRect(tipX, tipY - 8, 4, 14);
      ctx.fillStyle = weaponVisual.primary;
      ctx.fillRect(tipX + 2, tipY - 6, 4, 12);
    }
  }

  // Layer 4: Equipped Accessory floating shimmer orbs
  if (accVisual) {
    const orbOffset = frame === 0 ? 0 : 2;
    ctx.fillStyle = accVisual.primary;
    ctx.fillRect(6, 22 + orbOffset, 4, 4);
    ctx.fillStyle = accVisual.glow ?? '#ffffff';
    ctx.fillRect(7, 23 + orbOffset, 2, 2);

    ctx.fillStyle = accVisual.primary;
    ctx.fillRect(42, 38 - orbOffset, 4, 4);
    ctx.fillStyle = accVisual.glow ?? '#ffffff';
    ctx.fillRect(43, 39 - orbOffset, 2, 2);
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function renderHeroPreview(
  canvas: HTMLCanvasElement,
  classId: ClassId,
  gender: Gender,
  stepFrame: number,
  zoom = 2,
  equipment?: EquipmentState
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Render modular external spritesheet if configured for this class
  const sheetConfig = getClassSpriteConfig(classId);
  if (sheetConfig) {
    const sheetPack = getEquippedSpriteSheet(classId, 'idle', equipment, gender);
    if (!sheetPack) {
      // Wait cleanly for PNG spritesheet preload instead of flashing legacy procedural sprite
      return;
    }
    const { canvas: sheet, config, anim } = sheetPack;
    const frameIdx = stepFrame % anim.frames;
    const crop = config.previewCrop;
    const sx = frameIdx * config.frameWidth + crop.x;
    const sy = crop.y;
    const scaleFit = Math.min((canvas.width * 0.92) / crop.w, (canvas.height * 0.88) / crop.h);
    const drawW = Math.round(crop.w * scaleFit);
    const drawH = Math.round(crop.h * scaleFit);
    const drawX = Math.round((canvas.width - drawW) / 2);
    const drawY = Math.round((canvas.height - drawH) / 2);

    if (zoom >= 2) {
      const feetLocalRatio = (config.feetY - crop.y) / crop.h;
      const feetY = Math.round(drawY + drawH * feetLocalRatio) + 1;
      const shadowRx = Math.round(drawW * 0.32);
      const shadowRy = Math.max(4, Math.round(drawW * 0.11));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(canvas.width / 2, feetY, shadowRx, shadowRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
      ctx.beginPath();
      ctx.ellipse(canvas.width / 2, feetY - 1, Math.round(shadowRx * 0.68), Math.max(3, Math.round(shadowRy * 0.55)), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.drawImage(sheet, sx, sy, crop.w, crop.h, drawX, drawY, drawW, drawH);

    // Accessory orbiting sparkles on preview
    const accVis = equipment?.accessory ? ITEMS[equipment.accessory]?.visual : undefined;
    if (accVis) {
      const pSz = Math.max(3, Math.round(scaleFit * 1.4));
      const sway = (stepFrame % 2) * pSz;
      ctx.fillStyle = accVis.glow ?? accVis.primary;
      ctx.fillRect(drawX + Math.round(drawW * 0.14), drawY + Math.round(drawH * 0.24) + sway, pSz, pSz);
      ctx.fillStyle = accVis.primary;
      ctx.fillRect(drawX + Math.round(drawW * 0.8), drawY + Math.round(drawH * 0.42) - sway, pSz, pSz);
    }
    return;
  }

  const sprite = getHeroSprite(classId, gender, Math.floor(stepFrame / 3) % 2, equipment);
  const drawW = sprite.width * zoom;
  const drawH = sprite.height * zoom;
  const drawX = Math.round((canvas.width - drawW) / 2);
  const drawY = Math.round((canvas.height - drawH) / 2 + (zoom >= 2 ? 6 : 0));

  if (zoom >= 2) {
    // Align shadow directly with hero boots (y=48 inside the 60px canvas)
    const feetY = drawY + 48 * zoom - 2;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(canvas.width / 2, feetY, 15 * zoom, 5.5 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(canvas.width / 2, feetY - 1, 10 * zoom, 3 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
}

export function getNpcSprite(spriteKey: 'elder' | 'merchant' | 'smith' | 'fire_merchant'): HTMLCanvasElement {
  const key = `npc_${spriteKey}`;
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(44, 54);
  const scale = 2;

  if (spriteKey === 'elder') {
    const grid = [
      '......kkkkkk........',
      '.....kggggggk.......',
      '....kggssssggk......',
      '....kgsessessk......',
      '....kgwwwwwwgk......',
      '.....kwwwwwwk.......',
      '....kkwwwwwwkk..kyk.',
      '...kggkwwwwkggkkyyk.',
      '...kggkggggkggk.kbk.',
      '...kGggggggggGk.kbk.',
      '...kGggaaaaggGk.kbk.',
      '...kGggggggggGk.kbk.',
      '...kGggggggggGk.kbk.',
      '....kGggggggGk..kkk.',
      '....kGggggggGk......',
      '.....kbbk.kbbk......',
      '.....kkkk.kkkk......',
    ];
    drawGrid(
      ctx,
      grid,
      {
        k: '#16141c',
        g: '#2d6a4f',
        G: '#1b4332',
        a: '#d9a441',
        s: '#f1c7a5',
        e: '#18181b',
        w: '#e2e8f0',
        b: '#6b4423',
        y: '#67e8f9',
      },
      scale,
      4,
      10
    );
  } else if (spriteKey === 'smith') {
    const grid = [
      '.....kkkkkkkk.......',
      '....kiiiiiiiiK......',
      '....kissssssik......',
      '....kisesesesk......',
      '....kiffffffik......',
      '.....kffffffk...kkk.',
      '...kkiffffffikk.kfk.',
      '..ksskaaaaaaksskffk.',
      '..ksskaaiiaakss.kbk.',
      '...kkkaaaaaakkk.kbk.',
      '....kAaaaaaAk...kbk.',
      '....kAaaOOaAk...kbk.',
      '....kAaaaaaAk...kkk.',
      '....kAaaaaaAk.......',
      '.....kbbk.kbbk......',
      '.....kkkk.kkkk......',
    ];
    drawGrid(
      ctx,
      grid,
      {
        k: '#141216',
        K: '#141216',
        i: '#475569',
        s: '#e2a984',
        e: '#18181b',
        f: '#f97316',
        a: '#573626',
        A: '#3a2216',
        O: '#fbbf24',
        b: '#3b261d',
      },
      scale,
      4,
      12
    );
  } else if (spriteKey === 'fire_merchant') {
    const grid = [
      '.....kkkkkkkk.......',
      '....krrrrrrrrk......',
      '...kgggrrrrgggk.....',
      '....krrssssrrk......',
      '....krsessesrk......',
      '....krrssssrrk......',
      '.....kkddddkk.......',
      '...kggkrrrrkggk.....',
      '...kggkrggrkggk.....',
      '...kggkrrrrkggk.....',
      '....kkrrggrrkk......',
      '.....kRrrrrRk.......',
      '.....kRrggrRk.......',
      '.....kRrrrrRk.......',
      '.....kbbk.kbbk......',
      '.....kkkk.kkkk......',
    ];
    drawGrid(
      ctx,
      grid,
      {
        k: '#161218',
        r: '#b91c1c',
        R: '#7f1d1d',
        g: '#f59e0b',
        s: '#f3c5a2',
        d: '#d49a74',
        e: '#18181b',
        b: '#451a03',
      },
      scale,
      6,
      12
    );
  } else {
    const grid = [
      '.....kkkkkkkk.......',
      '....kmmmmmmmmk......',
      '...kaaaaaaaaaak.....',
      '....khhsssshhk......',
      '....khsessesek......',
      '....khhsssshhk......',
      '.....kkddddkk.......',
      '...kbbkmmmmkbbk.....',
      '...kbbkmaamkbbk.....',
      '...kbbkmmmmkbbk.....',
      '....kkmmaammkk......',
      '.....kMmmmmMk.......',
      '.....kMmmmmMk.......',
      '.....kMmmmmMk.......',
      '.....kbbk.kbbk......',
      '.....kkkk.kkkk......',
    ];
    drawGrid(
      ctx,
      grid,
      {
        k: '#16141c',
        m: '#9d2b48',
        M: '#6e1b30',
        a: '#f59e0b',
        h: '#5c2d16',
        s: '#f4c8a8',
        d: '#d49d7a',
        e: '#18181b',
        b: '#7c4f28',
      },
      scale,
      6,
      12
    );
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function getMonsterSprite(species: MonsterSpecies, frame: number): HTMLCanvasElement {
  const f = frame % 2;
  const key = `mon_${species}_${f}`;
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(56, 56);
  const scale = 2;

  if (species === 'musgolobo') {
    const legs =
      f === 0
        ? [
            '....kbbk..kbbk...kbbk...',
            '....kkkk..kkkk...kkkk...',
          ]
        : [
            '...kbbk....kbbk.kbbk....',
            '...kkkk....kkkkkkkk.....',
          ];
    const grid = [
      '..............kk..kk....',
      '.............kggkkggk...',
      '............kggggggggk..',
      '....kkk....kggbbbbbggk..',
      '...kgggk..kggbbybbybgk..',
      '..kgggggk.kggbbbbbbbgk..',
      '..kggbbggkggbbbbbbwwwk..',
      '...kbbbbggggbbbbbkkkk...',
      '...kbbbbggggbbbbbbk.....',
      '....kbbggggggggbbk......',
      '....kbbbbbbggbbbbk......',
      '....kbbbbbbbbbbbbk......',
      ...legs,
    ];
    drawGrid(
      ctx,
      grid,
      {
        k: '#141714',
        b: '#523a28',
        g: '#34d399',
        y: '#fde047',
        w: '#f8fafc',
      },
      scale,
      4,
      14
    );
  } else if (species === 'vesparco') {
    const wingsUp =
      f === 0
        ? [
            '..kkkk........kkkk......',
            '.kcccck......kcccck.....',
            '.kccggck....kcggcck.....',
            '..kccggck..kcggcck......',
          ]
        : [
            '........................',
            '..kkkk........kkkk......',
            '.kccggk......kggcck.....',
            '..kcccck....kcccck......',
          ];
    const grid = [
      ...wingsUp,
      '....kkkkk..kkkkk........',
      '......kkggggkk..........',
      '.....kggyggyggk.........',
      '.....kggggggggk.........',
      '......kkddddkk..........',
      '.....kddyyyddk..........',
      '......kddddddk..........',
      '.......kdyydk...........',
      '........kddk............',
      '.........kgk............',
      '.........kpk............',
    ];
    drawGrid(
      ctx,
      grid,
      {
        k: '#14171d',
        c: '#a7f3d0',
        g: '#22c55e',
        d: '#166534',
        y: '#fde047',
        p: '#d946ef',
      },
      scale,
      8,
      8
    );
  } else if (species === 'cascopedra') {
    // Casco-Pedra: massive oak-armored amber-horned colossus with glowing mushrooms
    const grid = [
      '........kkk..kkk........',
      '.......krrrkkrcck.......',
      '.......krrrkkrcck.......',
      '........kwk..kwk........',
      '.....kkkkkkkkkkkk.......',
      '...kkbbbgggggbbbbkk..ka.',
      '..kbbggggggggggbbbbkkaa.',
      '.kbbggbbbbbbbbggbbbbkak.',
      '.kbbgbbbbbbbbbbgbbbbbbk.',
      'kbbbbbggggggggbbbbbyybk.',
      'kbbbbbbbbbbbbbbbbbbbbbk.',
      'kBBBBbbbbbbbbbbbbBBBBBk.',
      '.kBBBBBBBBBBBBBBBBBBBk..',
      '..kBBBk..kBBBk..kBBBk...',
      '..kkkkk..kkkkk..kkkkk...',
    ];
    drawGrid(
      ctx,
      grid,
      {
        k: '#141316',
        b: '#6b4f35',
        B: '#463322',
        g: '#4ade80',
        r: '#f43f5e',
        c: '#38bdf8',
        w: '#f1f5f9',
        a: '#f59e0b',
        y: '#fde047',
      },
      scale,
      4,
      12
    );
  } else if (species === 'cinzalamandra') {
    // Cinzalamandra: basalt salamander with molten dorsal ridge & flame tail
    const legs =
      f === 0
        ? [
            '.....kbbk..kbbk..kbbk...',
            '.....kkkk..kkkk..kkkk...',
          ]
        : [
            '....kbbk....kbbkkbbk....',
            '....kkkk....kkkkkkkk....',
          ];
    const grid = [
      '.............kk..kk.....',
      '..kf........kffkkffk....',
      '.kfyf......kffbbbbffk...',
      '..kffk....kffbbbybbybk..',
      '...kfbk..kffbbbbbbbbbk..',
      '....kbbkkffbbbbbbbbfyk..',
      '....kbbbffbbbbbbbbkkkk..',
      '.....kbbffbbbbbbbk......',
      '.....kbbfffbbbbbbk......',
      '......kbbbbbbbbbk.......',
      '......kBBBBBBBBBk.......',
      ...legs,
    ];
    drawGrid(
      ctx,
      grid,
      {
        k: '#161113',
        b: '#44373c',
        B: '#2a2125',
        f: '#f97316',
        y: '#fde047',
      },
      scale,
      4,
      16
    );
  } else if (species === 'escorpibrasa') {
    // Escorpibrasa: obsidian scorpion with raised glowing magma stinger & pincers
    const tailTip =
      f === 0
        ? [
            '.........kffk...........',
            '........kfyyfk..........',
            '.........kkfk...........',
          ]
        : [
            '........kffk............',
            '.......kfyyfk...........',
            '........kkfk............',
          ];
    const grid = [
      ...tailTip,
      '.......kbbbfk...........',
      '......kbbk..............',
      '......kbbk....kkk..kkk..',
      '.......kbbk..kffk..kffk.',
      '.....kkkbbkkkkfbk..kfbk.',
      '....kbbbbffbbbbkk..kkk..',
      '...kbbffbbbbffbbk.......',
      '...kbbbbbbbbbbbbk.......',
      '....kBBBBBBBBBBk........',
      '....kBBk.kBBk.kBBk......',
      '....kkkk.kkkk.kkkk......',
    ];
    drawGrid(
      ctx,
      grid,
      {
        k: '#121016',
        b: '#3b2d42',
        B: '#241a2b',
        f: '#ea580c',
        y: '#fde047',
      },
      scale,
      4,
      14
    );
  } else {
    // Ignitauro: molten-iron furnace bull colossus with huge flame horns
    const feet =
      f === 0
        ? [
            '..kBBBk..kBBBk..kBBBk...',
            '..kkkkk..kkkkk..kkkkk...',
          ]
        : [
            '...kBBBk.kBBBk...kBBBk..',
            '...kkkkkkkkkkk...kkkkk..',
          ];
    const grid = [
      '...kyk..........kyk.....',
      '..kffyk........kyffk....',
      '..kffk.kkkkkkkk.kffk....',
      '...kfkbbbbbbbbbbkfk.....',
      '....kbbffbbbbffbbk......',
      '...kbbbyybbbbyybbbk.....',
      '..kbbbbbbbbbbbbbbbbk....',
      '.kbbffbbbbffbbbbffbbk...',
      '.kbbbbffbbbbbbffbbbbk...',
      '.kBBBBbbffyyffbbBBBBk...',
      '..kBBBBbbffffbbBBBBk....',
      '..kBBBBBBBBBBBBBBBBk....',
      '...kBBBBBBBBBBBBBBk.....',
      ...feet,
    ];
    drawGrid(
      ctx,
      grid,
      {
        k: '#160f10',
        b: '#4c3533',
        B: '#2e1e1d',
        f: '#f97316',
        y: '#fde047',
      },
      scale,
      4,
      12
    );
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function getChestSprite(tier: 'wood' | 'runic', opened: boolean): HTMLCanvasElement {
  const key = `chest_${tier}_${opened ? 'open' : 'closed'}`;
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(36, 36);
  const scale = 2;

  const closedGrid = [
    '....kkkkkkkkkk....',
    '...kaaaaaaaaaak...',
    '..kmmmmmmmmmmmmk..',
    '..kmaaaaaaaaaamk..',
    '..kmmmmggggmmmmk..',
    '..kmmmmgllgmmmmk..',
    '..kMmmmggggmmmMk..',
    '..kMmmmmmmmmmmMk..',
    '..kMaaaaaaaaaaMk..',
    '...kkkkkkkkkkkk...',
  ];

  const openGrid = [
    '...kkkkkkkkkkkk...',
    '..kMmmmmmmmmmmMk..',
    '..kMaaaaaaaaaaMk..',
    '..kddddddddddddk..',
    '..kdeddddddddddk..',
    '..kddddddddddddk..',
    '..kMmmmssssmmmMk..',
    '..kMmmmmmmmmmmMk..',
    '..kMaaaaaaaaaaMk..',
    '...kkkkkkkkkkkk...',
  ];

  const palette: Record<string, string> = opened
    ? tier === 'runic'
      ? {
          k: '#111521',
          m: '#334155',
          M: '#1e293b',
          a: '#475569',
          s: '#64748b',
          d: '#090d16',
          e: '#161f33',
        }
      : {
          k: '#171412',
          m: '#4a3d33',
          M: '#2f2720',
          a: '#64584c',
          s: '#786b5e',
          d: '#0f0d0c',
          e: '#211c18',
        }
    : tier === 'runic'
      ? {
          k: '#12131c',
          m: '#3b4f78',
          M: '#22304f',
          a: '#38bdf8',
          g: '#fbbf24',
          l: '#fef08a',
          d: '#0f172a',
        }
      : {
          k: '#1a120c',
          m: '#8f592c',
          M: '#5c3718',
          a: '#eab308',
          g: '#facc15',
          l: '#fef9c3',
          d: '#1c1917',
        };

  drawGrid(ctx, opened ? openGrid : closedGrid, palette, scale, 0, 10);
  spriteCache.set(key, canvas);
  return canvas;
}

export function getPropSprite(kind: MapProp['kind']): HTMLCanvasElement {
  const key = `prop_${kind}`;
  const existing = spriteCache.get(key);
  if (existing) return existing;

  if (kind === 'tree_oak') {
    const [canvas, ctx] = makeCanvas(64, 84);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(32, 72, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Trunk
    ctx.fillStyle = '#4a2e19';
    ctx.fillRect(26, 44, 12, 28);
    ctx.fillStyle = '#6b4426';
    ctx.fillRect(28, 46, 5, 24);
    ctx.fillStyle = '#2d1a0d';
    ctx.fillRect(24, 68, 16, 4);
    // Layered pixel foliage clusters
    const blobs: Array<[number, number, number, string]> = [
      [32, 34, 22, '#1f4d28'],
      [20, 36, 15, '#255c2f'],
      [44, 36, 15, '#1e4a26'],
      [32, 24, 18, '#2e7338'],
      [25, 22, 12, '#419448'],
      [39, 25, 11, '#37823f'],
      [29, 17, 7, '#58b35c'],
    ];
    for (const [bx, by, r, color] of blobs) {
      ctx.fillStyle = color;
      for (let py = -r; py <= r; py += 2) {
        for (let px = -r; px <= r; px += 2) {
          if (px * px + py * py <= r * r) {
            ctx.fillRect(Math.floor(bx + px), Math.floor(by + py), 2, 2);
          }
        }
      }
    }
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'tree_pine') {
    const [canvas, ctx] = makeCanvas(56, 86);
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(28, 76, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a2e19';
    ctx.fillRect(24, 56, 8, 20);
    const tiers = [
      { y: 58, half: 22, color: '#1b4332' },
      { y: 46, half: 18, color: '#245842' },
      { y: 34, half: 14, color: '#2d6a4f' },
      { y: 22, half: 10, color: '#40916c' },
      { y: 12, half: 6, color: '#52b788' },
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.color;
      for (let row = 0; row < 16; row += 2) {
        const w = Math.max(2, Math.floor(t.half * (row / 14)));
        ctx.fillRect(28 - w, t.y - 16 + row, w * 2, 2);
      }
    }
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'rock') {
    const [canvas, ctx] = makeCanvas(40, 34);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(20, 26, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(8, 12, 24, 14);
    ctx.fillRect(12, 8, 16, 6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(10, 12, 16, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(12, 10, 10, 4);
    ctx.fillStyle = '#3f8f47';
    ctx.fillRect(10, 14, 6, 4);
    ctx.fillRect(22, 18, 6, 4);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'mushroom') {
    const [canvas, ctx] = makeCanvas(24, 24);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(10, 12, 4, 8);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(6, 8, 12, 6);
    ctx.fillRect(8, 6, 8, 2);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(8, 9, 2, 2);
    ctx.fillRect(14, 10, 2, 2);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'pillar') {
    const [canvas, ctx] = makeCanvas(36, 64);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(18, 56, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.fillRect(10, 16, 16, 40);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(8, 12, 20, 6);
    ctx.fillRect(8, 52, 20, 6);
    ctx.fillRect(12, 18, 4, 34);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(16, 26, 4, 10);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'portal_arch') {
    const [canvas, ctx] = makeCanvas(64, 78);
    ctx.fillStyle = '#475569';
    ctx.fillRect(10, 22, 10, 48);
    ctx.fillRect(44, 22, 10, 48);
    ctx.fillRect(10, 12, 44, 12);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(14, 14, 36, 4);
    // Glowing inner portal swirl
    ctx.fillStyle = 'rgba(139, 92, 246, 0.55)';
    ctx.fillRect(20, 24, 24, 42);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.fillRect(24, 28, 16, 34);
    ctx.fillStyle = '#f0abfc';
    ctx.fillRect(28, 34, 8, 20);
    // Elemental runes on top
    ctx.fillStyle = '#f97316';
    ctx.fillRect(16, 16, 4, 4);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(26, 16, 4, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(36, 16, 4, 4);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(46, 16, 4, 4);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'charred_tree') {
    const [canvas, ctx] = makeCanvas(64, 84);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(32, 72, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Charred twisted trunk
    ctx.fillStyle = '#292022';
    ctx.fillRect(27, 38, 10, 34);
    ctx.fillStyle = '#3f3235';
    ctx.fillRect(29, 40, 4, 28);
    // Branches & glowing ash/ember leaves
    ctx.fillStyle = '#292022';
    ctx.fillRect(18, 32, 12, 4);
    ctx.fillRect(36, 28, 12, 4);
    const blobs: Array<[number, number, number, string]> = [
      [32, 28, 18, '#3b2522'],
      [20, 32, 12, '#4a251f'],
      [44, 30, 12, '#47221c'],
      [30, 22, 12, '#7c2d12'],
      [24, 24, 6, '#ea580c'],
      [40, 26, 5, '#f97316'],
      [31, 18, 4, '#fbbf24'],
    ];
    for (const [bx, by, r, color] of blobs) {
      ctx.fillStyle = color;
      for (let py = -r; py <= r; py += 2) {
        for (let px = -r; px <= r; px += 2) {
          if (px * px + py * py <= r * r) {
            ctx.fillRect(Math.floor(bx + px), Math.floor(by + py), 2, 2);
          }
        }
      }
    }
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'obsidian_spire') {
    const [canvas, ctx] = makeCanvas(56, 86);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(28, 76, 16, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let row = 0; row < 64; row += 2) {
      const half = Math.max(2, Math.floor((row / 64) * 14));
      ctx.fillStyle = row % 6 === 0 ? '#3b2b44' : '#241b2b';
      ctx.fillRect(28 - half, 12 + row, half * 2, 2);
      ctx.fillStyle = '#4c3859';
      ctx.fillRect(28 - half, 12 + row, Math.max(2, Math.floor(half * 0.6)), 2);
    }
    // Glowing magma crystal core seam
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(27, 28, 3, 28);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(28, 34, 2, 12);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'lava_rock') {
    const [canvas, ctx] = makeCanvas(40, 34);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(20, 26, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#292124';
    ctx.fillRect(8, 12, 24, 14);
    ctx.fillRect(12, 8, 16, 6);
    ctx.fillStyle = '#42363a';
    ctx.fillRect(10, 12, 15, 7);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(14, 15, 10, 2);
    ctx.fillRect(20, 17, 4, 5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(17, 15, 4, 2);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'ember_crystal') {
    const [canvas, ctx] = makeCanvas(24, 24);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(12, 19, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(9, 8, 6, 11);
    ctx.fillRect(6, 12, 4, 7);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(10, 6, 4, 10);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(11, 7, 2, 5);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'brazier' || kind === 'water_lantern' || kind === 'frost_brazier' || kind === 'celestial_brazier') {
    const [canvas, ctx] = makeCanvas(38, 42);
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.beginPath();
    ctx.ellipse(19, 33, 15, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const baseCol =
      kind === 'water_lantern'
        ? '#164e63'
        : kind === 'frost_brazier'
          ? '#334155'
          : kind === 'celestial_brazier'
            ? '#a16207'
            : '#27222b';
    const flameOuter =
      kind === 'water_lantern'
        ? '#06b6d4'
        : kind === 'frost_brazier'
          ? '#38bdf8'
          : kind === 'celestial_brazier'
            ? '#c084fc'
            : '#ea580c';
    const flameInner =
      kind === 'water_lantern'
        ? '#a5f3fc'
        : kind === 'frost_brazier'
          ? '#e0f2fe'
          : kind === 'celestial_brazier'
            ? '#fef08a'
            : '#fde047';
    ctx.fillStyle = baseCol;
    ctx.fillRect(12, 24, 14, 9);
    ctx.fillRect(7, 19, 24, 7);
    ctx.fillStyle = flameOuter;
    ctx.fillRect(11, 10, 16, 10);
    ctx.fillRect(13, 7, 12, 10);
    ctx.fillStyle = flameInner;
    ctx.fillRect(16, 9, 6, 8);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'coral_tree') {
    // Coastal palm tree suited for lake and sea shorelines
    const [canvas, ctx] = makeCanvas(64, 84);
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(32, 73, 18, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Gently curved segmented palm trunk
    const trunkSegs: Array<[number, number, number]> = [
      [29, 66, 8],
      [29, 60, 8],
      [30, 54, 7],
      [31, 48, 7],
      [32, 42, 6],
      [33, 36, 6],
      [33, 30, 6],
    ];
    for (let i = 0; i < trunkSegs.length; i++) {
      const [tx, ty, tw] = trunkSegs[i];
      ctx.fillStyle = i % 2 === 0 ? '#8c5e3c' : '#734a2c';
      ctx.fillRect(tx, ty, tw, 6);
      ctx.fillStyle = '#a8764e';
      ctx.fillRect(tx + 1, ty, 2, 4);
    }
    // Arched tropical green palm fronds
    const fronds: Array<[number, number, number, number, string]> = [
      [12, 24, 22, 6, '#15803d'],
      [8, 28, 12, 5, '#166534'],
      [36, 22, 22, 6, '#15803d'],
      [48, 26, 10, 5, '#166534'],
      [16, 15, 18, 6, '#16a34a'],
      [34, 15, 18, 6, '#16a34a'],
      [22, 10, 22, 6, '#22c55e'],
      [26, 12, 14, 4, '#4ade80'],
      [16, 21, 14, 4, '#22c55e'],
      [38, 21, 14, 4, '#22c55e'],
    ];
    for (const [fx, fy, fw, fh, col] of fronds) {
      ctx.fillStyle = col;
      ctx.fillRect(fx, fy, fw, fh);
    }
    // Coconuts tucked under the crown
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(30, 27, 4, 4);
    ctx.fillRect(35, 28, 4, 4);
    ctx.fillRect(33, 25, 4, 4);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'sky_tree') {
    const [canvas, ctx] = makeCanvas(64, 84);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(32, 72, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4c29a';
    ctx.fillRect(27, 42, 10, 30);
    const colors = ['#a855f7', '#c084fc', '#e9d5ff', '#fef08a', '#ffffff'];
    const blobs: Array<[number, number, number, string]> = [
      [32, 32, 20, colors[0]],
      [20, 34, 13, colors[1]],
      [44, 34, 13, colors[1]],
      [32, 22, 16, colors[2]],
      [26, 20, 9, colors[3]],
      [38, 22, 7, colors[4]],
    ];
    for (const [bx, by, r, color] of blobs) {
      ctx.fillStyle = color;
      for (let py = -r; py <= r; py += 2) {
        for (let px = -r; px <= r; px += 2) {
          if (px * px + py * py <= r * r) {
            ctx.fillRect(Math.floor(bx + px), Math.floor(by + py), 2, 2);
          }
        }
      }
    }
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'pine_snow') {
    const [canvas, ctx] = makeCanvas(56, 86);
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(28, 76, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(24, 56, 8, 20);
    const tiers = [
      { y: 58, half: 22, color: '#1e3a5f' },
      { y: 46, half: 18, color: '#2563eb' },
      { y: 34, half: 14, color: '#60a5fa' },
      { y: 22, half: 10, color: '#bae6fd' },
      { y: 12, half: 6, color: '#ffffff' },
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.color;
      for (let row = 0; row < 16; row += 2) {
        const w = Math.max(2, Math.floor(t.half * (row / 14)));
        ctx.fillRect(28 - w, t.y - 16 + row, w * 2, 2);
      }
    }
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'abyss_crystal' || kind === 'ice_crystal' || kind === 'storm_obelisk') {
    const [canvas, ctx] = makeCanvas(44, 72);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(22, 62, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const dark = kind === 'abyss_crystal' ? '#0e7490' : kind === 'ice_crystal' ? '#0284c7' : '#581c87';
    const mid = kind === 'abyss_crystal' ? '#22d3ee' : kind === 'ice_crystal' ? '#7dd3fc' : '#a855f7';
    const hi = kind === 'storm_obelisk' ? '#fef08a' : '#ffffff';
    for (let row = 0; row < 48; row += 2) {
      const half = Math.max(2, Math.floor((row / 48) * 11));
      ctx.fillStyle = row % 6 === 0 ? mid : dark;
      ctx.fillRect(22 - half, 14 + row, half * 2, 2);
    }
    ctx.fillStyle = hi;
    ctx.fillRect(21, 24, 3, 20);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'sea_anemone') {
    // Coastal tide-pool rock with sea reeds and shells
    const [canvas, ctx] = makeCanvas(34, 28);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(17, 22, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(8, 13, 18, 9);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(10, 10, 14, 7);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(12, 10, 8, 3);
    // Sea reeds / coastal algae tufts
    ctx.fillStyle = '#0d9488';
    ctx.fillRect(8, 7, 2, 7);
    ctx.fillRect(11, 6, 2, 6);
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(22, 8, 2, 6);
    // Tiny cream seashell detail
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(18, 16, 4, 3);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'snow_boulder') {
    const [canvas, ctx] = makeCanvas(34, 28);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(17, 22, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(9, 10, 16, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(11, 8, 12, 6);
    spriteCache.set(key, canvas);
    return canvas;
  }

  if (kind === 'fracture_altar') {
    const [canvas, ctx] = makeCanvas(64, 78);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(32, 66, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(12, 44, 40, 20);
    ctx.fillStyle = '#6b21a8';
    ctx.fillRect(16, 38, 32, 10);
    // Floating fractured crystal prism with 5 elemental colors!
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(26, 14, 12, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(30, 18, 4, 14);
    const orbs = ['#4ade80', '#f97316', '#22d3ee', '#bae6fd', '#fde047'];
    orbs.forEach((col, i) => {
      const ox = 14 + i * 9;
      const oy = 32 + (i % 2) * 4;
      ctx.fillStyle = col;
      ctx.fillRect(ox, oy, 4, 4);
    });
    spriteCache.set(key, canvas);
    return canvas;
  }

  // Campfire base with grounded ash & contact shadow
  const [canvas, ctx] = makeCanvas(36, 36);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(18, 27, 15, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.fillRect(6, 20, 24, 8);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(8, 20, 20, 4);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(10, 18, 16, 6);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(12, 10, 12, 10);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(15, 12, 6, 8);
  spriteCache.set(key, canvas);
  return canvas;
}

export function renderMonsterPreview(
  canvas: HTMLCanvasElement,
  species: MonsterSpecies,
  frame: number,
  seen: boolean,
  zoom = 2
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Use modular monster spritesheet if configured for this species
  const mConfig = getMonsterSpriteConfig(species);
  if (mConfig) {
    const mPack = getMonsterSpriteSheet(species, 'idle');
    if (mPack) {
      const { image, config, anim } = mPack;
      const frameIdx = frame % anim.frames;
      const crop = config.previewCrop;
      const sx = frameIdx * config.frameWidth + crop.x;
      const sy = crop.y;
      const scaleFit = Math.min((canvas.width * 0.9) / crop.w, (canvas.height * 0.85) / crop.h);
      const drawW = Math.round(crop.w * scaleFit);
      const drawH = Math.round(crop.h * scaleFit);
      const dx = Math.round((canvas.width - drawW) / 2);
      const dy = Math.round((canvas.height - drawH) / 2);

      if (zoom >= 2) {
        const feetRatio = (config.feetY - crop.y) / crop.h;
        const feetY = Math.round(dy + drawH * feetRatio) + 1;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(
          canvas.width / 2,
          feetY,
          Math.round(drawW * 0.36),
          Math.max(4, Math.round(drawW * 0.12)),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      if (seen) {
        ctx.drawImage(image, sx, sy, crop.w, crop.h, dx, dy, drawW, drawH);
        return;
      }

      const [tmp, tctx] = makeCanvas(crop.w, crop.h);
      tctx.drawImage(image, sx, sy, crop.w, crop.h, 0, 0, crop.w, crop.h);
      tctx.globalCompositeOperation = 'source-in';
      tctx.fillStyle = '#1b2622';
      tctx.fillRect(0, 0, crop.w, crop.h);
      ctx.drawImage(tmp, dx, dy, drawW, drawH);
      return;
    }
  }

  const sprite = getMonsterSprite(species, frame);
  const drawW = sprite.width * zoom;
  const drawH = sprite.height * zoom;
  const dx = Math.round((canvas.width - drawW) / 2);
  const dy = Math.round((canvas.height - drawH) / 2 + (zoom >= 2 ? 6 : 0));

  if (zoom >= 2) {
    const feetY = species === 'vesparco' ? dy + 48 * zoom : dy + 42 * zoom - 1;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(canvas.width / 2, feetY, 16 * zoom, 5.5 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (seen) {
    ctx.drawImage(sprite, dx, dy, drawW, drawH);
    return;
  }

  // Dark mystery silhouette for undiscovered creatures
  const [tmp, tctx] = makeCanvas(sprite.width, sprite.height);
  tctx.drawImage(sprite, 0, 0);
  tctx.globalCompositeOperation = 'source-in';
  tctx.fillStyle = '#1b2622';
  tctx.fillRect(0, 0, tmp.width, tmp.height);
  ctx.drawImage(tmp, dx, dy, drawW, drawH);
}
