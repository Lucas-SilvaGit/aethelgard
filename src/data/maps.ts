import type { MapDef, MapProp, TileType } from '../types/game';

export const CAMP_SAFE_RADIUS = 4.5;
export const PORTAL_SAFE_RADIUS = 3.5;

function buildForestTiles(width: number, height: number): TileType[][] {
  const tiles: TileType[][] = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const hash = (x * 73 + y * 137) % 19;
      return hash === 0 || hash === 7 ? 'grass_flower' : 'grass';
    })
  );

  // Safe camp clearing around (5..10, 12..17)
  for (let y = 12; y <= 17; y++) {
    for (let x = 5; x <= 10; x++) {
      tiles[y][x] = 'stone_camp';
    }
  }

  // Stream crossing vertically around x = 14..15
  for (let y = 2; y <= height - 3; y++) {
    const shift = Math.round(Math.sin(y * 0.35));
    const wx = 14 + shift;
    tiles[y][wx] = 'water';
    tiles[y][wx + 1] = 'water';
  }

  // Wooden bridge across the stream at y = 14..15
  for (let x = 13; x <= 17; x++) {
    tiles[14][x] = 'bridge';
    tiles[15][x] = 'bridge';
  }

  // Dirt paths connecting camp -> bridge -> north ruins & east glade
  for (let x = 10; x <= 23; x++) {
    if (tiles[14][x] !== 'bridge') tiles[14][x] = 'dirt_path';
    if (tiles[15][x] !== 'bridge') tiles[15][x] = 'dirt_path';
  }
  for (let y = 5; y <= 14; y++) {
    if (tiles[y][19] !== 'water') tiles[y][19] = 'dirt_path';
  }
  for (let y = 15; y <= 23; y++) {
    if (tiles[y][21] !== 'water') tiles[y][21] = 'dirt_path';
  }

  // Northern stone ruins around (17..22, 3..6)
  for (let y = 3; y <= 6; y++) {
    for (let x = 17; x <= 22; x++) {
      tiles[y][x] = 'ruins';
    }
  }

  // Elemental portal plaza at far east (24..25, 13..16) for future biomes
  for (let y = 13; y <= 16; y++) {
    tiles[y][24] = 'ruins';
    tiles[y][25] = 'ruins';
  }
  tiles[14][25] = 'portal';
  tiles[15][25] = 'portal';

  return tiles;
}

function buildForestProps(width: number, height: number, tiles: TileType[][]): MapProp[] {
  const props: MapProp[] = [];

  // Dense perimeter forest border
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isBorder = x <= 1 || y <= 1 || x >= width - 2 || y >= height - 2;
      if (!isBorder) continue;
      if ((x + y) % 2 === 0) {
        props.push({
          kind: (x * 3 + y) % 3 === 0 ? 'tree_pine' : 'tree_oak',
          x: x + 0.5,
          y: y + 0.5,
          blocksMovement: true,
        });
      }
    }
  }

  // Campfire & decorative props
  props.push({ kind: 'campfire', x: 7.5, y: 14.5, blocksMovement: true });
  props.push({ kind: 'portal_arch', x: 25.2, y: 14.5, blocksMovement: true });

  // Ruin pillars
  props.push({ kind: 'pillar', x: 17.5, y: 3.5, blocksMovement: true });
  props.push({ kind: 'pillar', x: 22.2, y: 3.5, blocksMovement: true });
  props.push({ kind: 'pillar', x: 17.5, y: 6.5, blocksMovement: true });

  // Interior forest trees, rocks & glowing mushrooms
  const scattered: Array<[MapProp['kind'], number, number, boolean]> = [
    ['tree_oak', 4.5, 8.5, true],
    ['tree_pine', 6.5, 6.5, true],
    ['tree_oak', 9.5, 7.5, true],
    ['tree_pine', 11.5, 4.5, true],
    ['tree_oak', 4.5, 21.5, true],
    ['tree_pine', 7.5, 22.5, true],
    ['tree_oak', 10.5, 20.5, true],
    ['tree_oak', 18.5, 10.5, true],
    ['tree_pine', 22.5, 9.5, true],
    ['tree_oak', 24.5, 7.5, true],
    ['tree_pine', 17.5, 20.5, true],
    ['tree_oak', 24.5, 21.5, true],
    ['rock', 11.5, 10.5, true],
    ['rock', 16.5, 18.5, true],
    ['rock', 23.5, 19.5, true],
    ['mushroom', 8.2, 11.2, false],
    ['mushroom', 18.8, 12.6, false],
    ['mushroom', 20.4, 22.2, false],
    ['mushroom', 12.4, 17.4, false],
  ];

  for (const [kind, x, y, blocksMovement] of scattered) {
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    if (tiles[ty]?.[tx] === 'water' || tiles[ty]?.[tx] === 'bridge') continue;
    props.push({ kind, x, y, blocksMovement });
  }

  return props;
}

const FOREST_WIDTH = 28;
const FOREST_HEIGHT = 28;
const forestTiles = buildForestTiles(FOREST_WIDTH, FOREST_HEIGHT);

