import './spritesAtlas.css';
import { CLASSES, CLASS_LIST } from '../data/classes';
import { ITEMS, MAX_ITEM_STACK } from '../data/items';
import { ALL_MAPS } from '../data/maps';
import { MONSTERS } from '../data/monsters';
import {
  MONSTER_SPRITE_SHEETS,
  onMonsterSpriteSheetReady,
  preloadMonsterSpriteSheets,
  type MonsterAnimName,
} from '../engine/monsterSpriteSheets';
import { NPC_SPRITE_SHEETS, preloadNpcSpriteSheets } from '../engine/npcSpriteSheets';
import { getChestSprite, getPropSprite, getTileSprite, renderHeroPreview } from '../engine/sprites';
import {
  CLASS_SPRITE_SHEETS,
  onSpriteSheetReady,
  preloadClassSpriteSheets,
  type SpriteAnimName,
} from '../engine/spriteSheets';
import type {
  BiomeType,
  ClassId,
  EquipmentState,
  Gender,
  ItemCategory,
  ItemDef,
  ItemRarity,
  MapDef,
  MapProp,
  MonsterSpecies,
  NpcDef,
  TileType,
} from '../types/game';

type AtlasSection =
  | 'overview'
  | 'heroes'
  | 'monsters'
  | 'npcs'
  | 'maps'
  | 'tiles'
  | 'props'
  | 'heroic'
  | 'items';

interface LightboxState {
  title: string;
  subtitle: string;
  fileUrl: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  fps: number;
  crop?: { x: number; y: number; w: number; h: number };
}

interface LiveAnimCanvas {
  canvas: HTMLCanvasElement;
  url: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  fps: number;
  crop?: { x: number; y: number; w: number; h: number };
}

const HERO_ANIM_ORDER: SpriteAnimName[] = [
  'idle',
  'walk',
  'run',
  'attack1',
  'attack2',
  'attack3',
  'block',
  'hurt',
  'death',
];

const HERO_ANIM_LABELS: Record<SpriteAnimName, string> = {
  idle: 'Parado (Idle)',
  walk: 'Caminhando (Walk)',
  run: 'Correndo (Run)',
  attack1: 'Ataque Combo 1',
  attack2: 'Ataque Combo 2',
  attack3: 'Ataque Especial / Combo 3',
  block: 'Bloqueio / Barreira',
  hurt: 'Recebendo Dano (Hurt)',
  death: 'Morte / Caído (Death)',
};

const MONSTER_ANIM_ORDER: MonsterAnimName[] = ['idle', 'walk', 'attack', 'hurt', 'death'];

const MONSTER_ANIM_LABELS: Record<MonsterAnimName, string> = {
  idle: 'Parado (Idle)',
  walk: 'Movimento (Walk)',
  attack: 'Ataque (Attack)',
  hurt: 'Recebendo Dano (Hurt)',
  death: 'Morte (Death)',
};

const BIOME_LABELS: Record<BiomeType, string> = {
  forest: '🌿 Floresta (Nv. 1–10)',
  fire: '🔥 Fogo (Nv. 15–20)',
  water: '💧 Água (Nv. 25–30)',
  ice: '❄️ Gelo (Nv. 35–40)',
  air: '🌪️ Ar (Nv. 45–50)',
  rift: '🌀 Fenda Infinita (Endgame)',
};

const TILE_CATALOG: Array<{
  type: TileType;
  name: string;
  biome: BiomeType;
  walkable: boolean;
  note: string;
  mapColor: string;
}> = [
  // Forest
  { type: 'grass', name: 'Grama do Bosque', biome: 'forest', walkable: true, note: 'Solo base da Floresta.', mapColor: '#2d6a36' },
  { type: 'grass_flower', name: 'Grama Florida', biome: 'forest', walkable: true, note: 'Grama com flores silvestres.', mapColor: '#3f8742' },
  { type: 'dirt_path', name: 'Trilha de Terra', biome: 'forest', walkable: true, note: 'Caminho batido entre áreas.', mapColor: '#8d653e' },
  { type: 'stone_camp', name: 'Pedra do Acampamento', biome: 'forest', walkable: true, note: 'Solo pavimentado da área segura.', mapColor: '#64748b' },
  { type: 'water', name: 'Rio / Água Profunda', biome: 'forest', walkable: false, note: 'Bloqueia passagem.', mapColor: '#2563eb' },
  { type: 'bridge', name: 'Ponte de Madeira', biome: 'forest', walkable: true, note: 'Travessia sobre o rio.', mapColor: '#92400e' },
  { type: 'ruins', name: 'Ruínas Musgosas', biome: 'forest', walkable: true, note: 'Área de ruínas e chefe da Floresta.', mapColor: '#475569' },
  { type: 'portal', name: 'Piso de Portal Rúnico', biome: 'forest', walkable: true, note: 'Base mágica dos Portais Elementais.', mapColor: '#a855f7' },
  // Fire
  { type: 'ash_ground', name: 'Solo de Cinzas', biome: 'fire', walkable: true, note: 'Chão vulcânico da Cratera Cinzenta.', mapColor: '#44403c' },
  { type: 'scorched_crack', name: 'Fissura Incandescente', biome: 'fire', walkable: true, note: 'Causa queimadura leve fora da área segura.', mapColor: '#c2410c' },
  { type: 'obsidian_path', name: 'Estrada de Obsidiana', biome: 'fire', walkable: true, note: 'Trilha vulcânica segura.', mapColor: '#27272a' },
  { type: 'obsidian_camp', name: 'Acampamento de Obsidiana', biome: 'fire', walkable: true, note: 'Base segura do Bioma de Fogo.', mapColor: '#52525b' },
  { type: 'lava', name: 'Rio de Lava', biome: 'fire', walkable: false, note: 'Bloqueia passagem.', mapColor: '#f97316' },
  { type: 'basalt_bridge', name: 'Ponte de Basalto', biome: 'fire', walkable: true, note: 'Travessia sobre a lava.', mapColor: '#78716c' },
  { type: 'volcanic_ruins', name: 'Ruínas Vulcânicas', biome: 'fire', walkable: true, note: 'Arena da Pirofênix.', mapColor: '#7c2d12' },
  // Water
  { type: 'coral_sand', name: 'Areia Dourada da Praia', biome: 'water', walkable: true, note: 'Orla costeira da Lagoa Abissal.', mapColor: '#d9b574' },
  { type: 'shallow_water', name: 'Água Rasa Turquesa', biome: 'water', walkable: true, note: 'Reduz velocidade de movimento em -22%.', mapColor: '#22d3ee' },
  { type: 'deep_abyss', name: 'Mar / Oceano Profundo', biome: 'water', walkable: false, note: 'Bloqueia passagem.', mapColor: '#0c4a6e' },
  { type: 'coral_bridge', name: 'Píer de Madeira Náutica', biome: 'water', walkable: true, note: 'Ponte sobre a lagoa e o mar.', mapColor: '#a16207' },
  { type: 'coral_camp', name: 'Acampamento Costeiro', biome: 'water', walkable: true, note: 'Base segura da Lagoa Abissal.', mapColor: '#94a3b8' },
  { type: 'sunken_ruins', name: 'Ruínas Submersas', biome: 'water', walkable: true, note: 'Arena do Leviacral.', mapColor: '#0f766e' },
  { type: 'abyssal_path', name: 'Trilha de Conchas', biome: 'water', walkable: true, note: 'Caminho firme na costa.', mapColor: '#b48a54' },
  // Ice
  { type: 'snow_ground', name: 'Neve Profunda', biome: 'ice', walkable: true, note: 'Solo base do Pico Glacial.', mapColor: '#cbd5e1' },
  { type: 'ice_sheet', name: 'Placa de Gelo Escorregadio', biome: 'ice', walkable: true, note: 'Acelera movimento em +18%.', mapColor: '#7dd3fc' },
  { type: 'frozen_chasm', name: 'Abismo Congelado', biome: 'ice', walkable: false, note: 'Bloqueia passagem.', mapColor: '#1e3a8a' },
  { type: 'ice_bridge', name: 'Ponte Glacial', biome: 'ice', walkable: true, note: 'Travessia sobre fendas geladas.', mapColor: '#93c5fd' },
  { type: 'frost_camp', name: 'Acampamento Gélido', biome: 'ice', walkable: true, note: 'Base segura do Pico Glacial.', mapColor: '#64748b' },
  { type: 'glacial_ruins', name: 'Ruínas Glaciais', biome: 'ice', walkable: true, note: 'Arena da Crioursa.', mapColor: '#3b82f6' },
  { type: 'snow_path', name: 'Trilha na Neve', biome: 'ice', walkable: true, note: 'Caminho firme nas montanhas.', mapColor: '#94a3b8' },
  // Air
  { type: 'cloud_stone', name: 'Mármore das Nuvens', biome: 'air', walkable: true, note: 'Solo celeste do Santuário.', mapColor: '#e2e8f0' },
  { type: 'wind_stream', name: 'Corrente de Vento', biome: 'air', walkable: true, note: 'Impulsiona velocidade em +24%.', mapColor: '#a5f3fc' },
  { type: 'sky_void', name: 'Vazio Celeste', biome: 'air', walkable: false, note: 'Abismo estrelado (bloqueia passagem).', mapColor: '#1e1b4b' },
  { type: 'sky_bridge', name: 'Ponte Celeste', biome: 'air', walkable: true, note: 'Travessia entre plataformas no céu.', mapColor: '#fcd34d' },
  { type: 'celestial_camp', name: 'Acampamento Celeste', biome: 'air', walkable: true, note: 'Base segura do Santuário das Nuvens.', mapColor: '#c4b5fd' },
  { type: 'sky_ruins', name: 'Altar da Fratura', biome: 'air', walkable: true, note: 'Arena de Zefírion e Nulívoro.', mapColor: '#8b5cf6' },
  { type: 'golden_path', name: 'Calçada Dourada', biome: 'air', walkable: true, note: 'Estrada principal do Santuário.', mapColor: '#eab308' },
  // Rift
  { type: 'rift_floor', name: 'Piso Estrelado da Fenda', biome: 'rift', walkable: true, note: 'Arena da Fenda Infinita.', mapColor: '#3b0764' },
  { type: 'rift_void', name: 'Vazio Dimensional', biome: 'rift', walkable: false, note: 'Borda intransponível da Fenda.', mapColor: '#090414' },
];

