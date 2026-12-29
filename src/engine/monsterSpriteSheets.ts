import type { MonsterSpecies } from '../types/game';

export type MonsterAnimName = 'idle' | 'walk' | 'attack' | 'hurt' | 'death';

export interface MonsterAnimDef {
  file: string;
  frames: number;
  fps: number;
}

export interface MonsterSpriteSheetConfig {
  basePath: string;
  frameWidth: number;
  frameHeight: number;
  anchorX: number;
  feetY: number;
  worldScale: number;
  isFlying?: boolean;
  previewCrop: { x: number; y: number; w: number; h: number };
  animations: Record<MonsterAnimName, MonsterAnimDef>;
}

const STANDARD_MONSTER_ANIMS: Record<MonsterAnimName, MonsterAnimDef> = {
  idle: { file: 'idle.png', frames: 6, fps: 7 },
  walk: { file: 'walk.png', frames: 6, fps: 10 },
  attack: { file: 'attack.png', frames: 6, fps: 14 },
  hurt: { file: 'hurt.png', frames: 4, fps: 14 },
  death: { file: 'death.png', frames: 6, fps: 10 },
};

const makeMed = (species: string, isFlying = false, worldScale = 1.25): MonsterSpriteSheetConfig => ({
  basePath: `/assets/sprites/monsters/${species}`,
  frameWidth: 48,
  frameHeight: 48,
  anchorX: 24,
  feetY: isFlying ? 39 : 40,
  worldScale,
  isFlying,
  previewCrop: { x: 2, y: 6, w: 44, h: 38 },
  animations: STANDARD_MONSTER_ANIMS,
});

const makeHeavy = (species: string, worldScale = 1.3): MonsterSpriteSheetConfig => ({
  basePath: `/assets/sprites/monsters/${species}`,
  frameWidth: 64,
  frameHeight: 64,
  anchorX: 32,
  feetY: 54,
  worldScale,
  previewCrop: { x: 2, y: 10, w: 60, h: 48 },
  animations: STANDARD_MONSTER_ANIMS,
});

const makeBoss = (species: string, isFlying = false, worldScale = 1.48): MonsterSpriteSheetConfig => ({
  basePath: `/assets/sprites/monsters/${species}`,
  frameWidth: 80,
  frameHeight: 80,
  anchorX: 40,
  feetY: isFlying ? 68 : 70,
  worldScale,
  isFlying,
  previewCrop: { x: 4, y: 6, w: 72, h: 68 },
  animations: STANDARD_MONSTER_ANIMS,
});

/**
 * Modular per-species monster & boss spritesheet registry (all 21 species).
 */
export const MONSTER_SPRITE_SHEETS: Partial<Record<MonsterSpecies, MonsterSpriteSheetConfig>> = {
  // Forest Biome
  musgolobo: makeMed('musgolobo', false, 1.25),
  vesparco: makeMed('vesparco', true, 1.2),
  cascopedra: makeHeavy('cascopedra', 1.28),
  boss_cervorion: makeBoss('boss_cervorion', false, 1.48),
  // Fire Biome
  cinzalamandra: makeMed('cinzalamandra', false, 1.28),
  escorpibrasa: makeMed('escorpibrasa', false, 1.28),
  ignitauro: makeHeavy('ignitauro', 1.32),
  boss_pirofenix: makeBoss('boss_pirofenix', true, 1.48),
  // Water Biome
  sapomares: makeMed('sapomares', false, 1.26),
  arraialuz: makeMed('arraialuz', true, 1.24),
  caranguejalga: makeHeavy('caranguejalga', 1.3),
  boss_leviacral: makeBoss('boss_leviacral', false, 1.48),
  // Ice Biome
  rapogelo: makeMed('rapogelo', false, 1.25),
  corujalgida: makeMed('corujalgida', true, 1.22),
  mamutegelo: makeHeavy('mamutegelo', 1.32),
  boss_crioursa: makeBoss('boss_crioursa', false, 1.5),
  // Air Biome + Final Boss
  linxvento: makeMed('linxvento', false, 1.26),
  falcaotrovao: makeMed('falcaotrovao', true, 1.24),
  grifonuvem: makeHeavy('grifonuvem', 1.34),
  boss_zefirion: makeBoss('boss_zefirion', true, 1.5),
  boss_nulivoro: makeBoss('boss_nulivoro', true, 1.6),
};

const rawImageCache = new Map<string, HTMLImageElement>();
const loadedImageSet = new Set<string>();
const readyListeners = new Set<() => void>();
const MONSTER_ASSET_VERSION = '2';

export function onMonsterSpriteSheetReady(listener: () => void): () => void {
  readyListeners.add(listener);
  return () => readyListeners.delete(listener);
}

function notifyMonsterSheetLoaded(): void {
  for (const fn of readyListeners) {
    fn();
  }
}

function loadRawMonsterImage(url: string): HTMLImageElement | null {
  const existing = rawImageCache.get(url);
  if (existing) {
    return loadedImageSet.has(url) ? existing : null;
  }

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    loadedImageSet.add(url);
    notifyMonsterSheetLoaded();
  };
  img.src = url;
  rawImageCache.set(url, img);
  return null;
}

export function preloadMonsterSpriteSheets(): void {
  for (const cfg of Object.values(MONSTER_SPRITE_SHEETS)) {
    if (!cfg) continue;
    for (const anim of Object.values(cfg.animations)) {
      loadRawMonsterImage(`${cfg.basePath}/${anim.file}?v=${MONSTER_ASSET_VERSION}`);
    }
  }
}

export function getMonsterSpriteConfig(species: MonsterSpecies): MonsterSpriteSheetConfig | null {
  return MONSTER_SPRITE_SHEETS[species] ?? null;
}

export function getMonsterSpriteSheet(
  species: MonsterSpecies,
  animName: MonsterAnimName
): {
  image: HTMLImageElement;
  config: MonsterSpriteSheetConfig;
  anim: MonsterAnimDef;
} | null {
  const config = MONSTER_SPRITE_SHEETS[species];
  if (!config) return null;

  const anim = config.animations[animName] ?? config.animations.idle;
  const url = `${config.basePath}/${anim.file}?v=${MONSTER_ASSET_VERSION}`;
  const img = loadRawMonsterImage(url);
  if (!img) return null;

  return { image: img, config, anim };
}