export const FOREST_MAP: MapDef = {
  id: 'forest_viridiana',
  name: 'Bosque de Viridiana',
  subtitle: 'Bioma: Floresta Elemental',
  biome: 'forest',
  width: FOREST_WIDTH,
  height: FOREST_HEIGHT,
  spawnX: 7.5,
  spawnY: 16.2,
  campCenterX: 7.5,
  campCenterY: 14.5,
  tiles: forestTiles,
  props: buildForestProps(FOREST_WIDTH, FOREST_HEIGHT, forestTiles),
  npcs: [
    {
      id: 'npc_eldrin',
      name: 'Ancião Eldrin',
      title: 'Guardião do Bosque',
      role: 'quest',
      x: 6.4,
      y: 13.4,
      spriteKey: 'elder',
      greeting:
        'As raízes do bosque estão inquietas. Criaturas elementais despertaram além da ponte! Ajude-me a restaurar o equilíbrio.',
    },
    {
      id: 'npc_lyra',
      name: 'Lyra',
      title: 'Mercadora Errante',
      role: 'merchant',
      x: 9.4,
      y: 13.5,
      spriteKey: 'merchant',
      greeting:
        'Trago poções frescas e equipamentos da Floresta (Nv. 1–10) para todas as classes!',
      shopLevelRange: [1, 10],
    },
  ],
  chests: [
    {
      id: 'chest_ruins',
      name: 'Baú de Carvalho Musgoso',
      x: 19.8,
      y: 4.5,
      gold: 65,
      itemIds: ['emerald_blade', 'potion_hp_small'],
      tier: 'wood',
    },
    {
      id: 'chest_glade',
      name: 'Baú Rúnico da Clareira',
      x: 22.8,
      y: 23.2,
      gold: 110,
      itemIds: ['ancient_plate', 'potion_hp_large', 'potion_mp_small'],
      tier: 'runic',
    },
  ],
  initialDrops: [
    {
      uid: 'drop_init_potion',
      x: 11.4,
      y: 14.8,
      itemId: 'potion_hp_small',
      label: 'Poção de Vida Menor',
      color: '#ef4444',
      isInitial: true,
    },
    {
      uid: 'drop_init_gold',
      x: 16.8,
      y: 14.2,
      gold: 35,
      label: '35 Moedas Antigas',
      color: '#fbbf24',
      isInitial: true,
    },
    {
      uid: 'drop_init_amulet',
      x: 18.2,
      y: 8.6,
      itemId: 'leaf_amulet',
      label: 'Amuleto de Folha Brilhante',
      color: '#22c55e',
      isInitial: true,
    },
  ],
  monsterSpawns: [
    { uid: 'm_wolf_1', defId: 'musgolobo', x: 18.5, y: 15.5 },
    { uid: 'm_wolf_2', defId: 'musgolobo', x: 12.2, y: 8.5 },
    { uid: 'm_wolf_3', defId: 'musgolobo', x: 18.8, y: 22.2 },
    { uid: 'm_wasp_1', defId: 'vesparco', x: 21.5, y: 12.2 },
    { uid: 'm_wasp_2', defId: 'vesparco', x: 20.5, y: 6.5 },
    { uid: 'm_wasp_3', defId: 'vesparco', x: 10.5, y: 23.0 },
    { uid: 'm_colossus_1', defId: 'cascopedra', x: 22.4, y: 18.8 },
    { uid: 'm_colossus_2', defId: 'cascopedra', x: 20.5, y: 7.2 },
    { uid: 'm_boss_forest', defId: 'boss_cervorion', x: 19.5, y: 4.6 },
  ],
  portals: [
    {
      id: 'portal_forest_to_fire',
      name: 'Portal da Cratera Cinzenta',
      subtitle: 'Bioma: Fogo Elemental (Nv. 15–20)',
      x: 25.0,
      y: 14.5,
      targetMapId: 'fire_cratera',
      targetX: 6.2,
      targetY: 15.8,
      minLevel: 15,
      unlockGold: 5000,
      requireMainQuestsBiome: 'forest',
      requireCore: 'forest',
      accentColor: '#f97316',
    },
  ],
};

function buildFireTiles(width: number, height: number): TileType[][] {
  const tiles: TileType[][] = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const hash = (x * 61 + y * 113) % 17;
      return hash === 0 || hash === 6 || hash === 11 ? 'scorched_crack' : 'ash_ground';
    })
  );

  // Safe obsidian camp around (4..10, 12..17)
  for (let y = 12; y <= 17; y++) {
    for (let x = 4; x <= 10; x++) {
      tiles[y][x] = 'obsidian_camp';
    }
  }

  // Return portal plaza on the west edge of camp
  tiles[14][4] = 'portal';
  tiles[15][4] = 'portal';

  // Molten lava river crossing vertically around x = 14..15
  for (let y = 2; y <= height - 3; y++) {
    const shift = Math.round(Math.cos(y * 0.32));
    const lx = 14 + shift;
    tiles[y][lx] = 'lava';
    tiles[y][lx + 1] = 'lava';
  }

  // Basalt bridge across lava at y = 14..15
  for (let x = 13; x <= 17; x++) {
    tiles[14][x] = 'basalt_bridge';
    tiles[15][x] = 'basalt_bridge';
  }

  // Obsidian paths connecting camp -> bridge -> forge ruins & caldera
  for (let x = 10; x <= 23; x++) {
    if (tiles[14][x] !== 'basalt_bridge') tiles[14][x] = 'obsidian_path';
    if (tiles[15][x] !== 'basalt_bridge') tiles[15][x] = 'obsidian_path';
  }
  for (let y = 5; y <= 14; y++) {
    if (tiles[y][20] !== 'lava') tiles[y][20] = 'obsidian_path';
  }
  for (let y = 15; y <= 23; y++) {
    if (tiles[y][21] !== 'lava') tiles[y][21] = 'obsidian_path';
  }

  // Northern ancient forge ruins (18..23, 3..6)
  for (let y = 3; y <= 6; y++) {
    for (let x = 18; x <= 23; x++) {
      tiles[y][x] = 'volcanic_ruins';
    }
  }

  // Southern magma altar ruins (18..23, 21..24)
  for (let y = 21; y <= 24; y++) {
    for (let x = 18; x <= 23; x++) {
      tiles[y][x] = 'volcanic_ruins';
    }
  }

  // East elemental portal plaza for future Water biome
  for (let y = 13; y <= 16; y++) {
    tiles[y][24] = 'volcanic_ruins';
    tiles[y][25] = 'volcanic_ruins';
  }
  tiles[14][25] = 'portal';
  tiles[15][25] = 'portal';

  return tiles;
}