const PROP_CATALOG: Array<{
  kind: MapProp['kind'];
  name: string;
  biome: BiomeType;
  category: 'Árvore / Vegetação' | 'Rocha / Ruína' | 'Luz / Cristal / Altar';
  blocks: boolean;
  note: string;
}> = [
  { kind: 'tree_oak', name: 'Carvalho Ancestral', biome: 'forest', category: 'Árvore / Vegetação', blocks: true, note: 'Árvore frondosa do Bosque de Viridiana.' },
  { kind: 'tree_pine', name: 'Pinheiro Verde', biome: 'forest', category: 'Árvore / Vegetação', blocks: true, note: 'Conífera alta da Floresta.' },
  { kind: 'mushroom', name: 'Cogumelo Luminescente', biome: 'forest', category: 'Árvore / Vegetação', blocks: false, note: 'Decoração passável da floresta.' },
  { kind: 'rock', name: 'Rocha Musgosa', biome: 'forest', category: 'Rocha / Ruína', blocks: true, note: 'Pedra com musgo verde.' },
  { kind: 'campfire', name: 'Fogueira do Acampamento', biome: 'forest', category: 'Luz / Cristal / Altar', blocks: true, note: 'Regenera HP/MP rapidamente nas proximidades.' },
  { kind: 'pillar', name: 'Pilar de Ruína', biome: 'forest', category: 'Rocha / Ruína', blocks: true, note: 'Coluna antiga das ruínas.' },
  { kind: 'portal_arch', name: 'Arco de Portal Elemental', biome: 'forest', category: 'Luz / Cristal / Altar', blocks: false, note: 'Estrutura dos Portais entre biomas e Fenda.' },
  { kind: 'charred_tree', name: 'Árvore Carbonizada', biome: 'fire', category: 'Árvore / Vegetação', blocks: true, note: 'Tronco retorcido com brasas vivas.' },
  { kind: 'obsidian_spire', name: 'Espiral de Obsidiana', biome: 'fire', category: 'Rocha / Ruína', blocks: true, note: 'Formação vulcânica pontiaguda.' },
  { kind: 'lava_rock', name: 'Rocha de Magma', biome: 'fire', category: 'Rocha / Ruína', blocks: true, note: 'Pedra vulcânica com veios incandescentes.' },
  { kind: 'ember_crystal', name: 'Cristal de Brasa', biome: 'fire', category: 'Luz / Cristal / Altar', blocks: true, note: 'Cristal elemental de fogo.' },
  { kind: 'brazier', name: 'Braseiro Vulcânico', biome: 'fire', category: 'Luz / Cristal / Altar', blocks: true, note: 'Tocha de acampamento da Cratera.' },
  { kind: 'coral_tree', name: 'Palmeira / Coqueiro Costeiro', biome: 'water', category: 'Árvore / Vegetação', blocks: true, note: 'Palmeira tropical da praia da Lagoa Abissal.' },
  { kind: 'sea_anemone', name: 'Rochas Costeiras & Junco', biome: 'water', category: 'Árvore / Vegetação', blocks: false, note: 'Vegetação praiana e conchas passáveis.' },
  { kind: 'abyss_crystal', name: 'Cristal Abissal', biome: 'water', category: 'Luz / Cristal / Altar', blocks: true, note: 'Cristal aquático turquesa.' },
  { kind: 'water_lantern', name: 'Lanterna Marítima', biome: 'water', category: 'Luz / Cristal / Altar', blocks: true, note: 'Farol do acampamento costeiro.' },
  { kind: 'pine_snow', name: 'Pinheiro Nevado', biome: 'ice', category: 'Árvore / Vegetação', blocks: true, note: 'Árvore coberta de neve no Pico Glacial.' },
  { kind: 'snow_boulder', name: 'Pedregulho Congelado', biome: 'ice', category: 'Rocha / Ruína', blocks: true, note: 'Rocha coberta de gelo.' },
  { kind: 'ice_crystal', name: 'Cristal de Gelo', biome: 'ice', category: 'Luz / Cristal / Altar', blocks: true, note: 'Monólito glacial translúcido.' },
  { kind: 'frost_brazier', name: 'Braseiro Gélido', biome: 'ice', category: 'Luz / Cristal / Altar', blocks: true, note: 'Chama azul do acampamento do Gelo.' },
  { kind: 'sky_tree', name: 'Árvore Celeste', biome: 'air', category: 'Árvore / Vegetação', blocks: true, note: 'Árvore etérea de copa luminosa do Santuário.' },
  { kind: 'storm_obelisk', name: 'Obelisco da Tempestade', biome: 'air', category: 'Rocha / Ruína', blocks: true, note: 'Obelisco rúnico das nuvens.' },
  { kind: 'celestial_brazier', name: 'Braseiro Celeste', biome: 'air', category: 'Luz / Cristal / Altar', blocks: true, note: 'Pira dourada do Santuário das Nuvens.' },
  { kind: 'fracture_altar', name: 'Altar da Fratura', biome: 'air', category: 'Luz / Cristal / Altar', blocks: true, note: 'Santuário central onde o Grande Cristal se partiu.' },
];

const RARITY_LABELS: Record<ItemRarity, string> = {
  common: 'Comum',
  uncommon: 'Incomum',
  rare: 'Raro',
  epic: 'Épico',
  legendary: 'Lendário',
};

const CATEGORY_LABELS: Record<ItemCategory, string> = {
  consumable: 'Poção / Suprimento',
  weapon: 'Arma',
  armor: 'Peitoral',
  helm: 'Elmo / Cabeça',
  boots: 'Botas',
  cloak: 'Capa',
  accessory: 'Acessório',
};

const DEMO_GEAR_SETS: Record<string, { label: string; eqFor: (cls: ClassId) => EquipmentState }> = {
  starter: {
    label: 'Inicial (Nv. 1)',
    eqFor: (cls) => ({
      weapon:
        cls === 'warrior'
          ? 'iron_sword'
          : cls === 'mage'
            ? 'oak_staff'
            : cls === 'archer'
              ? 'hunter_bow'
              : cls === 'assassin'
                ? 'shadow_daggers'
                : 'sun_scepter',
      helm: null,
      armor: null,
      boots: null,
      cloak: null,
      accessory: null,
    }),
  },
  rare: {
    label: 'Raro (Nv. 20)',
    eqFor: (cls) => ({
      weapon: `w_t20_${cls}_rare`,
      armor: 'g_t20_armor_rare',
      helm: 'g_t20_helm_rare',
      cloak: 'g_t20_cloak_rare',
      boots: 'g_t20_boots_rare',
      accessory: 'g_t20_accessory_rare',
    }),
  },
  epic: {
    label: 'Épico (Nv. 55)',
    eqFor: (cls) => ({
      weapon:
        cls === 'warrior'
          ? 'epic_warrior_blade'
          : cls === 'mage'
            ? 'epic_mage_staff'
            : cls === 'archer'
              ? 'epic_archer_bow'
              : cls === 'assassin'
                ? 'epic_assassin_daggers'
                : 'epic_healer_scepter',
      armor: 'epic_armor',
      helm: 'epic_helm',
      cloak: 'epic_cloak',
      boots: 'epic_boots',
      accessory: 'epic_accessory',
    }),
  },
  legendary: {
    label: 'Lendário (Nv. 60)',
    eqFor: (cls) => ({
      weapon:
        cls === 'warrior'
          ? 'legendary_warrior_blade'
          : cls === 'mage'
            ? 'legendary_mage_staff'
            : cls === 'archer'
              ? 'legendary_archer_bow'
              : cls === 'assassin'
                ? 'legendary_assassin_daggers'
                : 'legendary_healer_scepter',
      armor: 'legendary_armor',
      helm: 'legendary_helm',
      cloak: 'legendary_cloak',
      boots: 'legendary_boots',
      accessory: 'legendary_accessory',
    }),
  },
  heroic_forest: {
    label: '🌿 Heroico: Floresta',
    eqFor: (cls) => ({
      weapon: `heroic_nul_${cls}`,
      helm: 'heroic_forest_helm',
      armor: 'heroic_forest_armor',
      boots: 'heroic_forest_boots',
      cloak: 'heroic_forest_cloak',
      accessory: 'heroic_forest_accessory',
    }),
  },
  heroic_fire: {
    label: '🔥 Heroico: Fogo',
    eqFor: (cls) => ({
      weapon: `heroic_nul_${cls}`,
      helm: 'heroic_fire_helm',
      armor: 'heroic_fire_armor',
      boots: 'heroic_fire_boots',
      cloak: 'heroic_fire_cloak',
      accessory: 'heroic_fire_accessory',
    }),
  },
  heroic_water: {
    label: '💧 Heroico: Água',
    eqFor: (cls) => ({
      weapon: `heroic_nul_${cls}`,
      helm: 'heroic_water_helm',
      armor: 'heroic_water_armor',
      boots: 'heroic_water_boots',
      cloak: 'heroic_water_cloak',
      accessory: 'heroic_water_accessory',
    }),
  },
  heroic_ice: {
    label: '❄️ Heroico: Gelo',
    eqFor: (cls) => ({
      weapon: `heroic_nul_${cls}`,
      helm: 'heroic_ice_helm',
      armor: 'heroic_ice_armor',
      boots: 'heroic_ice_boots',
      cloak: 'heroic_ice_cloak',
      accessory: 'heroic_ice_accessory',
    }),
  },
  heroic_air: {
    label: '🌪️ Heroico: Ar',
    eqFor: (cls) => ({
      weapon: `heroic_nul_${cls}`,
      helm: 'heroic_air_helm',
      armor: 'heroic_air_armor',
      boots: 'heroic_air_boots',
      cloak: 'heroic_air_cloak',
      accessory: 'heroic_air_accessory',
    }),
  },
};

const imageCache = new Map<string, HTMLImageElement>();

