import type { NpcSpriteKey } from '../types/game';

export interface NpcSpriteSheetConfig {
  file: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  fps: number;
  anchorX: number;
  feetY: number;
  worldScale: number;
}

const ALL_NPC_KEYS: NpcSpriteKey[] = [
  'elder',
  'merchant',
  'smith',
  'fire_merchant',
  'water_guardian',
  'water_merchant',
  'ice_guardian',
  'ice_merchant',
  'air_guardian',
  'air_merchant',
];

const NPC_ASSET_VERSION = '1';
const rawNpcCache = new Map<string, HTMLImageElement>();
const loadedNpcSet = new Set<string>();

export const NPC_SPRITE_SHEETS: Record<NpcSpriteKey, NpcSpriteSheetConfig> = Object.fromEntries(
  ALL_NPC_KEYS.map((key) => [
    key,
    {
      file: `/assets/sprites/npcs/${key}/idle.png`,
      frameWidth: 48,
      frameHeight: 48,
      frames: 4,
      fps: 5,
      anchorX: 24,
      feetY: 42,
      worldScale: 1.2,
    },
  ])
) as Record<NpcSpriteKey, NpcSpriteSheetConfig>;

function loadNpcImg(url: string): HTMLImageElement | null {
  const existing = rawNpcCache.get(url);
  if (existing) {
    return loadedNpcSet.has(url) ? existing : null;
  }
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    loadedNpcSet.add(url);
  };
  img.src = url;
  rawNpcCache.set(url, img);
  return null;
}

export function preloadNpcSpriteSheets(): void {
  for (const cfg of Object.values(NPC_SPRITE_SHEETS)) {
    loadNpcImg(`${cfg.file}?v=${NPC_ASSET_VERSION}`);
  }
}

export function getNpcSpriteSheet(key: NpcSpriteKey): {
  image: HTMLImageElement;
  config: NpcSpriteSheetConfig;
} | null {
  const config = NPC_SPRITE_SHEETS[key];
  if (!config) return null;
  const img = loadNpcImg(`${config.file}?v=${NPC_ASSET_VERSION}`);
  if (!img) return null;
  return { image: img, config };
}