function buildFireProps(width: number, height: number, tiles: TileType[][]): MapProp[] {
  const props: MapProp[] = [];

  // Volcanic rim border of charred trees and obsidian spires
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isBorder = x <= 1 || y <= 1 || x >= width - 2 || y >= height - 2;
      if (!isBorder) continue;
      if ((x + y) % 2 === 0) {
        props.push({
          kind: (x * 5 + y) % 3 === 0 ? 'obsidian_spire' : 'charred_tree',
          x: x + 0.5,
          y: y + 0.5,
          blocksMovement: true,
        });
      }
    }
  }

  // Camp brazier & portals
  props.push({ kind: 'brazier', x: 7.5, y: 14.5, blocksMovement: true });
  props.push({ kind: 'portal_arch', x: 4.3, y: 14.5, blocksMovement: true });
  props.push({ kind: 'portal_arch', x: 25.2, y: 14.5, blocksMovement: true });

  // Ancient forge pillars
  props.push({ kind: 'pillar', x: 18.5, y: 3.5, blocksMovement: true });
  props.push({ kind: 'pillar', x: 23.2, y: 3.5, blocksMovement: true });
  props.push({ kind: 'pillar', x: 18.5, y: 21.5, blocksMovement: true });
  props.push({ kind: 'pillar', x: 23.2, y: 21.5, blocksMovement: true });

  const scattered: Array<[MapProp['kind'], number, number, boolean]> = [
    ['charred_tree', 5.5, 8.5, true],
    ['obsidian_spire', 8.5, 6.5, true],
    ['lava_rock', 11.2, 9.2, true],
    ['charred_tree', 5.5, 21.5, true],
    ['obsidian_spire', 9.5, 22.5, true],
    ['lava_rock', 17.8, 10.5, true],
    ['obsidian_spire', 23.5, 9.5, true],
    ['charred_tree', 24.5, 7.2, true],
    ['lava_rock', 17.5, 19.5, true],
    ['obsidian_spire', 24.2, 20.5, true],
    ['ember_crystal', 8.8, 11.2, false],
    ['ember_crystal', 18.4, 12.4, false],
    ['ember_crystal', 21.6, 17.8, false],
    ['ember_crystal', 11.8, 18.2, false],
  ];

  for (const [kind, x, y, blocksMovement] of scattered) {
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    if (tiles[ty]?.[tx] === 'lava' || tiles[ty]?.[tx] === 'basalt_bridge') continue;
    props.push({ kind, x, y, blocksMovement });
  }

  return props;
}

const fireTiles = buildFireTiles(FOREST_WIDTH, FOREST_HEIGHT);