function getLoadedImage(url: string, onLoad?: () => void): HTMLImageElement {
  const existing = imageCache.get(url);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  if (onLoad) img.onload = onLoad;
  img.src = url;
  imageCache.set(url, img);
  return img;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

class SpritesAtlasApp {
  private root: HTMLElement;
  private section: AtlasSection = 'overview';
  private searchQuery = '';
  private playing = true;
  private heroGender: Gender = 'male';
  private heroGearPreset: keyof typeof DEMO_GEAR_SETS = 'starter';
  private monsterBiomeFilter: 'all' | BiomeType | 'boss' = 'all';
  private tileBiomeFilter: 'all' | BiomeType = 'all';
  private propBiomeFilter: 'all' | BiomeType = 'all';
  private itemCategoryFilter: 'all' | ItemCategory = 'all';
  private itemRarityFilter: 'all' | ItemRarity = 'all';
  private itemHeroicOnly = false;
  private heroicPreviewClass: ClassId = 'warrior';
  private lightbox: LightboxState | null = null;

  private liveAnims: LiveAnimCanvas[] = [];
  private heroPreviewCanvases: Array<{ canvas: HTMLCanvasElement; classId: ClassId; gearPreset?: keyof typeof DEMO_GEAR_SETS }> = [];
  private animTime = 0;
  private lastRaf = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    preloadClassSpriteSheets();
    preloadMonsterSpriteSheets();
    preloadNpcSpriteSheets();

    onSpriteSheetReady(() => this.drawHeroLivePreviews());
    onMonsterSpriteSheetReady(() => {});

    this.render();
    this.startLoop();
  }

  private startLoop(): void {
    const tick = (now: number): void => {
      const dt = this.lastRaf ? Math.min(0.1, (now - this.lastRaf) / 1000) : 0.016;
      this.lastRaf = now;
      if (this.playing) {
        this.animTime += dt;
        this.drawAllLiveAnimations();
        this.drawHeroLivePreviews();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private drawHeroLivePreviews(): void {
    const step = Math.floor(this.animTime * 8);
    for (const entry of this.heroPreviewCanvases) {
      const presetKey = entry.gearPreset ?? this.heroGearPreset;
      const eq = DEMO_GEAR_SETS[presetKey].eqFor(entry.classId);
      renderHeroPreview(entry.canvas, entry.classId, this.heroGender, step, 2.2, eq);
    }
  }

  private drawAllLiveAnimations(): void {
    for (const anim of this.liveAnims) {
      const img = getLoadedImage(anim.url);
      if (!img.complete || img.naturalWidth === 0) continue;
      const ctx = anim.canvas.getContext('2d');
      if (!ctx) continue;

      const frameIdx = Math.floor(this.animTime * anim.fps) % anim.frames;
      const sx = frameIdx * anim.frameWidth + (anim.crop?.x ?? 0);
      const sy = anim.crop?.y ?? 0;
      const sw = anim.crop?.w ?? anim.frameWidth;
      const sh = anim.crop?.h ?? anim.frameHeight;

      ctx.clearRect(0, 0, anim.canvas.width, anim.canvas.height);
      ctx.imageSmoothingEnabled = false;

      const scale = Math.min(anim.canvas.width / sw, anim.canvas.height / sh);
      const dw = Math.round(sw * scale);
      const dh = Math.round(sh * scale);
      const dx = Math.round((anim.canvas.width - dw) / 2);
      const dy = Math.round((anim.canvas.height - dh) / 2);
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    }
  }

  private getAllNpcs(): Array<NpcDef & { mapName: string; biome: BiomeType }> {
    const list: Array<NpcDef & { mapName: string; biome: BiomeType }> = [];
    for (const map of ALL_MAPS) {
      for (const npc of map.npcs) {
        list.push({ ...npc, mapName: map.name, biome: map.biome });
      }
    }
    return list;
  }

  private getStatsCounts() {
    const heroClasses = CLASS_LIST.length;
    const heroSheets = CLASS_LIST.reduce((acc, c) => {
      const cfg = CLASS_SPRITE_SHEETS[c.id];
      return acc + (cfg ? Object.keys(cfg.animations).length : 0);
    }, 0);
    const heroFrames = CLASS_LIST.reduce((acc, c) => {
      const cfg = CLASS_SPRITE_SHEETS[c.id];
      if (!cfg) return acc;
      return acc + Object.values(cfg.animations).reduce((s, a) => s + (a?.frames ?? 0), 0);
    }, 0);

    const monsterList = Object.values(MONSTERS);
    const monsterSheets = monsterList.length * 5;
    const monsterFrames = monsterList.length * (6 + 6 + 6 + 4 + 6);
    const npcs = this.getAllNpcs();
    const npcFrames = npcs.length * 4;
    const items = Object.values(ITEMS);

    return {
      heroClasses,
      heroSheets,
      heroFrames,
      monsters: monsterList.length,
      monsterSheets,
      monsterFrames,
      npcs: npcs.length,
      npcFrames,
      maps: ALL_MAPS.length,
      tiles: TILE_CATALOG.length,
      props: PROP_CATALOG.length + 4, // +4 chest states
      items: items.length,
    };
  }

  private matchesSearch(text: string): boolean {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return true;
    return text.toLowerCase().includes(q);
  }

  private render(): void {
    this.liveAnims = [];
    this.heroPreviewCanvases = [];
    const counts = this.getStatsCounts();

    const navItems: Array<{ id: AtlasSection; icon: string; label: string; badge: string }> = [
      { id: 'overview', icon: '📊', label: 'Visão Geral', badge: 'Tudo' },
      { id: 'heroes', icon: '⚔️', label: 'Heróis & Classes', badge: `${counts.heroClasses}×9` },
      { id: 'monsters', icon: '👾', label: 'Monstros & Chefes', badge: `${counts.monsters}×5` },
      { id: 'npcs', icon: '🧙', label: 'NPCs', badge: `${counts.npcs}` },
      { id: 'maps', icon: '🗺️', label: 'Mapas & Locais', badge: `${counts.maps}` },
      { id: 'tiles', icon: '🧱', label: 'Terrenos / Tiles', badge: `${counts.tiles}` },
      { id: 'props', icon: '🌲', label: 'Árvores, Cenário & Baús', badge: `${counts.props}` },
      { id: 'heroic', icon: '🔥', label: 'Sets Heroicos (PNG)', badge: '30' },
      { id: 'items', icon: '🎒', label: 'Itens & Equipamentos', badge: `${counts.items}` },
    ];

    let bodyHtml = '';
    if (this.section === 'overview') bodyHtml = this.renderOverview(counts);
    else if (this.section === 'heroes') bodyHtml = this.renderHeroesSection();
    else if (this.section === 'monsters') bodyHtml = this.renderMonstersSection();
    else if (this.section === 'npcs') bodyHtml = this.renderNpcsSection();
    else if (this.section === 'maps') bodyHtml = this.renderMapsSection();
    else if (this.section === 'tiles') bodyHtml = this.renderTilesSection();
    else if (this.section === 'props') bodyHtml = this.renderPropsSection();
    else if (this.section === 'heroic') bodyHtml = this.renderHeroicSetsSection();
    else if (this.section === 'items') bodyHtml = this.renderItemsSection();

    this.root.innerHTML = `
      <div class="atlas-shell">
        <aside class="atlas-sidebar">
          <div class="atlas-brand">
            <h1>AETHELGARD</h1>
            <p>Atlas Interativo de Sprites & Assets</p>
          </div>
          <nav class="atlas-nav">
            ${navItems
              .map(
                (n) => `
                <button class="nav-btn ${this.section === n.id ? 'active' : ''}" data-nav="${n.id}">
                  <span>${n.icon} ${n.label}</span>
                  <span class="nav-count">${n.badge}</span>
                </button>`
              )
              .join('')}
          </nav>
          <div class="sidebar-footer">
            <div style="font-size:0.7rem;color:var(--text-muted);line-height:1.45;">
              Renderizado ao vivo direto da engine do jogo (spritesheets PNG + canvas pixel art).
              Clique em qualquer spritesheet para abrir o <strong>Inspetor Quadro a Quadro</strong>.
            </div>
            <a class="back-game-link" href="/">⚔️ Voltar para o Jogo</a>
          </div>
        </aside>

        <main class="atlas-main">
          <header class="atlas-topbar">
            <input
              id="atlas-search"
              class="search-input"
              type="search"
              placeholder="Buscar sprite, classe, monstro, terreno, árvore, item..."
              value="${escapeHtml(this.searchQuery)}"
            />
            <div class="toolbar-controls">
              <button class="ctrl-btn ${this.playing ? 'active' : ''}" id="btn-toggle-play">
                ${this.playing ? '⏸ Pausar Animações' : '▶ Reproduzir Animações'}
              </button>
            </div>
          </header>

          <div class="atlas-content">
            ${bodyHtml}
          </div>
        </main>
      </div>
      ${this.lightbox ? this.renderLightboxHtml(this.lightbox) : ''}
    `;

    this.wireEvents();
    this.mountDynamicCanvases();
  }

  private renderOverview(counts: ReturnType<SpritesAtlasApp['getStatsCounts']>): string {
    const totalPngSheets = counts.heroSheets + counts.monsterSheets + counts.npcs;
    const totalFrames = counts.heroFrames + counts.monsterFrames + counts.npcFrames;

    return `
      <div class="section-head">
        <div>
          <h2>📊 Inventário Completo de Sprites do Jogo</h2>
          <p>Visão consolidada de todos os spritesheets PNG, animações, terrenos, cenários, mapas e itens de Aethelgard.</p>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Spritesheets PNG</div>
          <div class="kpi-value">${totalPngSheets}</div>
          <div class="kpi-sub">${totalFrames} quadros animados totais</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Heróis / Classes</div>
          <div class="kpi-value">${counts.heroClasses}</div>
          <div class="kpi-sub">9 folhas / 87 quadros cada (112×96)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Monstros & Chefes</div>
          <div class="kpi-value">${counts.monsters}</div>
          <div class="kpi-sub">5 folhas / 28 quadros cada</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">NPCs Animados</div>
          <div class="kpi-value">${counts.npcs}</div>
          <div class="kpi-sub">4 quadros idle cada (48×48)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Mapas / Biomas</div>
          <div class="kpi-value">${counts.maps}</div>
          <div class="kpi-sub">5 Biomas + Fenda Infinita</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Terrenos & Cenário</div>
          <div class="kpi-value">${counts.tiles + counts.props}</div>
          <div class="kpi-sub">${counts.tiles} tiles + ${counts.props} objetos/baús</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Sprites Heroicos PNG</div>
          <div class="kpi-value">30</div>
          <div class="kpi-sub">5 Sets de Bioma (25) + 5 Armas Nulívoro</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Itens & Equipamentos</div>
          <div class="kpi-value">${counts.items}</div>
          <div class="kpi-sub">5 raridades · Pilha ${MAX_ITEM_STACK}×</div>
        </div>
      </div>

      <div class="entity-block">
        <h3 class="entity-title">🗂️ Guia Rápido — Quantas Sprites Cada Categoria Possui</h3>
        <div class="cards-grid wide">
          <div class="asset-card">
            <div class="asset-name">⚔️ Classes Jogáveis (5 classes)</div>
            <div class="asset-code">9 arquivos PNG × 5 = 45 folhas (435 quadros)</div>
            <div class="asset-desc">
              Cada classe (<strong>Guerreiro, Mago, Arqueiro, Assassino, Curandeiro</strong>) tem exatamente <strong>9 animações</strong>:
              <code>idle</code> (14f), <code>walk</code> (8f), <code>run</code> (8f), <code>attack1</code> (8f), <code>attack2</code> (9f), <code>attack3</code> (11f), <code>block</code> (6f), <code>hurt</code> (8f), <code>death</code> (15f) — total de <strong>87 quadros por classe</strong> em <code>112×96</code>, mais sobreposição <strong>Masculino/Feminino</strong> e recolorização em tempo real para <strong>6 slots de equipamento</strong>.
            </div>
            <button class="ctrl-btn active" data-nav="heroes">Abrir Galeria de Heróis →</button>
          </div>
          <div class="asset-card">
            <div class="asset-name">👾 Monstros & Chefes (21 espécies)</div>
            <div class="asset-code">5 arquivos PNG × 21 = 105 folhas (588 quadros)</div>
            <div class="asset-desc">
              15 criaturas comuns/colossos (<code>48×48</code> e <code>64×64</code>) + 5 Chefes Guardiões + Chefe Final Nulívoro (<code>80×80</code>). Cada espécie possui <strong>5 animações</strong> (<code>idle</code> 6f, <code>walk</code> 6f, <code>attack</code> 6f, <code>hurt</code> 4f, <code>death</code> 6f = <strong>28 quadros</strong>).
            </div>
            <button class="ctrl-btn active" data-nav="monsters">Abrir Galeria de Monstros →</button>
          </div>
          <div class="asset-card">
            <div class="asset-name">🧙 NPCs dos 5 Biomas (10 NPCs)</div>
            <div class="asset-code">1 arquivo PNG × 10 = 10 folhas (40 quadros)</div>
            <div class="asset-desc">
              5 Guardiões de Missão + 5 Mercadores regionais em spritesheets <code>48×48</code> (4 quadros <code>idle.png</code>) estilo pixel art Variação B.
            </div>
            <button class="ctrl-btn active" data-nav="npcs">Abrir Galeria de NPCs →</button>
          </div>
          <div class="asset-card">
            <div class="asset-name">🧱 Terrenos, Árvores, Baús & Mapas</div>
            <div class="asset-code">${counts.tiles} Tiles · 24 Props · 4 Baús · 6 Mapas</div>
            <div class="asset-desc">
              Todos os pisos isométricos <code>64×32</code> (com 2 variações de textura), todas as árvores, cristais, fogueiras, portais, altares, baús (madeira e rúnico, fechados e abertos) e os 6 mapas completos.
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="ctrl-btn active" data-nav="maps">Mapas →</button>
              <button class="ctrl-btn active" data-nav="tiles">Terrenos →</button>
              <button class="ctrl-btn active" data-nav="props">Árvores & Baús →</button>
            </div>
          </div>
          <div class="asset-card">
            <div class="asset-name">🔥 Sets & Armas Heroicas (30 PNGs exclusivos)</div>
            <div class="asset-code">5 Sets Completos de Bioma (25) + 5 Armas de Nulívoro (Nv. 100)</div>
            <div class="asset-desc">
              Cada Chefe Guardião Heroico (<strong>Nv. 80</strong>) dropa um <strong>set completo de 5 peças</strong> (Cabeça, Peitoral, Botas, Capa e Acessório) com arte pixel art <code>32×32</code> exclusiva e trade-offs estilo WoW; <strong>Nulívoro Heroico (Nv. 100)</strong> dropa as <strong>5 Armas Lendárias exclusivas por classe</strong>.
            </div>
            <button class="ctrl-btn active" data-nav="heroic">Abrir Galeria Heroica →</button>
          </div>
          <div class="asset-card">
            <div class="asset-name">🎒 Itens, Poções & Equipamentos</div>
            <div class="asset-code">${counts.items} itens catalogados</div>
            <div class="asset-desc">
              Armas de classe, peitorais, elmos, botas, capas, acessórios e poções de Vida/Mana (empilháveis até <code>${MAX_ITEM_STACK}×</code>), das raridades Comum até Lendário com paleta visual aplicada no herói.
            </div>
            <button class="ctrl-btn active" data-nav="items">Abrir Catálogo de Itens →</button>
          </div>
        </div>
      </div>

      ${this.renderHeroesPreviewStrip()}
    `;
  }

  private renderHeroesPreviewStrip(): string {
    return `
      <div class="entity-block">
        <div class="entity-header">
          <div>
            <h3 class="entity-title">⚔️ Prévia Rápida das 5 Classes</h3>
            <div class="entity-meta">Alternância ao vivo entre Masculino/Feminino e pacotes de equipamentos equipados.</div>
          </div>
          <div class="filter-pills">
            <button class="ctrl-btn ${this.heroGender === 'male' ? 'active' : ''}" data-hero-gender="male">♂ Masculino</button>
            <button class="ctrl-btn ${this.heroGender === 'female' ? 'active' : ''}" data-hero-gender="female">♀ Feminino</button>
            ${Object.entries(DEMO_GEAR_SETS)
              .map(
                ([k, v]) =>
                  `<button class="ctrl-btn ${this.heroGearPreset === k ? 'active' : ''}" data-hero-gear="${k}">${v.label}</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="cards-grid">
          ${CLASS_LIST.map((cls) => {
            const cfg = CLASS_SPRITE_SHEETS[cls.id];
            const totalFrames = cfg
              ? Object.values(cfg.animations).reduce((s, a) => s + (a?.frames ?? 0), 0)
              : 0;
            return `
              <div class="asset-card" style="text-align:center;">
                <div class="asset-stage checker-stage" style="min-height:122px;">
                  <canvas data-hero-preview="${cls.id}" width="112" height="120"></canvas>
                </div>
                <div class="asset-name" style="color:${cls.primaryColor};">${cls.name}</div>
                <div class="asset-code">9 folhas · ${totalFrames} quadros</div>
                <div class="asset-desc">${cls.title}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  private renderHeroesSection(): string {
    const filteredClasses = CLASS_LIST.filter((cls) =>
      this.matchesSearch(`${cls.name} ${cls.id} ${cls.title} ${cls.description}`)
    );

    return `
      <div class="section-head">
        <div>
          <h2>⚔️ Heróis & Classes — Todos os Spritesheets & Variações</h2>
          <p>Cada classe possui <strong>9 spritesheets PNG (87 quadros totais, 112×96 px/quadro)</strong>, variação <strong>♂/♀</strong> e recolorização dinâmica de equipamentos. Clique em qualquer animação para ver quadro a quadro.</p>
        </div>
        <div class="filter-pills">
          <button class="ctrl-btn ${this.heroGender === 'male' ? 'active' : ''}" data-hero-gender="male">♂ Masculino</button>
          <button class="ctrl-btn ${this.heroGender === 'female' ? 'active' : ''}" data-hero-gender="female">♀ Feminino</button>
          ${Object.entries(DEMO_GEAR_SETS)
            .map(
              ([k, v]) =>
                `<button class="ctrl-btn ${this.heroGearPreset === k ? 'active' : ''}" data-hero-gear="${k}">${v.label}</button>`
            )
            .join('')}
        </div>
      </div>

      ${filteredClasses
        .map((cls) => {
          const cfg = CLASS_SPRITE_SHEETS[cls.id];
          if (!cfg) return '';
          const animEntries = HERO_ANIM_ORDER.filter((k) => Boolean(cfg.animations[k])).map((k) => ({
            key: k,
            def: cfg.animations[k]!,
          }));
          const totalFrames = animEntries.reduce((s, e) => s + e.def.frames, 0);

          return `
            <section class="entity-block">
              <div class="entity-header">
                <div class="entity-hero-row">
                  <div class="entity-live-box checker-stage">
                    <canvas data-hero-preview="${cls.id}" width="108" height="108"></canvas>
                  </div>
                  <div>
                    <h3 class="entity-title" style="color:${cls.primaryColor};">${cls.name} — ${cls.title}</h3>
                    <div class="entity-meta">${cls.description}</div>
                    <div class="badge-row">
                      <span class="pill pill-gold">${animEntries.length} folhas PNG</span>
                      <span class="pill pill-cyan">${totalFrames} quadros totais</span>
                      <span class="pill">${cfg.frameWidth}×${cfg.frameHeight} px/quadro</span>
                      <span class="pill pill-green">Pasta: ${cfg.basePath}/</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="anim-grid">
                ${animEntries
                  .map(({ key, def }) => {
                    const url = `${cfg.basePath}/${def.file}?v=4`;
                    const lbPayload = encodeURIComponent(
                      JSON.stringify({
                        title: `${cls.name} — ${HERO_ANIM_LABELS[key]}`,
                        subtitle: `${def.file} · ${def.frames} quadros · ${def.fps} FPS · ${cfg.frameWidth}×${cfg.frameHeight}px`,
                        fileUrl: url,
                        frameWidth: cfg.frameWidth,
                        frameHeight: cfg.frameHeight,
                        frames: def.frames,
                        fps: def.fps,
                        crop: cfg.previewCrop,
                      } satisfies LightboxState)
                    );
                    return `
                      <div class="anim-card" data-open-lightbox="${lbPayload}">
                        <div class="anim-card-top">
                          <span class="anim-card-title">${HERO_ANIM_LABELS[key]}</span>
                          <span class="anim-card-specs">${def.frames} quadros · ${def.fps} FPS</span>
                        </div>
                        <div class="anim-preview-row">
                          <div class="anim-mini-canvas-wrap checker-stage">
                            <canvas
                              width="64"
                              height="64"
                              data-live-anim="${url}"
                              data-fw="${cfg.frameWidth}"
                              data-fh="${cfg.frameHeight}"
                              data-frames="${def.frames}"
                              data-fps="${def.fps}"
                              data-cx="${cfg.previewCrop.x}"
                              data-cy="${cfg.previewCrop.y}"
                              data-cw="${cfg.previewCrop.w}"
                              data-ch="${cfg.previewCrop.h}"
                            ></canvas>
                          </div>
                          <div class="anim-strip-wrap checker-stage">
                            <img class="anim-strip-img" src="${url}" alt="${cls.name} ${key}" loading="lazy" />
                          </div>
                        </div>
                        <div class="anim-caption">
                          <span>Arquivo: <code>${def.file}</code></span>
                          <span style="color:var(--gold);">🔍 Ver ${def.frames} quadros</span>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </section>
          `;
        })
        .join('')}
    `;
  }

  private renderMonstersSection(): string {
    const allMonsters = Object.values(MONSTERS).filter((m) => {
      if (this.monsterBiomeFilter === 'boss' && !m.isBoss) return false;
      if (this.monsterBiomeFilter !== 'all' && this.monsterBiomeFilter !== 'boss' && m.biome !== this.monsterBiomeFilter) {
        return false;
      }
      return this.matchesSearch(`${m.name} ${m.id} ${m.title} ${m.biome} ${m.description}`);
    });

    const filters: Array<{ id: 'all' | BiomeType | 'boss'; label: string }> = [
      { id: 'all', label: 'Todos (21)' },
      { id: 'forest', label: '🌿 Floresta' },
      { id: 'fire', label: '🔥 Fogo' },
      { id: 'water', label: '💧 Água' },
      { id: 'ice', label: '❄️ Gelo' },
      { id: 'air', label: '🌪️ Ar' },
      { id: 'boss', label: '👑 Chefes (6)' },
    ];

    return `
      <div class="section-head">
        <div>
          <h2>👾 Monstros & Chefes — ${allMonsters.length} Espécies (${allMonsters.length * 5} Spritesheets)</h2>
          <p>Todos em pixel art <strong>Variação B</strong> (paleta hue-shifted + textura orgânica). Cada criatura tem <strong>5 animações (28 quadros)</strong>: Idle, Walk, Attack, Hurt e Death.</p>
        </div>
        <div class="filter-pills">
          ${filters
            .map(
              (f) =>
                `<button class="ctrl-btn ${this.monsterBiomeFilter === f.id ? 'active' : ''}" data-monster-filter="${f.id}">${f.label}</button>`
            )
            .join('')}
        </div>
      </div>

      ${allMonsters
        .map((m) => {
          const cfg = MONSTER_SPRITE_SHEETS[m.id as MonsterSpecies];
          if (!cfg) return '';
          const totalFrames = MONSTER_ANIM_ORDER.reduce((s, k) => s + cfg.animations[k].frames, 0);
          const idleUrl = `${cfg.basePath}/${cfg.animations.idle.file}?v=2`;

          return `
            <section class="entity-block">
              <div class="entity-header">
                <div class="entity-hero-row">
                  <div class="entity-live-box checker-stage">
                    <canvas
                      width="104"
                      height="104"
                      data-live-anim="${idleUrl}"
                      data-fw="${cfg.frameWidth}"
                      data-fh="${cfg.frameHeight}"
                      data-frames="${cfg.animations.idle.frames}"
                      data-fps="${cfg.animations.idle.fps}"
                      data-cx="${cfg.previewCrop.x}"
                      data-cy="${cfg.previewCrop.y}"
                      data-cw="${cfg.previewCrop.w}"
                      data-ch="${cfg.previewCrop.h}"
                    ></canvas>
                  </div>
                  <div>
                    <h3 class="entity-title">
                      ${m.isFinalBoss ? '⚡ ' : m.isBoss ? '👑 ' : ''}${m.name} <span style="font-size:0.86rem;color:var(--text-muted);font-weight:500;">— ${m.title}</span>
                    </h3>
                    <div class="entity-meta">${m.description}</div>
                    <div class="badge-row">
                      <span class="pill pill-gold">Nv. ${m.level}</span>
                      <span class="pill">${BIOME_LABELS[m.biome]}</span>
                      <span class="pill pill-cyan">5 folhas · ${totalFrames} quadros (${cfg.frameWidth}×${cfg.frameHeight})</span>
                      <span class="pill">HP ${m.maxHp} · ATK ${m.atk} · DEF ${m.def}</span>
                      <span class="pill">Respawn ${m.respawnSeconds}s</span>
                      ${m.isBoss ? `<span class="pill pill-red">Chefe</span>` : ''}
                      ${cfg.isFlying ? `<span class="pill pill-purple">Voador</span>` : ''}
                    </div>
                  </div>
                </div>
              </div>

              <div class="anim-grid">
                ${MONSTER_ANIM_ORDER.map((key) => {
                  const def = cfg.animations[key];
                  const url = `${cfg.basePath}/${def.file}?v=2`;
                  const lbPayload = encodeURIComponent(
                    JSON.stringify({
                      title: `${m.name} — ${MONSTER_ANIM_LABELS[key]}`,
                      subtitle: `${def.file} · ${def.frames} quadros · ${def.fps} FPS · ${cfg.frameWidth}×${cfg.frameHeight}px`,
                      fileUrl: url,
                      frameWidth: cfg.frameWidth,
                      frameHeight: cfg.frameHeight,
                      frames: def.frames,
                      fps: def.fps,
                      crop: cfg.previewCrop,
                    } satisfies LightboxState)
                  );
                  return `
                    <div class="anim-card" data-open-lightbox="${lbPayload}">
                      <div class="anim-card-top">
                        <span class="anim-card-title">${MONSTER_ANIM_LABELS[key]}</span>
                        <span class="anim-card-specs">${def.frames} quadros · ${def.fps} FPS</span>
                      </div>
                      <div class="anim-preview-row">
                        <div class="anim-mini-canvas-wrap checker-stage">
                          <canvas
                            width="64"
                            height="64"
                            data-live-anim="${url}"
                            data-fw="${cfg.frameWidth}"
                            data-fh="${cfg.frameHeight}"
                            data-frames="${def.frames}"
                            data-fps="${def.fps}"
                            data-cx="${cfg.previewCrop.x}"
                            data-cy="${cfg.previewCrop.y}"
                            data-cw="${cfg.previewCrop.w}"
                            data-ch="${cfg.previewCrop.h}"
                          ></canvas>
                        </div>
                        <div class="anim-strip-wrap checker-stage">
                          <img class="anim-strip-img" src="${url}" alt="${m.name} ${key}" loading="lazy" />
                        </div>
                      </div>
                      <div class="anim-caption">
                        <span><code>${cfg.basePath}/${def.file}</code></span>
                        <span style="color:var(--gold);">🔍 Ver quadros</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </section>
          `;
        })
        .join('')}
    `;
  }

  private renderNpcsSection(): string {
    const npcs = this.getAllNpcs().filter((n) =>
      this.matchesSearch(`${n.name} ${n.title} ${n.spriteKey} ${n.mapName} ${n.role}`)
    );

    return `
      <div class="section-head">
        <div>
          <h2>🧙 NPCs do Mundo — ${npcs.length} Personagens</h2>
          <p>Todos os Guardiões de Missão e Mercadores regionais em spritesheets animados <code>48×48</code> (4 quadros <code>idle.png</code>). Clique na tira para inspecionar quadro a quadro.</p>
        </div>
      </div>

      <div class="cards-grid wide">
        ${npcs
          .map((npc) => {
            const cfg = NPC_SPRITE_SHEETS[npc.spriteKey];
            const url = `${cfg.file}?v=1`;
            const lbPayload = encodeURIComponent(
              JSON.stringify({
                title: `${npc.name} (${npc.title})`,
                subtitle: `${cfg.file} · ${cfg.frames} quadros · ${cfg.fps} FPS · ${cfg.frameWidth}×${cfg.frameHeight}px`,
                fileUrl: url,
                frameWidth: cfg.frameWidth,
                frameHeight: cfg.frameHeight,
                frames: cfg.frames,
                fps: cfg.fps,
              } satisfies LightboxState)
            );
            return `
              <div class="asset-card">
                <div class="anim-preview-row">
                  <div class="anim-mini-canvas-wrap checker-stage" style="width:76px;height:76px;">
                    <canvas
                      width="72"
                      height="72"
                      data-live-anim="${url}"
                      data-fw="${cfg.frameWidth}"
                      data-fh="${cfg.frameHeight}"
                      data-frames="${cfg.frames}"
                      data-fps="${cfg.fps}"
                    ></canvas>
                  </div>
                  <div style="min-width:0;">
                    <div class="asset-name">${npc.name}</div>
                    <div style="font-size:0.74rem;color:var(--gold);">${npc.title}</div>
                    <div class="badge-row" style="margin-top:5px;">
                      <span class="pill ${npc.role === 'merchant' ? 'pill-cyan' : 'pill-green'}">
                        ${npc.role === 'merchant' ? '🛒 Mercador' : '📜 Missões'}
                      </span>
                      <span class="pill">${npc.mapName}</span>
                    </div>
                  </div>
                </div>
                <div class="anim-strip-wrap checker-stage" style="cursor:pointer;" data-open-lightbox="${lbPayload}">
                  <img class="anim-strip-img" style="height:48px;" src="${url}" alt="${npc.name}" loading="lazy" />
                </div>
                <div class="asset-desc">"${escapeHtml(npc.greeting)}"</div>
                <div class="anim-caption">
                  <code>${cfg.file}</code>
                  <span>${cfg.frames} quadros · ${cfg.frameWidth}×${cfg.frameHeight}</span>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  private renderMapsSection(): string {
    const maps = ALL_MAPS.filter((m) =>
      this.matchesSearch(`${m.name} ${m.id} ${m.subtitle} ${m.biome}`)
    );

    return `
      <div class="section-head">
        <div>
          <h2>🗺️ Mapas & Locais — ${maps.length} Regiões de Aethelgard</h2>
          <p>Renderização ao vivo do layout real de cada mapa mostrando terrenos, água/lava/vazio, acampamento, NPCs, baús, portais e pontos de monstros.</p>
        </div>
      </div>

      <div class="map-legend">
        <span><span class="legend-dot" style="background:#fde047;"></span>NPC</span>
        <span><span class="legend-dot" style="background:#f59e0b;"></span>Baú</span>
        <span><span class="legend-dot" style="background:#c084fc;"></span>Portal</span>
        <span><span class="legend-dot" style="background:#ef4444;"></span>Spawn de Monstro/Chefe</span>
        <span><span class="legend-dot" style="background:#4ade80;"></span>Ponto de Spawn do Jogador</span>
      </div>

      <div class="cards-grid maps-grid">
        ${maps
          .map(
            (m) => `
            <div class="asset-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <div>
                  <div class="asset-name" style="color:var(--gold);font-family:'Cinzel',serif;font-size:1rem;">${m.name}</div>
                  <div class="asset-desc">${m.subtitle}</div>
                </div>
                <span class="pill pill-cyan">${m.width}×${m.height} tiles</span>
              </div>
              <div class="map-canvas-wrap checker-stage">
                <canvas data-map-preview="${m.id}" width="320" height="230"></canvas>
              </div>
              <div class="badge-row">
                <span class="pill">${BIOME_LABELS[m.biome]}</span>
                <span class="pill">🧙 ${m.npcs.length} NPCs</span>
                <span class="pill">📦 ${m.chests.length} Baús</span>
                <span class="pill">👾 ${m.monsterSpawns.length} Spawns</span>
                <span class="pill">🌀 ${m.portals.length} Portais</span>
              </div>
              <div class="asset-code">ID: ${m.id} · Acampamento: (${m.campCenterX}, ${m.campCenterY})</div>
            </div>
          `
          )
          .join('')}
      </div>
    `;
  }

  private renderTilesSection(): string {
    const tiles = TILE_CATALOG.filter((t) => {
      if (this.tileBiomeFilter !== 'all' && t.biome !== this.tileBiomeFilter) return false;
      return this.matchesSearch(`${t.name} ${t.type} ${t.biome} ${t.note}`);
    });

    const filters: Array<{ id: 'all' | BiomeType; label: string }> = [
      { id: 'all', label: `Todos (${TILE_CATALOG.length})` },
      { id: 'forest', label: '🌿 Floresta' },
      { id: 'fire', label: '🔥 Fogo' },
      { id: 'water', label: '💧 Água' },
      { id: 'ice', label: '❄️ Gelo' },
      { id: 'air', label: '🌪️ Ar' },
      { id: 'rift', label: '🌀 Fenda' },
    ];

    return `
      <div class="section-head">
        <div>
          <h2>🧱 Terrenos / Tiles Isométricos — ${tiles.length} Tipos</h2>
          <p>Renderizados diretamente de <code>getTileSprite(type, variant)</code> em projeção isométrica <code>64×32</code> (mostrando variação 0 e variação 1 lado a lado).</p>
        </div>
        <div class="filter-pills">
          ${filters
            .map(
              (f) =>
                `<button class="ctrl-btn ${this.tileBiomeFilter === f.id ? 'active' : ''}" data-tile-filter="${f.id}">${f.label}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="cards-grid">
        ${tiles
          .map(
            (t) => `
            <div class="asset-card">
              <div class="asset-stage checker-stage">
                <canvas data-tile-sprite="${t.type}" data-variant="0" width="76" height="44"></canvas>
                <canvas data-tile-sprite="${t.type}" data-variant="1" width="76" height="44"></canvas>
              </div>
              <div class="asset-name">${t.name}</div>
              <div class="badge-row" style="margin-top:0;">
                <span class="pill ${t.walkable ? 'pill-green' : 'pill-red'}">${t.walkable ? '✓ Caminhável' : '✕ Bloqueado'}</span>
                <span class="pill">${t.biome}</span>
              </div>
              <div class="asset-code">${t.type}</div>
              <div class="asset-desc">${t.note}</div>
            </div>
          `
          )
          .join('')}
      </div>
    `;
  }

  private renderPropsSection(): string {
    const props = PROP_CATALOG.filter((p) => {
      if (this.propBiomeFilter !== 'all' && p.biome !== this.propBiomeFilter) return false;
      return this.matchesSearch(`${p.name} ${p.kind} ${p.biome} ${p.category} ${p.note}`);
    });

    const allChests: Array<{ tier: 'wood' | 'runic'; opened: boolean; name: string; note: string }> = [
      { tier: 'wood', opened: false, name: 'Baú de Madeira (Fechado)', note: 'Interativo · Brilho dourado no mapa.' },
      { tier: 'wood', opened: true, name: 'Baú de Madeira (Aberto / Vazio)', note: 'Não clicável · 48% opacidade + ✓ Aberto.' },
      { tier: 'runic', opened: false, name: 'Baú Rúnico (Fechado)', note: 'Interativo · Tier raro com brilho ciano.' },
      { tier: 'runic', opened: true, name: 'Baú Rúnico (Aberto / Vazio)', note: 'Não clicável · 48% opacidade + ✓ Aberto.' },
    ];
    const chests = allChests.filter((c) => this.matchesSearch(`${c.name} bau chest ${c.tier} ${c.note}`));

    const filters: Array<{ id: 'all' | BiomeType; label: string }> = [
      { id: 'all', label: `Todos (${PROP_CATALOG.length})` },
      { id: 'forest', label: '🌿 Floresta' },
      { id: 'fire', label: '🔥 Fogo' },
      { id: 'water', label: '💧 Água' },
      { id: 'ice', label: '❄️ Gelo' },
      { id: 'air', label: '🌪️ Ar' },
    ];

    return `
      <div class="section-head">
        <div>
          <h2>🌲 Árvores, Cenário, Objetos, Baús & Portais</h2>
          <p>Renderizados diretamente da engine (<code>getPropSprite</code> e <code>getChestSprite</code>) com colisão e legenda por bioma.</p>
        </div>
        <div class="filter-pills">
          ${filters
            .map(
              (f) =>
                `<button class="ctrl-btn ${this.propBiomeFilter === f.id ? 'active' : ''}" data-prop-filter="${f.id}">${f.label}</button>`
            )
            .join('')}
        </div>
      </div>

      ${
        chests.length > 0
          ? `<div class="entity-block">
               <h3 class="entity-title">📦 Baús de Tesouro (${chests.length} Variações)</h3>
               <div class="cards-grid">
                 ${chests
                   .map(
                     (c) => `
                     <div class="asset-card">
                       <div class="asset-stage checker-stage">
                         <canvas data-chest-tier="${c.tier}" data-chest-open="${c.opened ? '1' : '0'}" width="88" height="88"></canvas>
                       </div>
                       <div class="asset-name">${c.name}</div>
                       <div class="badge-row" style="margin-top:0;">
                         <span class="pill ${c.opened ? 'pill-red' : 'pill-gold'}">${c.opened ? '✓ Saqueado' : '✨ Fechado'}</span>
                         <span class="pill">${c.tier}</span>
                       </div>
                       <div class="asset-desc">${c.note}</div>
                     </div>
                   `
                   )
                   .join('')}
               </div>
             </div>`
          : ''
      }

      <div class="cards-grid">
        ${props
          .map(
            (p) => `
            <div class="asset-card">
              <div class="asset-stage checker-stage" style="min-height:112px;">
                <canvas data-prop-kind="${p.kind}" width="110" height="110"></canvas>
              </div>
              <div class="asset-name">${p.name}</div>
              <div class="badge-row" style="margin-top:0;">
                <span class="pill ${p.blocks ? 'pill-red' : 'pill-green'}">${p.blocks ? '⛔ Bloqueia' : '✓ Passável'}</span>
                <span class="pill">${p.category}</span>
              </div>
              <div class="asset-code">${p.kind} · ${p.biome}</div>
              <div class="asset-desc">${p.note}</div>
            </div>
          `
          )
          .join('')}
      </div>
    `;
  }

  private formatItemStatsHtml(it: ItemDef): string {
    const parts: string[] = [];
    const pushSigned = (val: number | undefined, label: string, fmt?: (abs: number) => string): void => {
      if (!val) return;
      const absText = fmt ? fmt(Math.abs(val)) : String(Math.abs(val));
      if (val > 0) {
        parts.push(`<span style="color:#86efac;">+${absText} ${label}</span>`);
        return;
      }
      parts.push(`<span style="color:#f87171;">-${absText} ${label}</span>`);
    };
    pushSigned(it.stats.atk, 'ATK');
    pushSigned(it.stats.matk, 'MATK');
    pushSigned(it.stats.def, 'DEF');
    pushSigned(it.stats.maxHp, 'HP');
    pushSigned(it.stats.maxMp, 'MP');
    pushSigned(it.stats.critChance, 'Crit', (abs) => `${Math.round(abs * 100)}%`);
    pushSigned(it.stats.speed, 'Vel', (abs) => abs.toFixed(2));
    if (it.stats.healHp) parts.push(`<span style="color:#86efac;">Cura ${it.stats.healHp} HP</span>`);
    if (it.stats.restoreMp) parts.push(`<span style="color:#93c5fd;">Restaura ${it.stats.restoreMp} MP</span>`);
    return parts.join(' <span style="color:#64748b;">·</span> ') || '—';
  }

  private renderHeroicSetsSection(): string {
    const setsMeta: Array<{
      id: 'forest' | 'fire' | 'water' | 'ice' | 'air';
      presetKey: keyof typeof DEMO_GEAR_SETS;
      title: string;
      boss: string;
      theme: string;
      accent: string;
    }> = [
      {
        id: 'forest',
        presetKey: 'heroic_forest',
        title: '🌿 Set Guardião de Cervórion (Floresta)',
        boss: 'Drop: Cervórion Heroico Nv. 80 (42% Épico · 14% Lendário)',
        theme: 'Identidade: Vitalidade & Defesa massivas (+HP/+DEF) · Trade-off: -ATK / -MATK',
        accent: '#4ade80',
      },
      {
        id: 'fire',
        presetKey: 'heroic_fire',
        title: '🔥 Set Chama de Pirofênix (Fogo)',
        boss: 'Drop: Pirofênix Heroica Nv. 80 (42% Épico · 14% Lendário)',
        theme: 'Identidade: Canhão de Vidro (+ATK/+MATK/+Crítico) · Trade-off: -DEF / -HP',
        accent: '#fb923c',
      },
      {
        id: 'water',
        presetKey: 'heroic_water',
        title: '💧 Set Profundezas de Leviacral (Água)',
        boss: 'Drop: Leviacral Heroico Nv. 80 (42% Épico · 14% Lendário)',
        theme: 'Identidade: Fluxo Arcano & Blindagem (+MP/+MATK/+DEF) · Trade-off: -Velocidade',
        accent: '#38bdf8',
      },
      {
        id: 'ice',
        presetKey: 'heroic_ice',
        title: '❄️ Set Bastião de Crioursa (Gelo)',
        boss: 'Drop: Crioursa Heroica Nv. 80 (42% Épico · 14% Lendário)',
        theme: 'Identidade: Fortaleza Impenetrável (+DEF/+HP máximos) · Trade-off: -Crítico / -Velocidade',
        accent: '#93c5fd',
      },
      {
        id: 'air',
        presetKey: 'heroic_air',
        title: '🌪️ Set Tempestade de Zefírion (Ar)',
        boss: 'Drop: Zefírion Heroico Nv. 80 (42% Épico · 14% Lendário)',
        theme: 'Identidade: Velocidade & Crítico Extremos (+VEL/+CRIT/+ATK-MATK) · Trade-off: -HP Máx',
        accent: '#c084fc',
      },
    ];

    const slotOrder: ItemCategory[] = ['helm', 'armor', 'boots', 'cloak', 'accessory'];
    const allItems = Object.values(ITEMS);
    const nulWeapons = allItems.filter((it) => it.heroicSet === 'nulivoro');

    const renderSpriteCard = (it: ItemDef): string => {
      const clsLabel = it.allowedClasses
        ? it.allowedClasses.map((c) => CLASSES[c]?.name ?? c).join(', ')
        : 'Todas as classes';
      const lbPayload = it.spriteUrl
        ? encodeURIComponent(
            JSON.stringify({
              title: it.name,
              subtitle: `${RARITY_LABELS[it.rarity]} · ${CATEGORY_LABELS[it.category]} · ilvl ${it.itemLevel ?? 58} · 32×32 PNG`,
              fileUrl: it.spriteUrl,
              frameWidth: 32,
              frameHeight: 32,
              frames: 1,
              fps: 1,
            } satisfies LightboxState)
          )
        : '';

      return `
        <div class="asset-card" style="border-color:${it.color}66;cursor:${lbPayload ? 'pointer' : 'default'};" ${lbPayload ? `data-open-lightbox="${lbPayload}"` : ''}>
          <div class="asset-stage checker-stage" style="min-height:92px;border-color:${it.color}55;">
            ${
              it.spriteUrl
                ? `<img src="${it.spriteUrl}" alt="${escapeHtml(it.name)}" width="64" height="64" style="width:64px;height:64px;image-rendering:pixelated;" />`
                : `<span style="font-size:2rem;">${it.icon}</span>`
            }
          </div>
          <div class="asset-name rarity-${it.rarity}">${it.name}</div>
          <div class="badge-row" style="margin-top:0;">
            <span class="pill" style="border-color:${it.color}88;color:${it.color};">${RARITY_LABELS[it.rarity]}</span>
            <span class="pill">${CATEGORY_LABELS[it.category]}</span>
            <span class="pill">ilvl ${it.itemLevel ?? 58}</span>
          </div>
          <div style="font-size:0.74rem;font-weight:700;line-height:1.45;">${this.formatItemStatsHtml(it)}</div>
          <div class="asset-desc">${it.description}</div>
          <div class="badge-row" style="margin-top:0;">
            <span class="pill">Req. Nv.${it.requiredLevel ?? 55}</span>
            <span class="pill">${clsLabel}</span>
          </div>
          <div class="asset-code">${it.spriteUrl ?? it.id}</div>
        </div>
      `;
    };

    return `
      <div class="section-head">
        <div>
          <h2>🔥 Sets & Armas Exclusivas do Modo Heroico — 30 Sprites Únicos (32×32 PNG)</h2>
          <p>Cada Chefe Guardião Heroico (Nv. 80) dropa um <strong>set completo de 5 peças</strong> (Cabeça, Peitoral, Botas, Capa e Acessório) com arte própria, e <strong>Nulívoro Heroico (Nv. 100)</strong> dropa as <strong>5 armas Lendárias exclusivas por classe</strong>. Clique em qualquer sprite para inspecionar ampliado.</p>
        </div>
        <div class="filter-pills">
          ${CLASS_LIST.map(
            (cls) => `
              <button class="ctrl-btn ${this.heroicPreviewClass === cls.id ? 'active' : ''}" data-heroic-cls="${cls.id}">
                ${cls.name}
              </button>`
          ).join('')}
        </div>
      </div>

      ${setsMeta
        .map((setInfo) => {
          const pieces = slotOrder
            .map((cat) => allItems.find((it) => it.heroicSet === setInfo.id && it.category === cat))
            .filter((it): it is ItemDef => Boolean(it))
            .filter((it) => this.matchesSearch(`${setInfo.title} ${setInfo.boss} ${it.name} ${it.id} ${it.category}`));
          if (pieces.length === 0) return '';
          return `
            <div class="entity-block" style="border-color:${setInfo.accent}44;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:12px;">
                <div>
                  <h3 class="entity-title" style="margin:0;color:${setInfo.accent};">${setInfo.title}</h3>
                  <div class="entity-meta" style="margin-top:3px;">${setInfo.boss}</div>
                  <div style="font-size:0.76rem;color:#cbd5e1;margin-top:2px;">${setInfo.theme}</div>
                </div>
                <div class="checker-stage" style="padding:6px 12px;display:flex;align-items:center;gap:10px;border-color:${setInfo.accent}55;">
                  <canvas
                    data-hero-preview="${this.heroicPreviewClass}"
                    data-hero-preset="${setInfo.presetKey}"
                    width="96"
                    height="104"
                    style="width:76px;height:82px;image-rendering:pixelated;"
                  ></canvas>
                  <div style="font-size:0.7rem;color:var(--text-muted);line-height:1.4;">
                    <strong style="color:${setInfo.accent};">${CLASSES[this.heroicPreviewClass].name}</strong><br/>
                    Vestindo set completo<br/>+ Arma Nulívoro
                  </div>
                </div>
              </div>
              <div class="cards-grid">
                ${pieces.map(renderSpriteCard).join('')}
              </div>
            </div>
          `;
        })
        .join('')}

      <div class="entity-block" style="border-color:rgba(249,115,22,0.55);">
        <div style="margin-bottom:12px;">
          <h3 class="entity-title" style="margin:0;color:#fb923c;">⚡ Armas Lendárias de Classe — Eco de Nulívoro (Nv. 100)</h3>
          <div class="entity-meta" style="margin-top:3px;">Drop exclusivo: Nulívoro Heroico Nv. 100 (25% Lendário · ilvl 72 · 5 artes únicas)</div>
        </div>
        <div class="cards-grid">
          ${nulWeapons
            .filter((it) => this.matchesSearch(`nulivoro arma lendaria ${it.name} ${it.id} ${it.description}`))
            .map(renderSpriteCard)
            .join('')}
        </div>
      </div>
    `;
  }

  private renderItemsSection(): string {
    const rarityOrder: Record<ItemRarity, number> = {
      legendary: 5,
      epic: 4,
      rare: 3,
      uncommon: 2,
      common: 1,
    };

    const items = Object.values(ITEMS)
      .filter((it) => {
        if (this.itemHeroicOnly && !it.heroicSet) return false;
        if (this.itemCategoryFilter !== 'all' && it.category !== this.itemCategoryFilter) return false;
        if (this.itemRarityFilter !== 'all' && it.rarity !== this.itemRarityFilter) return false;
        return this.matchesSearch(`${it.name} ${it.id} ${it.category} ${it.rarity} ${it.description}`);
      })
      .sort((a, b) => rarityOrder[b.rarity] - rarityOrder[a.rarity] || (b.itemLevel ?? 0) - (a.itemLevel ?? 0));

    const catFilters: Array<{ id: 'all' | ItemCategory; label: string }> = [
      { id: 'all', label: 'Todas Categorias' },
      { id: 'consumable', label: '🧪 Poções' },
      { id: 'weapon', label: '⚔️ Armas' },
      { id: 'armor', label: '🛡️ Peitorais' },
      { id: 'helm', label: '🪖 Elmos' },
      { id: 'boots', label: '🥾 Botas' },
      { id: 'cloak', label: '🧣 Capas' },
      { id: 'accessory', label: '💍 Acessórios' },
    ];

    const rarFilters: Array<{ id: 'all' | ItemRarity; label: string }> = [
      { id: 'all', label: 'Todas Raridades' },
      { id: 'common', label: 'Comum' },
      { id: 'uncommon', label: 'Incomum' },
      { id: 'rare', label: 'Raro' },
      { id: 'epic', label: 'Épico' },
      { id: 'legendary', label: 'Lendário' },
    ];

    return `
      <div class="section-head">
        <div>
          <h2>🎒 Equipamentos, Suprimentos & Itens — ${items.length} exibidos</h2>
          <p>Catálogo completo com sprites pixel art exclusivos do Heroico, raridade, nível, atributos com trade-offs e paleta visual aplicada na recolorização do herói.</p>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;">
        <div class="filter-pills">
          ${catFilters
            .map(
              (f) =>
                `<button class="ctrl-btn ${this.itemCategoryFilter === f.id ? 'active' : ''}" data-item-cat="${f.id}">${f.label}</button>`
            )
            .join('')}
        </div>
        <div class="filter-pills">
          ${rarFilters
            .map(
              (f) =>
                `<button class="ctrl-btn ${this.itemRarityFilter === f.id ? 'active' : ''}" data-item-rar="${f.id}">${f.label}</button>`
            )
            .join('')}
          <button class="ctrl-btn ${this.itemHeroicOnly ? 'active' : ''}" id="btn-item-heroic-only" style="${this.itemHeroicOnly ? 'border-color:#fb923c;color:#fed7aa;' : ''}">
            🔥 Apenas Heroicos (30)
          </button>
        </div>
      </div>

      <div class="cards-grid wide">
        ${items
          .map((it) => {
            const clsLabel = it.allowedClasses
              ? it.allowedClasses.map((c) => CLASSES[c]?.name ?? c).join(', ')
              : 'Todas';
            return `
              <div class="asset-card" style="border-color:${it.color}44;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div class="checker-stage" style="width:52px;height:52px;display:flex;align-items:center;justify-content:center;font-size:1.55rem;flex-shrink:0;border-color:${it.color}66;">
                    ${
                      it.spriteUrl
                        ? `<img src="${it.spriteUrl}" alt="${escapeHtml(it.name)}" width="42" height="42" style="width:42px;height:42px;image-rendering:pixelated;" />`
                        : it.icon
                    }
                  </div>
                  <div style="min-width:0;">
                    <div class="asset-name rarity-${it.rarity}">${it.name}</div>
                    <div style="font-size:0.7rem;color:var(--text-muted);">
                      ${RARITY_LABELS[it.rarity]} · ${CATEGORY_LABELS[it.category]} · ${it.itemLevel ? `ilvl ${it.itemLevel}` : 'Consumível'}${it.heroicSet ? ' · <span style="color:#fb923c;font-weight:700;">🔥 Heroico</span>' : ''}
                    </div>
                  </div>
                </div>
                <div style="font-size:0.76rem;font-weight:600;">${this.formatItemStatsHtml(it)}</div>
                <div class="asset-desc">${it.description}</div>
                <div class="badge-row" style="margin-top:0;">
                  <span class="pill">Nv. Req ${it.requiredLevel ?? 1}</span>
                  <span class="pill">Classe: ${clsLabel}</span>
                  <span class="pill pill-gold">🪙 ${it.value}</span>
                  ${it.stackable ? `<span class="pill pill-cyan">Pilha ${MAX_ITEM_STACK}×</span>` : ''}
                </div>
                ${
                  it.visual
                    ? `<div class="swatch-row">
                         <span>Cores no Herói:</span>
                         <span class="color-swatch" style="background:${it.visual.primary};" title="Primária ${it.visual.primary}"></span>
                         ${it.visual.secondary ? `<span class="color-swatch" style="background:${it.visual.secondary};" title="Secundária ${it.visual.secondary}"></span>` : ''}
                         ${it.visual.glow ? `<span class="color-swatch" style="background:${it.visual.glow};" title="Brilho ${it.visual.glow}"></span>` : ''}
                         ${it.visual.style ? `<code>${it.visual.style}</code>` : ''}
                       </div>`
                    : ''
                }
                <div class="asset-code">${it.spriteUrl ?? it.id}</div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  private renderLightboxHtml(lb: LightboxState): string {
    return `
      <div class="lightbox-backdrop" id="atlas-lightbox-backdrop">
        <div class="lightbox-modal">
          <div class="lightbox-header">
            <div>
              <h3 class="entity-title" style="margin:0;">${escapeHtml(lb.title)}</h3>
              <div class="entity-meta" style="margin-top:2px;">${escapeHtml(lb.subtitle)}</div>
            </div>
            <button class="ctrl-btn" id="btn-close-lightbox">✕ Fechar</button>
          </div>

          <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;">
            <div class="checker-stage" style="width:144px;height:144px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <canvas
                id="lightbox-live-canvas"
                width="132"
                height="132"
                data-live-anim="${lb.fileUrl}"
                data-fw="${lb.frameWidth}"
                data-fh="${lb.frameHeight}"
                data-frames="${lb.frames}"
                data-fps="${lb.fps}"
                ${lb.crop ? `data-cx="${lb.crop.x}" data-cy="${lb.crop.y}" data-cw="${lb.crop.w}" data-ch="${lb.crop.h}"` : ''}
              ></canvas>
            </div>
            <div style="flex:1;min-width:220px;">
              <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:6px;">
                Tira completa do spritesheet original (<code>${lb.fileUrl.split('?')[0]}</code>):
              </div>
              <div class="checker-stage" style="padding:10px;overflow-x:auto;">
                <img src="${lb.fileUrl}" style="height:88px;width:auto;display:block;" alt="${escapeHtml(lb.title)}" />
              </div>
            </div>
          </div>

          <div style="font-weight:700;font-size:0.84rem;color:var(--gold);">
            🎞️ Todos os ${lb.frames} Quadros Separados (#1 até #${lb.frames})
          </div>
          <div class="lightbox-frames-grid" id="lightbox-frames-grid">
            ${Array.from({ length: lb.frames }, (_, i) => `
              <div class="frame-cell">
                <div class="checker-stage" style="width:94px;height:94px;display:flex;align-items:center;justify-content:center;">
                  <canvas data-lb-frame="${i}" width="88" height="88"></canvas>
                </div>
                <div class="frame-label">Quadro #${i + 1}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  private mountDynamicCanvases(): void {
    // 1. Hero live preview canvases (with gender + gear recolor)
    this.root.querySelectorAll<HTMLCanvasElement>('[data-hero-preview]').forEach((canvas) => {
      const classId = canvas.dataset.heroPreview as ClassId;
      const gearPreset = canvas.dataset.heroPreset as keyof typeof DEMO_GEAR_SETS | undefined;
      this.heroPreviewCanvases.push({ canvas, classId, gearPreset });
    });
    this.drawHeroLivePreviews();

    // 2. Live animated spritesheet canvases (heroes, monsters, NPCs, lightbox)
    this.root.querySelectorAll<HTMLCanvasElement>('[data-live-anim]').forEach((canvas) => {
      const url = canvas.dataset.liveAnim!;
      const frameWidth = Number(canvas.dataset.fw);
      const frameHeight = Number(canvas.dataset.fh);
      const frames = Number(canvas.dataset.frames);
      const fps = Number(canvas.dataset.fps);
      const crop =
        canvas.dataset.cx !== undefined
          ? {
              x: Number(canvas.dataset.cx),
              y: Number(canvas.dataset.cy),
              w: Number(canvas.dataset.cw),
              h: Number(canvas.dataset.ch),
            }
          : undefined;
      getLoadedImage(url, () => this.drawAllLiveAnimations());
      this.liveAnims.push({ canvas, url, frameWidth, frameHeight, frames, fps, crop });
    });
    this.drawAllLiveAnimations();

    // 3. Lightbox individual frame slices
    if (this.lightbox) {
      const lb = this.lightbox;
      const drawSlices = (): void => {
        const img = getLoadedImage(lb.fileUrl);
        if (!img.complete || img.naturalWidth === 0) return;
        this.root.querySelectorAll<HTMLCanvasElement>('[data-lb-frame]').forEach((c) => {
          const idx = Number(c.dataset.lbFrame);
          const ctx = c.getContext('2d');
          if (!ctx) return;
          const sx = idx * lb.frameWidth + (lb.crop?.x ?? 0);
          const sy = lb.crop?.y ?? 0;
          const sw = lb.crop?.w ?? lb.frameWidth;
          const sh = lb.crop?.h ?? lb.frameHeight;
          ctx.clearRect(0, 0, c.width, c.height);
          ctx.imageSmoothingEnabled = false;
          const scale = Math.min(c.width / sw, c.height / sh);
          const dw = Math.round(sw * scale);
          const dh = Math.round(sh * scale);
          ctx.drawImage(img, sx, sy, sw, sh, Math.round((c.width - dw) / 2), Math.round((c.height - dh) / 2), dw, dh);
        });
      };
      const img = getLoadedImage(lb.fileUrl, drawSlices);
      if (img.complete && img.naturalWidth > 0) drawSlices();
    }

    // 4. Isometric tile canvases
    this.root.querySelectorAll<HTMLCanvasElement>('[data-tile-sprite]').forEach((c) => {
      const type = c.dataset.tileSprite as TileType;
      const variant = Number(c.dataset.variant ?? '0');
      const sprite = getTileSprite(type, variant);
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, c.width, c.height);
      const dx = Math.round((c.width - sprite.width) / 2);
      const dy = Math.round((c.height - sprite.height) / 2);
      ctx.drawImage(sprite, dx, dy);
    });

    // 5. Prop canvases
    this.root.querySelectorAll<HTMLCanvasElement>('[data-prop-kind]').forEach((c) => {
      const kind = c.dataset.propKind as MapProp['kind'];
      const sprite = getPropSprite(kind);
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, c.width, c.height);
      const scale = Math.min((c.width - 8) / sprite.width, (c.height - 8) / sprite.height, 2);
      const dw = Math.round(sprite.width * scale);
      const dh = Math.round(sprite.height * scale);
      ctx.drawImage(sprite, Math.round((c.width - dw) / 2), Math.round((c.height - dh) / 2), dw, dh);
    });

    // 6. Chest canvases
    this.root.querySelectorAll<HTMLCanvasElement>('[data-chest-tier]').forEach((c) => {
      const tier = c.dataset.chestTier as 'wood' | 'runic';
      const opened = c.dataset.chestOpen === '1';
      const sprite = getChestSprite(tier, opened);
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, c.width, c.height);
      if (opened) ctx.globalAlpha = 0.55;
      const scale = 2;
      const dw = sprite.width * scale;
      const dh = sprite.height * scale;
      ctx.drawImage(sprite, Math.round((c.width - dw) / 2), Math.round((c.height - dh) / 2), dw, dh);
      ctx.globalAlpha = 1;
    });

    // 7. Full Map Tactical Minimap Previews
    const tileColors = Object.fromEntries(TILE_CATALOG.map((t) => [t.type, t.mapColor])) as Record<TileType, string>;
    this.root.querySelectorAll<HTMLCanvasElement>('[data-map-preview]').forEach((c) => {
      const mapDef = ALL_MAPS.find((m) => m.id === c.dataset.mapPreview);
      if (!mapDef) return;
      this.drawMapOverview(c, mapDef, tileColors);
    });
  }

  private drawMapOverview(
    canvas: HTMLCanvasElement,
    map: MapDef,
    tileColors: Record<TileType, string>
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cell = Math.floor(Math.min(canvas.width / map.width, canvas.height / map.height));
    const offsetX = Math.floor((canvas.width - map.width * cell) / 2);
    const offsetY = Math.floor((canvas.height - map.height * cell) / 2);

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const t = map.tiles[y][x];
        ctx.fillStyle = tileColors[t] ?? '#334155';
        ctx.fillRect(offsetX + x * cell, offsetY + y * cell, cell, cell);
      }
    }

    // Subtle props dots
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (const p of map.props) {
      ctx.fillRect(
        Math.round(offsetX + p.x * cell - 1),
        Math.round(offsetY + p.y * cell - 1),
        Math.max(2, Math.floor(cell * 0.45)),
        Math.max(2, Math.floor(cell * 0.45))
      );
    }

    const drawMarker = (wx: number, wy: number, color: string, r: number): void => {
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(offsetX + wx * cell, offsetY + wy * cell, r + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(offsetX + wx * cell, offsetY + wy * cell, r, 0, Math.PI * 2);
      ctx.fill();
    };

    for (const m of map.monsterSpawns) {
      const isBoss = Boolean(MONSTERS[m.defId]?.isBoss);
      drawMarker(m.x, m.y, isBoss ? '#f43f5e' : '#ef4444', isBoss ? 4.5 : 2.8);
    }
    for (const ch of map.chests) drawMarker(ch.x, ch.y, '#f59e0b', 3.2);
    for (const p of map.portals) drawMarker(p.x, p.y, '#c084fc', 4.2);
    for (const n of map.npcs) drawMarker(n.x, n.y, '#fde047', 3.6);
    drawMarker(map.spawnX, map.spawnY, '#4ade80', 3.6);
  }

  private wireEvents(): void {
    this.root.querySelectorAll<HTMLElement>('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.section = btn.dataset.nav as AtlasSection;
        this.render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    const searchEl = this.root.querySelector<HTMLInputElement>('#atlas-search');
    searchEl?.addEventListener('input', () => {
      const pos = searchEl.selectionStart ?? searchEl.value.length;
      this.searchQuery = searchEl.value;
      this.render();
      const refreshed = this.root.querySelector<HTMLInputElement>('#atlas-search');
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(pos, pos);
      }
    });

    this.root.querySelector('#btn-toggle-play')?.addEventListener('click', () => {
      this.playing = !this.playing;
      this.render();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-hero-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.heroGender = btn.dataset.heroGender as Gender;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-hero-gear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.heroGearPreset = btn.dataset.heroGear as keyof typeof DEMO_GEAR_SETS;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-monster-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.monsterBiomeFilter = btn.dataset.monsterFilter as 'all' | BiomeType | 'boss';
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-tile-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.tileBiomeFilter = btn.dataset.tileFilter as 'all' | BiomeType;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-prop-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.propBiomeFilter = btn.dataset.propFilter as 'all' | BiomeType;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-item-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.itemCategoryFilter = btn.dataset.itemCat as 'all' | ItemCategory;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-item-rar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.itemRarityFilter = btn.dataset.itemRar as 'all' | ItemRarity;
        this.render();
      });
    });

    this.root.querySelector('#btn-item-heroic-only')?.addEventListener('click', () => {
      this.itemHeroicOnly = !this.itemHeroicOnly;
      this.render();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-heroic-cls]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.heroicPreviewClass = btn.dataset.heroicCls as ClassId;
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-open-lightbox]').forEach((card) => {
      card.addEventListener('click', () => {
        const raw = card.dataset.openLightbox;
        if (!raw) return;
        try {
          this.lightbox = JSON.parse(decodeURIComponent(raw)) as LightboxState;
          this.render();
        } catch {
          // Ignore malformed payload
        }
      });
    });

    this.root.querySelector('#btn-close-lightbox')?.addEventListener('click', () => {
      this.lightbox = null;
      this.render();
    });
    this.root.querySelector('#atlas-lightbox-backdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id !== 'atlas-lightbox-backdrop') return;
      this.lightbox = null;
      this.render();
    });
  }
}

const rootEl = document.getElementById('atlas-root');
if (rootEl) {
  new SpritesAtlasApp(rootEl);
}