export const FIRE_MAP: MapDef = {
  id: 'fire_cratera',
  name: 'Cratera Cinzenta',
  subtitle: 'Bioma: Fogo Elemental (Nv. 15–20)',
  biome: 'fire',
  width: FOREST_WIDTH,
  height: FOREST_HEIGHT,
  spawnX: 7.2,
  spawnY: 16.0,
  campCenterX: 7.5,
  campCenterY: 14.5,
  tiles: fireTiles,
  props: buildFireProps(FOREST_WIDTH, FOREST_HEIGHT, fireTiles),
  npcs: [
    {
      id: 'npc_vulcano',
      name: 'Ferreiro Vulcano',
      title: 'Mestre da Forja Cinzenta',
      role: 'quest',
      x: 6.4,
      y: 13.4,
      spriteKey: 'smith',
      greeting:
        'Poucos sobrevivem ao calor da Cratera Cinzenta! As forjas antigas despertaram feras de magma — mostre sua força além da ponte de basalto.',
    },
    {
      id: 'npc_kaelith',
      name: 'Kaelith',
      title: 'Mercadora de Obsidiana',
      role: 'merchant',
      x: 9.4,
      y: 13.5,
      spriteKey: 'fire_merchant',
      greeting:
        'Forjo e negocio equipamentos de Brasa e Obsidiana (Nv. 15–20) e frascos supremos para quem desafia o fogo!',
      shopLevelRange: [15, 20],
    },
  ],
  chests: [
    {
      id: 'chest_fire_basalt',
      name: 'Baú de Basalto Incandescente',
      x: 20.8,
      y: 4.5,
      gold: 180,
      itemIds: ['g_t15_armor_uncommon', 'potion_hp_large'],
      tier: 'wood',
    },
    {
      id: 'chest_fire_obsidian',
      name: 'Arca Rúnica de Obsidiana',
      x: 20.8,
      y: 23.0,
      gold: 340,
      itemIds: ['g_t20_armor_rare', 'potion_hp_supreme', 'potion_mp_large'],
      tier: 'runic',
    },
  ],
  initialDrops: [
    {
      uid: 'drop_fire_potion',
      x: 11.4,
      y: 14.8,
      itemId: 'potion_hp_supreme',
      label: 'Frasco Vital Supremo',
      color: '#f43f5e',
      isInitial: true,
    },
    {
      uid: 'drop_fire_gold',
      x: 16.8,
      y: 14.2,
      gold: 120,
      label: '120 Moedas de Obsidiana',
      color: '#fbbf24',
      isInitial: true,
    },
    {
      uid: 'drop_fire_amulet',
      x: 18.6,
      y: 8.8,
      itemId: 'g_t15_accessory_uncommon',
      label: 'Amuleto Reforçado de Brasa',
      color: '#4ade80',
      isInitial: true,
    },
  ],
  monsterSpawns: [
    { uid: 'm_salam_1', defId: 'cinzalamandra', x: 18.5, y: 15.5 },
    { uid: 'm_salam_2', defId: 'cinzalamandra', x: 11.5, y: 7.8 },
    { uid: 'm_salam_3', defId: 'cinzalamandra', x: 18.4, y: 19.6 },
    { uid: 'm_scorp_1', defId: 'escorpibrasa', x: 21.5, y: 12.2 },
    { uid: 'm_scorp_2', defId: 'escorpibrasa', x: 20.5, y: 6.8 },
    { uid: 'm_scorp_3', defId: 'escorpibrasa', x: 10.6, y: 22.8 },
    { uid: 'm_bull_1', defId: 'ignitauro', x: 22.4, y: 18.5 },
    { uid: 'm_bull_2', defId: 'ignitauro', x: 20.8, y: 7.5 },
    { uid: 'm_boss_fire', defId: 'boss_pirofenix', x: 19.8, y: 4.8 },
  ],
  portals: [
    {
      id: 'portal_fire_to_forest',
      name: 'Portal do Bosque de Viridiana',
      subtitle: 'Retornar à Floresta Elemental (Grátis)',
      x: 4.3,
      y: 14.5,
      targetMapId: 'forest_viridiana',
      targetX: 23.2,
      targetY: 14.5,
      minLevel: 1,
      unlockGold: 0,
      accentColor: '#22c55e',
    },
    {
      id: 'portal_fire_to_water',
      name: 'Portal da Lagoa Abissal',
      subtitle: 'Bioma: Água Elemental (Nv. 25–30)',
      x: 25.0,
      y: 14.5,
      targetMapId: 'water_lagoa',
      targetX: 6.2,
      targetY: 15.8,
      minLevel: 25,
      unlockGold: 15000,
      requireMainQuestsBiome: 'fire',
      requireCore: 'fire',
      accentColor: '#06b6d4',
    },
  ],
};

// ============================================================================
// BIOME 3 — WATER: LAGOA ABISSAL (Nv. 25–30)
// ============================================================================
function buildThemedBiomeTiles(
  width: number,
  height: number,
  groundA: TileType,
  groundB: TileType,
  camp: TileType,
  hazard: TileType,
  bridge: TileType,
  path: TileType,
  ruins: TileType
): TileType[][] {
  const tiles: TileType[][] = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const hash = (x * 59 + y * 107) % 15;
      return hash === 0 || hash === 4 || hash === 9 ? groundB : groundA;
    })
  );

  // Safe camp clearing (4..10, 12..17)
  for (let y = 12; y <= 17; y++) {
    for (let x = 4; x <= 10; x++) {
      tiles[y][x] = camp;
    }
  }

  // Vertical biome channel/chasm at x = 14..15
  for (let y = 2; y <= height - 3; y++) {
    const shift = Math.round(Math.sin(y * 0.35));
    const wx = 14 + shift;
    tiles[y][wx] = hazard;
    tiles[y][wx + 1] = hazard;
  }

  // Bridge at y = 14..15
  for (let x = 13; x <= 17; x++) {
    tiles[14][x] = bridge;
    tiles[15][x] = bridge;
  }

  // Main paths
  for (let x = 10; x <= 23; x++) {
    if (tiles[14][x] !== bridge) tiles[14][x] = path;
    if (tiles[15][x] !== bridge) tiles[15][x] = path;
  }
  for (let y = 5; y <= 14; y++) {
    if (tiles[y][19] !== hazard) tiles[y][19] = path;
  }
  for (let y = 15; y <= 23; y++) {
    if (tiles[y][21] !== hazard) tiles[y][21] = path;
  }

  // Northern Guardian Boss Sanctuary (17..22, 3..7)
  for (let y = 3; y <= 7; y++) {
    for (let x = 17; x <= 22; x++) {
      tiles[y][x] = ruins;
    }
  }

  // Return portal pad west (4, 14..15) + Next biome portal plaza east (24..25, 13..16)
  tiles[14][4] = 'portal';
  tiles[15][4] = 'portal';
  for (let y = 13; y <= 16; y++) {
    tiles[y][24] = ruins;
    tiles[y][25] = ruins;
  }
  tiles[14][25] = 'portal';
  tiles[15][25] = 'portal';

  return tiles;
}

function buildThemedProps(
  width: number,
  height: number,
  tiles: TileType[][],
  borderA: MapProp['kind'],
  borderB: MapProp['kind'],
  brazier: MapProp['kind'],
  decorA: MapProp['kind'],
  decorB: MapProp['kind'],
  campTile: TileType,
  pathTile: TileType,
  bridgeTile: TileType,
  ruinsTile: TileType,
  hazardTile: TileType,
  includeFractureAltar = false
): MapProp[] {
  const props: MapProp[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isBorder = x <= 1 || y <= 1 || x >= width - 2 || y >= height - 2;
      if (!isBorder) continue;
      if ((x + y) % 2 === 0) {
        props.push({
          kind: (x * 3 + y) % 3 === 0 ? borderB : borderA,
          x: x + 0.5,
          y: y + 0.5,
          blocksMovement: true,
        });
      }
    }
  }

  props.push({ kind: brazier, x: 7.5, y: 14.5, blocksMovement: true });
  props.push({ kind: 'portal_arch', x: 4.2, y: 14.5, blocksMovement: true });
  props.push({ kind: 'portal_arch', x: 25.2, y: 14.5, blocksMovement: true });

  if (includeFractureAltar) {
    props.push({ kind: 'fracture_altar', x: 21.5, y: 21.0, blocksMovement: true });
  }

  for (let y = 3; y < height - 3; y++) {
    for (let x = 3; x < width - 3; x++) {
      const t = tiles[y][x];
      if (t === campTile || t === pathTile || t === bridgeTile || t === ruinsTile || t === hazardTile || t === 'portal') {
        continue;
      }
      if (Math.hypot(x - 19.5, y - 5) < 4.5 || Math.hypot(x - 21.5, y - 22.5) < 4.0) continue;
      const hash = (x * 41 + y * 97) % 37;
      if (hash === 3) {
        props.push({ kind: borderA, x: x + 0.5, y: y + 0.5, blocksMovement: true });
      } else if (hash === 12) {
        props.push({ kind: decorA, x: x + 0.5, y: y + 0.5, blocksMovement: true });
      } else if (hash === 24) {
        props.push({ kind: decorB, x: x + 0.5, y: y + 0.5, blocksMovement: false });
      }
    }
  }

  return props;
}

const waterTiles = buildThemedBiomeTiles(
  28,
  28,
  'coral_sand',
  'shallow_water',
  'coral_camp',
  'deep_abyss',
  'coral_bridge',
  'abyssal_path',
  'sunken_ruins'
);
// Frame the island shoreline with deep ocean sea on the outer rim and crystal turquoise shallows along the coast & central channel
for (let y = 0; y < 28; y++) {
  for (let x = 0; x < 28; x++) {
    if (x === 0 || y === 0 || x === 27 || y === 27) {
      waterTiles[y][x] = 'deep_abyss';
    } else if (x === 1 || y === 1 || x === 26 || y === 26) {
      waterTiles[y][x] = 'shallow_water';
    }
  }
}
for (let y = 2; y <= 25; y++) {
  const shift = Math.round(Math.sin(y * 0.35));
  const wx = 14 + shift;
  for (const sx of [wx - 1, wx + 2]) {
    if (sx >= 2 && sx <= 25 && waterTiles[y][sx] === 'coral_sand') {
      waterTiles[y][sx] = 'shallow_water';
    }
  }
}
const waterProps = buildThemedProps(
  28,
  28,
  waterTiles,
  'coral_tree',
  'abyss_crystal',
  'water_lantern',
  'abyss_crystal',
  'sea_anemone',
  'coral_camp',
  'abyssal_path',
  'coral_bridge',
  'sunken_ruins',
  'deep_abyss'
).filter((prop) => {
  if (prop.kind !== 'coral_tree') return true;
  const tile = waterTiles[Math.floor(prop.y)]?.[Math.floor(prop.x)];
  return tile !== 'deep_abyss' && tile !== 'shallow_water';
});

export const WATER_MAP: MapDef = {
  id: 'water_lagoa',
  name: 'Lagoa Abissal',
  subtitle: 'Bioma: Água Elemental (Nv. 25–30)',
  biome: 'water',
  width: 28,
  height: 28,
  tiles: waterTiles,
  props: waterProps,
  spawnX: 6.2,
  spawnY: 15.8,
  campCenterX: 7.5,
  campCenterY: 14.5,
  npcs: [
    {
      id: 'npc_marina',
      name: 'Guardiã Marina',
      title: 'Sacerdotisa das Marés',
      role: 'quest',
      x: 7.4,
      y: 13.0,
      spriteKey: 'water_guardian',
      greeting:
        'O Núcleo da Água corrompeu os recifes! Cuidado: as águas rasas tornam seus passos mais lentos. Vença Leviacral para purificar a Lagoa.',
    },
    {
      id: 'npc_coralia',
      name: 'Corália',
      title: 'Mercadora dos Recifes',
      role: 'merchant',
      x: 9.6,
      y: 14.5,
      spriteKey: 'water_merchant',
      greeting:
        'Trago equipamentos das Marés e Abissais (Nv. 25–30) além de poções supremas!',
      shopLevelRange: [25, 30],
    },
  ],
  chests: [
    {
      id: 'chest_water_coral',
      name: 'Baú de Coral Submerso',
      x: 19.6,
      y: 3.8,
      gold: 680,
      itemIds: ['g_t25_armor_uncommon', 'potion_hp_supreme'],
      tier: 'wood',
    },
    {
      id: 'chest_water_abyss',
      name: 'Arca Rúnica Abissal',
      x: 21.8,
      y: 23.0,
      gold: 1150,
      itemIds: ['g_t30_armor_rare', 'potion_hp_supreme', 'potion_mp_large'],
      tier: 'runic',
    },
  ],
  initialDrops: [
    {
      uid: 'drop_water_potion',
      x: 11.4,
      y: 14.8,
      itemId: 'potion_hp_supreme',
      label: 'Frasco Vital Supremo',
      color: '#f43f5e',
      isInitial: true,
    },
    {
      uid: 'drop_water_gold',
      x: 16.8,
      y: 14.2,
      gold: 360,
      label: '360 Pérolas Douradas',
      color: '#fbbf24',
      isInitial: true,
    },
    {
      uid: 'drop_water_amulet',
      x: 18.6,
      y: 9.0,
      itemId: 'g_t25_accessory_uncommon',
      label: 'Amuleto Reforçado das Marés',
      color: '#4ade80',
      isInitial: true,
    },
  ],
  monsterSpawns: [
    { uid: 'm_toad_1', defId: 'sapomares', x: 18.5, y: 15.5 },
    { uid: 'm_toad_2', defId: 'sapomares', x: 11.5, y: 7.8 },
    { uid: 'm_toad_3', defId: 'sapomares', x: 18.4, y: 19.8 },
    { uid: 'm_ray_1', defId: 'arraialuz', x: 21.5, y: 12.2 },
    { uid: 'm_ray_2', defId: 'arraialuz', x: 20.5, y: 7.6 },
    { uid: 'm_ray_3', defId: 'arraialuz', x: 10.6, y: 22.8 },
    { uid: 'm_crab_1', defId: 'caranguejalga', x: 22.4, y: 18.5 },
    { uid: 'm_boss_water', defId: 'boss_leviacral', x: 19.6, y: 5.0 },
  ],
  portals: [
    {
      id: 'portal_water_to_fire',
      name: 'Portal da Cratera Cinzenta',
      subtitle: 'Retornar ao Bioma de Fogo (Grátis)',
      x: 4.3,
      y: 14.5,
      targetMapId: 'fire_cratera',
      targetX: 23.2,
      targetY: 14.5,
      minLevel: 1,
      unlockGold: 0,
      accentColor: '#f97316',
    },
    {
      id: 'portal_water_to_ice',
      name: 'Portal do Pico Glacial',
      subtitle: 'Bioma: Gelo Elemental (Nv. 35–40)',
      x: 25.0,
      y: 14.5,
      targetMapId: 'ice_pico',
      targetX: 6.2,
      targetY: 15.8,
      minLevel: 35,
      unlockGold: 35000,
      requireMainQuestsBiome: 'water',
      requireCore: 'water',
      accentColor: '#38bdf8',
    },
  ],
};

// ============================================================================
// BIOME 4 — ICE: PICO GLACIAL (Nv. 35–40)
// ============================================================================
const iceTiles = buildThemedBiomeTiles(
  28,
  28,
  'snow_ground',
  'ice_sheet',
  'frost_camp',
  'frozen_chasm',
  'ice_bridge',
  'snow_path',
  'glacial_ruins'
);
const iceProps = buildThemedProps(
  28,
  28,
  iceTiles,
  'pine_snow',
  'ice_crystal',
  'frost_brazier',
  'snow_boulder',
  'ice_crystal',
  'frost_camp',
  'snow_path',
  'ice_bridge',
  'glacial_ruins',
  'frozen_chasm'
);

export const ICE_MAP: MapDef = {
  id: 'ice_pico',
  name: 'Pico Glacial',
  subtitle: 'Bioma: Gelo Elemental (Nv. 35–40)',
  biome: 'ice',
  width: 28,
  height: 28,
  tiles: iceTiles,
  props: iceProps,
  spawnX: 6.2,
  spawnY: 15.8,
  campCenterX: 7.5,
  campCenterY: 14.5,
  npcs: [
    {
      id: 'npc_bjorn',
      name: 'Guardião Bjorn',
      title: 'Vigia das Geleiras',
      role: 'quest',
      x: 7.4,
      y: 13.0,
      spriteKey: 'ice_guardian',
      greeting:
        'Os pisos de gelo aceleram seu deslize pelo campo! Derrote Crioursa no santuário ao norte para purificar o Núcleo do Gelo.',
    },
    {
      id: 'npc_freya',
      name: 'Freya',
      title: 'Mercadora Glacial',
      role: 'merchant',
      x: 9.6,
      y: 14.5,
      spriteKey: 'ice_merchant',
      greeting:
        'Equipamentos forjados na Geada e no Cristal Glacial (Nv. 35–40) para resistir à nevasca!',
      shopLevelRange: [35, 40],
    },
  ],
  chests: [
    {
      id: 'chest_ice_frost',
      name: 'Baú da Geleira Antiga',
      x: 19.6,
      y: 3.8,
      gold: 1650,
      itemIds: ['g_t35_armor_uncommon', 'potion_hp_supreme'],
      tier: 'wood',
    },
    {
      id: 'chest_ice_crystal',
      name: 'Arca Rúnica de Cristal',
      x: 21.8,
      y: 23.0,
      gold: 2800,
      itemIds: ['g_t40_armor_rare', 'potion_hp_supreme', 'potion_mp_large'],
      tier: 'runic',
    },
  ],
  initialDrops: [
    {
      uid: 'drop_ice_potion',
      x: 11.4,
      y: 14.8,
      itemId: 'potion_hp_supreme',
      label: 'Frasco Vital Supremo',
      color: '#f43f5e',
      isInitial: true,
    },
    {
      uid: 'drop_ice_gold',
      x: 16.8,
      y: 14.2,
      gold: 850,
      label: '850 Fragmentos de Gelo Dourado',
      color: '#fbbf24',
      isInitial: true,
    },
    {
      uid: 'drop_ice_amulet',
      x: 18.6,
      y: 9.0,
      itemId: 'g_t35_accessory_uncommon',
      label: 'Amuleto Reforçado da Geada',
      color: '#4ade80',
      isInitial: true,
    },
  ],
  monsterSpawns: [
    { uid: 'm_fox_1', defId: 'rapogelo', x: 18.5, y: 15.5 },
    { uid: 'm_fox_2', defId: 'rapogelo', x: 11.5, y: 7.8 },
    { uid: 'm_fox_3', defId: 'rapogelo', x: 18.4, y: 19.8 },
    { uid: 'm_owl_1', defId: 'corujalgida', x: 21.5, y: 12.2 },
    { uid: 'm_owl_2', defId: 'corujalgida', x: 20.5, y: 7.6 },
    { uid: 'm_owl_3', defId: 'corujalgida', x: 10.6, y: 22.8 },
    { uid: 'm_mammoth_1', defId: 'mamutegelo', x: 22.4, y: 18.5 },
    { uid: 'm_boss_ice', defId: 'boss_crioursa', x: 19.6, y: 5.0 },
  ],
  portals: [
    {
      id: 'portal_ice_to_water',
      name: 'Portal da Lagoa Abissal',
      subtitle: 'Retornar ao Bioma de Água (Grátis)',
      x: 4.3,
      y: 14.5,
      targetMapId: 'water_lagoa',
      targetX: 23.2,
      targetY: 14.5,
      minLevel: 1,
      unlockGold: 0,
      accentColor: '#06b6d4',
    },
    {
      id: 'portal_ice_to_air',
      name: 'Portal do Santuário das Nuvens',
      subtitle: 'Bioma: Ar Elemental (Nv. 45–50)',
      x: 25.0,
      y: 14.5,
      targetMapId: 'air_santuario',
      targetX: 6.2,
      targetY: 15.8,
      minLevel: 45,
      unlockGold: 75000,
      requireMainQuestsBiome: 'ice',
      requireCore: 'ice',
      accentColor: '#a855f7',
    },
  ],
};

// ============================================================================
// BIOME 5 — AIR: SANTUÁRIO DAS NUVENS (Nv. 45–50 + FINAL BOSS + RIFT PORTAL)
// ============================================================================
const airTiles = buildThemedBiomeTiles(
  28,
  28,
  'cloud_stone',
  'wind_stream',
  'celestial_camp',
  'sky_void',
  'sky_bridge',
  'golden_path',
  'sky_ruins'
);
// Altar da Fratura plaza at southeast (19..23, 20..24)
for (let y = 20; y <= 24; y++) {
  for (let x = 19; x <= 23; x++) {
    airTiles[y][x] = 'sky_ruins';
  }
}
const airProps = buildThemedProps(
  28,
  28,
  airTiles,
  'sky_tree',
  'storm_obelisk',
  'celestial_brazier',
  'storm_obelisk',
  'abyss_crystal',
  'celestial_camp',
  'golden_path',
  'sky_bridge',
  'sky_ruins',
  'sky_void',
  true
);

export const AIR_MAP: MapDef = {
  id: 'air_santuario',
  name: 'Santuário das Nuvens',
  subtitle: 'Bioma: Ar Elemental (Nv. 45–50)',
  biome: 'air',
  width: 28,
  height: 28,
  tiles: airTiles,
  props: airProps,
  spawnX: 6.2,
  spawnY: 15.8,
  campCenterX: 7.5,
  campCenterY: 14.5,
  npcs: [
    {
      id: 'npc_serafina',
      name: 'Oráculo Serafina',
      title: 'Guardiã do Grande Cristal',
      role: 'quest',
      x: 7.4,
      y: 13.0,
      spriteKey: 'air_guardian',
      greeting:
        'As correntes de vento impulsionam sua velocidade! Vença Zefírion ao norte pelo 5º Núcleo e enfrente Nulívoro no Altar da Fratura ao sudeste!',
    },
    {
      id: 'npc_aether',
      name: 'Aether',
      title: 'Mercador Celeste',
      role: 'merchant',
      x: 9.6,
      y: 14.5,
      spriteKey: 'air_merchant',
      greeting:
        'Armamentos Celestes e do Vendaval (Nv. 45–50) dignos do confronto final contra o Eco da Fratura!',
      shopLevelRange: [45, 50],
    },
  ],
  chests: [
    {
      id: 'chest_air_wind',
      name: 'Baú das Nuvens Douradas',
      x: 19.6,
      y: 3.8,
      gold: 3800,
      itemIds: ['g_t45_armor_uncommon', 'potion_hp_supreme'],
      tier: 'wood',
    },
    {
      id: 'chest_air_celestial',
      name: 'Arca Celeste da Fratura',
      x: 10.6,
      y: 23.0,
      gold: 6400,
      itemIds: ['g_t50_armor_rare', 'potion_hp_supreme', 'potion_mp_large'],
      tier: 'runic',
    },
  ],
  initialDrops: [
    {
      uid: 'drop_air_potion',
      x: 11.4,
      y: 14.8,
      itemId: 'potion_hp_supreme',
      label: 'Frasco Vital Supremo',
      color: '#f43f5e',
      isInitial: true,
    },
    {
      uid: 'drop_air_gold',
      x: 16.8,
      y: 14.2,
      gold: 2000,
      label: '2.000 Moedas Celestes',
      color: '#fbbf24',
      isInitial: true,
    },
    {
      uid: 'drop_air_amulet',
      x: 18.6,
      y: 9.0,
      itemId: 'g_t45_accessory_uncommon',
      label: 'Amuleto Reforçado do Vendaval',
      color: '#4ade80',
      isInitial: true,
    },
  ],
  monsterSpawns: [
    { uid: 'm_lynx_1', defId: 'linxvento', x: 18.5, y: 15.5 },
    { uid: 'm_lynx_2', defId: 'linxvento', x: 11.5, y: 7.8 },
    { uid: 'm_falcon_1', defId: 'falcaotrovao', x: 21.5, y: 12.2 },
    { uid: 'm_falcon_2', defId: 'falcaotrovao', x: 20.5, y: 7.8 },
    { uid: 'm_falcon_3', defId: 'falcaotrovao', x: 11.2, y: 20.5 },
    { uid: 'm_griffin_1', defId: 'grifonuvem', x: 22.2, y: 18.2 },
    { uid: 'm_boss_air', defId: 'boss_zefirion', x: 19.6, y: 5.0 },
    { uid: 'm_boss_final', defId: 'boss_nulivoro', x: 21.5, y: 22.5 },
  ],
  portals: [
    {
      id: 'portal_air_to_ice',
      name: 'Portal do Pico Glacial',
      subtitle: 'Retornar ao Bioma de Gelo (Grátis)',
      x: 4.3,
      y: 14.5,
      targetMapId: 'ice_pico',
      targetX: 23.2,
      targetY: 14.5,
      minLevel: 1,
      unlockGold: 0,
      accentColor: '#38bdf8',
    },
    {
      id: 'portal_air_to_rift',
      name: 'Portal da Fenda Infinita',
      subtitle: 'Endgame: Andares Infinitos (Drops Épicos & Lendários)',
      x: 25.0,
      y: 14.5,
      targetMapId: 'rift_fenda',
      targetX: 11.0,
      targetY: 15.5,
      minLevel: 50,
      unlockGold: 0,
      requireDefeatedFinalBoss: true,
      accentColor: '#c084fc',
    },
  ],
};

// ============================================================================
// ENDGAME — A FENDA INFINITA (INFINITE RIFT ARENA)
// ============================================================================
function buildRiftTiles(width: number, height: number): TileType[][] {
  const cx = width / 2;
  const cy = height / 2;
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist > 8.6) return 'rift_void';
      if (x === 11 && y === 18) return 'portal';
      return 'rift_floor';
    })
  );
}

const riftTiles = buildRiftTiles(22, 22);
const riftProps: MapProp[] = [
  { kind: 'portal_arch', x: 11.0, y: 18.2, blocksMovement: true },
  { kind: 'storm_obelisk', x: 6.5, y: 6.5, blocksMovement: true },
  { kind: 'storm_obelisk', x: 15.5, y: 6.5, blocksMovement: true },
  { kind: 'storm_obelisk', x: 6.5, y: 15.5, blocksMovement: true },
  { kind: 'storm_obelisk', x: 15.5, y: 15.5, blocksMovement: true },
];

export const RIFT_MAP: MapDef = {
  id: 'rift_fenda',
  name: 'A Fenda Infinita',
  subtitle: 'Endgame: Ondas & Chefes Elementais (Nv. 50+)',
  biome: 'rift',
  width: 22,
  height: 22,
  tiles: riftTiles,
  props: riftProps,
  spawnX: 11.0,
  spawnY: 15.5,
  campCenterX: 11.0,
  campCenterY: 17.5,
  npcs: [],
  chests: [],
  initialDrops: [],
  monsterSpawns: [],
  portals: [
    {
      id: 'portal_rift_to_air',
      name: 'Sair da Fenda Infinita',
      subtitle: 'Retornar ao Santuário das Nuvens',
      x: 11.0,
      y: 18.0,
      targetMapId: 'air_santuario',
      targetX: 23.2,
      targetY: 14.5,
      minLevel: 1,
      unlockGold: 0,
      accentColor: '#fbbf24',
    },
  ],
};

export const ALL_MAPS: MapDef[] = [FOREST_MAP, FIRE_MAP, WATER_MAP, ICE_MAP, AIR_MAP, RIFT_MAP];

export function getMapById(mapId?: string): MapDef {
  return ALL_MAPS.find((m) => m.id === mapId) ?? FOREST_MAP;
}

export const BIOME_ROADMAP = [
  { id: 'forest', name: 'Bosque de Viridiana (Floresta • Nv. 1–10)', status: 'Disponível', color: '#22c55e' },
  { id: 'fire', name: 'Cratera Cinzenta (Fogo • Nv. 15–20)', status: 'Disponível (Nv. 15 • 5.000 Ouro)', color: '#f97316' },
  { id: 'water', name: 'Lagoa Abissal (Água • Nv. 25–30)', status: 'Disponível (Nv. 25 • 15.000 Ouro)', color: '#06b6d4' },
  { id: 'ice', name: 'Pico Glacial (Gelo • Nv. 35–40)', status: 'Disponível (Nv. 35 • 35.000 Ouro)', color: '#38bdf8' },
  { id: 'air', name: 'Santuário das Nuvens (Ar • Nv. 45–50)', status: 'Disponível (Nv. 45 • 75.000 Ouro)', color: '#a855f7' },
  { id: 'rift', name: 'A Fenda Infinita (Endgame • Nv. 50+)', status: 'Após derrotar Nulívoro', color: '#facc15' },
] as const;
