import type { ClassId, ItemDef, ItemRarity, ItemVisual } from '../types/game';

export const BASE_BAG_SLOTS = 40;
export const BAG_EXPANSION_STEP = 10;
export const MAX_BAG_SLOTS = 100;
export const MAX_ITEM_STACK = 999;

export const ITEM_LEVEL_TIERS = [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50] as const;
export type ItemLevelTier = (typeof ITEM_LEVEL_TIERS)[number];

const BAG_EXPANSION_COSTS = [250, 450, 700, 1000, 1350, 1750];

export function getNextBagExpansionCost(currentCapacity: number): number | null {
  if (currentCapacity >= MAX_BAG_SLOTS) return null;
  const tierIndex = Math.max(0, Math.floor((currentCapacity - BASE_BAG_SLOTS) / BAG_EXPANSION_STEP));
  return BAG_EXPANSION_COSTS[tierIndex] ?? null;
}

export function getNearestItemTierForLevel(level: number): ItemLevelTier {
  let chosen: ItemLevelTier = 1;
  for (const t of ITEM_LEVEL_TIERS) {
    if (level >= t) chosen = t;
  }
  return chosen;
}

interface TierTheme {
  tier: ItemLevelTier;
  themeName: string;
  biomeLabel: string;
  primary: string;
  secondary: string;
  glow: string;
}

const TIER_THEMES: TierTheme[] = [
  { tier: 1, themeName: 'do Novato', biomeLabel: 'Floresta', primary: '#94a3b8', secondary: '#475569', glow: '#e2e8f0' },
  { tier: 5, themeName: 'de Viridiana', biomeLabel: 'Floresta', primary: '#2d7a47', secondary: '#14532d', glow: '#86efac' },
  { tier: 10, themeName: 'de Âmbar Antigo', biomeLabel: 'Floresta', primary: '#d97706', secondary: '#78350f', glow: '#fef08a' },
  { tier: 15, themeName: 'de Brasa', biomeLabel: 'Fogo', primary: '#ea580c', secondary: '#7c2d12', glow: '#fdba74' },
  { tier: 20, themeName: 'de Obsidiana', biomeLabel: 'Fogo', primary: '#dc2626', secondary: '#450a0a', glow: '#fca5a5' },
  { tier: 25, themeName: 'das Marés', biomeLabel: 'Água', primary: '#0284c7', secondary: '#0c4a6e', glow: '#7dd3fc' },
  { tier: 30, themeName: 'Abissal', biomeLabel: 'Água', primary: '#2563eb', secondary: '#1e3a8a', glow: '#93c5fd' },
  { tier: 35, themeName: 'da Geada', biomeLabel: 'Gelo', primary: '#06b6d4', secondary: '#164e63', glow: '#a5f3fc' },
  { tier: 40, themeName: 'Glacial', biomeLabel: 'Gelo', primary: '#38bdf8', secondary: '#0f172a', glow: '#e0f2fe' },
  { tier: 45, themeName: 'do Vendaval', biomeLabel: 'Ar', primary: '#7c3aed', secondary: '#3b0764', glow: '#ddd6fe' },
  { tier: 50, themeName: 'Celestial', biomeLabel: 'Ar', primary: '#f59e0b', secondary: '#581c87', glow: '#fef08a' },
];

const RARITY_LIST: ItemRarity[] = ['common', 'uncommon', 'rare'];

const RARITY_CONFIG: Record<
  ItemRarity,
  { prefixMasc: string; prefixFem: string; prefixFemPl: string; statMult: number; priceMult: number; color: string }
> = {
  common: { prefixMasc: '', prefixFem: '', prefixFemPl: '', statMult: 1.0, priceMult: 1.0, color: '#cbd5e1' },
  uncommon: {
    prefixMasc: 'Reforçado ',
    prefixFem: 'Reforçada ',
    prefixFemPl: 'Reforçadas ',
    statMult: 1.38,
    priceMult: 2.6,
    color: '#4ade80',
  },
  rare: {
    prefixMasc: 'Relíquia ',
    prefixFem: 'Relíquia ',
    prefixFemPl: 'Relíquia ',
    statMult: 1.85,
    priceMult: 6.5,
    color: '#38bdf8',
  },
  epic: {
    prefixMasc: 'Desperto ',
    prefixFem: 'Desperta ',
    prefixFemPl: 'Despertas ',
    statMult: 2.35,
    priceMult: 14,
    color: '#c084fc',
  },
  legendary: {
    prefixMasc: 'Lendário ',
    prefixFem: 'Lendária ',
    prefixFemPl: 'Lendárias ',
    statMult: 3.0,
    priceMult: 28,
    color: '#f97316',
  },
};

type NounGrammar = 'm' | 'f' | 'fp';

function rarityPrefixFor(rarity: ItemRarity, grammar: NounGrammar): string {
  const cfg = RARITY_CONFIG[rarity];
  if (grammar === 'f') return cfg.prefixFem;
  if (grammar === 'fp') return cfg.prefixFemPl;
  return cfg.prefixMasc;
}

// Map legacy item IDs into their exact tier/slot/rarity so existing saves stay 100% compatible
const LEGACY_WEAPON_IDS: Record<string, { id: string; name: string; desc: string; icon?: string }> = {
  '1_warrior_common': { id: 'iron_sword', name: 'Espada de Ferro', desc: 'Lâmina confiável forjada para guerreiros iniciantes.' },
  '5_warrior_uncommon': { id: 'emerald_blade', name: 'Espada de Musgo Rúnico', desc: 'Lâmina larga infundida com essência viva do Bosque de Viridiana.' },
  '10_warrior_rare': { id: 'amber_greatsword', name: 'Montante de Âmbar Antigo', desc: 'Espada pesada rara forjada com âmbar petrificado e fio incandescente.', icon: '🗡️' },
  '1_mage_common': { id: 'oak_staff', name: 'Cajado de Carvalho', desc: 'Cajado simples que canaliza conjurações arcanas básicas.' },
  '5_mage_uncommon': { id: 'viridian_staff', name: 'Cajado de Raiz Arcana', desc: 'Galho retorcido coroado por um cristal esmeralda pulsante.' },
  '10_mage_rare': { id: 'amber_warstaff', name: 'Cajado de Âmbar Antigo', desc: 'Relíquia arcana rara coroada por âmbar flamejante de alto poder mágico.', icon: '🔱' },
  '1_archer_common': { id: 'hunter_bow', name: 'Arco do Caçador', desc: 'Arco leve talhado em madeira flexível da floresta.' },
  '5_archer_uncommon': { id: 'thorn_bow', name: 'Arco de Cipó Espinhoso', desc: 'Arco recurvo reforçado com fibras vivas de disparo veloz.' },
  '10_archer_rare': { id: 'amber_longbow', name: 'Arco Longo de Âmbar', desc: 'Arco raro de longo alcance cuja corda brilha com precisão letal.' },
  '1_assassin_common': { id: 'shadow_daggers', name: 'Adagas Sombrias', desc: 'Par de lâminas rápidas e equilibradas para golpes furtivos.' },
  '5_assassin_uncommon': { id: 'venom_daggers', name: 'Adagas de Esporo Venenoso', desc: 'Lâminas duplas banhadas em toxina luminosa dos Vesparcos.' },
  '10_assassin_rare': { id: 'nightfang_daggers', name: 'Presas de Âmbar Sombrio', desc: 'Par raro de adagas curvas que rasgam armaduras com críticos fatais.', icon: '🔪' },
  '1_healer_common': { id: 'sun_scepter', name: 'Cetro da Aurora', desc: 'Irradia luz suave que fortalece curas e raios sagrados.' },
  '5_healer_uncommon': { id: 'bloom_scepter', name: 'Cetro da Flor Luminosa', desc: 'Cetro sagrado adornado com pétalas vivas que ampliam cura e vigor.', icon: '✨' },
  '10_healer_rare': { id: 'radiant_scepter', name: 'Cetro Solar de Âmbar', desc: 'Relíquia sagrada rara que irradia luz dourada e restauração intensa.', icon: '☀️' },
};

const LEGACY_ARMOR_IDS: Record<string, { id: string; name: string; desc: string; icon?: string; visual?: ItemVisual }> = {
  '5_armor_uncommon': {
    id: 'bark_tunic',
    name: 'Couraça de Casca Viva',
    desc: 'Armadura leve entrelaçada com fibras esmeralda da floresta.',
    visual: { primary: '#2d7a47', secondary: '#1a4a2b', glow: '#86efac' },
  },
  '10_armor_rare': {
    id: 'ancient_plate',
    name: 'Manto do Guardião Ancestral',
    desc: 'Proteção rara azul-safira com ornamentos dourados de ruínas antigas.',
    icon: '🛡️',
    visual: { primary: '#0ea5e9', secondary: '#0369a1', glow: '#fde047' },
  },
  '5_helm_uncommon': {
    id: 'moss_hood',
    name: 'Capuz de Musgo Vivo',
    desc: 'Capuz encantado que camufla e protege o portador.',
    visual: { primary: '#22c55e', secondary: '#14532d', glow: '#bbf7d0', style: 'hood' },
  },
  '10_helm_rare': {
    id: 'amber_crown',
    name: 'Elmo Coroado de Âmbar',
    desc: 'Elmo dourado forjado com chifres de Casco-Pedra.',
    icon: '👑',
    visual: { primary: '#f59e0b', secondary: '#92400e', glow: '#fef08a', style: 'crown' },
  },
  '5_cloak_uncommon': {
    id: 'forest_cloak',
    name: 'Capa de Folhas Sombrias',
    desc: 'Capa verde-escura costurada com fios de cipó leve.',
    visual: { primary: '#15803d', secondary: '#052e16', glow: '#4ade80', style: 'cape' },
  },
  '10_cloak_rare': {
    id: 'astral_mantle',
    name: 'Capa Estelar do Bosque',
    desc: 'Manto místico púrpura-dourado que brilha sob a luz lunar.',
    icon: '🧥',
    visual: { primary: '#7c3aed', secondary: '#4c1d95', glow: '#f0abfc', style: 'cape' },
  },
  '5_boots_uncommon': {
    id: 'wind_boots',
    name: 'Botas do Vento Rápido',
    desc: 'Botas turquesa encantadas que aceleram cada passo.',
    visual: { primary: '#14b8a6', secondary: '#115e59', glow: '#99f6e4' },
  },
  '10_boots_rare': {
    id: 'ironwood_greaves',
    name: 'Grevas de Casca Dourada',
    desc: 'Botas reforçadas em madeira férrea com acabamento dourado.',
    icon: '🥾',
    visual: { primary: '#d97706', secondary: '#78350f', glow: '#fde68a' },
  },
  '1_accessory_uncommon': {
    id: 'leaf_amulet',
    name: 'Amuleto de Folha Brilhante',
    desc: 'Talismã vibrante que envolve o herói com brilho esmeralda.',
    icon: '🍀',
    visual: { primary: '#4ade80', glow: '#bbf7d0', style: 'aura' },
  },
  '10_accessory_rare': {
    id: 'spore_ring',
    name: 'Anel de Esporo Cristalino',
    desc: 'Irradia energia violeta que amplia precisão e poder.',
    icon: '💍',
    visual: { primary: '#c084fc', glow: '#f0abfc', style: 'aura' },
  },
};

function buildAllItems(): Record<string, ItemDef> {
  const catalog: Record<string, ItemDef> = {
    potion_hp_small: {
      id: 'potion_hp_small',
      name: 'Poção de Vida Menor',
      description: 'Restaura 55 pontos de vida imediatamente.',
      category: 'consumable',
      rarity: 'common',
      itemLevel: 1,
      requiredLevel: 1,
      value: 20,
      icon: '🧪',
      color: '#ef4444',
      stats: { healHp: 55 },
      stackable: true,
    },
    potion_mp_small: {
      id: 'potion_mp_small',
      name: 'Poção de Mana Menor',
      description: 'Restaura 45 pontos de mana imediatamente.',
      category: 'consumable',
      rarity: 'common',
      itemLevel: 1,
      requiredLevel: 1,
      value: 22,
      icon: '💧',
      color: '#3b82f6',
      stats: { restoreMp: 45 },
      stackable: true,
    },
    potion_hp_large: {
      id: 'potion_hp_large',
      name: 'Elixir Rubi da Floresta',
      description: 'Restaura 130 pontos de vida imediatamente.',
      category: 'consumable',
      rarity: 'uncommon',
      itemLevel: 5,
      requiredLevel: 5,
      value: 65,
      icon: '🍷',
      color: '#dc2626',
      stats: { healHp: 130 },
      stackable: true,
    },
    potion_mp_large: {
      id: 'potion_mp_large',
      name: 'Elixir Safira Arcano',
      description: 'Restaura 115 pontos de mana imediatamente.',
      category: 'consumable',
      rarity: 'uncommon',
      itemLevel: 5,
      requiredLevel: 5,
      value: 70,
      icon: '🫧',
      color: '#38bdf8',
      stats: { restoreMp: 115 },
      stackable: true,
    },
    potion_hp_supreme: {
      id: 'potion_hp_supreme',
      name: 'Frasco Vital Supremo',
      description: 'Restaura 320 pontos de vida imediatamente.',
      category: 'consumable',
      rarity: 'rare',
      itemLevel: 20,
      requiredLevel: 20,
      value: 195,
      icon: '❤️‍🔥',
      color: '#f43f5e',
      stats: { healHp: 320 },
      stackable: true,
    },
  };

  const weaponArchetypes: Array<{
    classId: ClassId;
    noun: string;
    grammar: NounGrammar;
    icon: string;
    style: ItemVisual['style'];
    primaryStat: 'atk' | 'matk';
  }> = [
    { classId: 'warrior', noun: 'Espada', grammar: 'f', icon: '⚔️', style: 'blade', primaryStat: 'atk' },
    { classId: 'mage', noun: 'Cajado', grammar: 'm', icon: '🪄', style: 'relic', primaryStat: 'matk' },
    { classId: 'archer', noun: 'Arco', grammar: 'm', icon: '🏹', style: 'bow', primaryStat: 'atk' },
    { classId: 'assassin', noun: 'Adagas', grammar: 'fp', icon: '🗡️', style: 'daggers', primaryStat: 'atk' },
    { classId: 'healer', noun: 'Cetro', grammar: 'm', icon: '🌟', style: 'scepter', primaryStat: 'matk' },
  ];

  const armorSlots: Array<{
    category: 'helm' | 'armor' | 'cloak' | 'boots' | 'accessory';
    noun: string;
    grammar: NounGrammar;
    icon: string;
    priceFactor: number;
  }> = [
    { category: 'helm', noun: 'Elmo', grammar: 'm', icon: '🪖', priceFactor: 0.9 },
    { category: 'armor', noun: 'Couraça', grammar: 'f', icon: '🦺', priceFactor: 1.15 },
    { category: 'cloak', noun: 'Capa', grammar: 'f', icon: '🧣', priceFactor: 0.85 },
    { category: 'boots', noun: 'Botas', grammar: 'fp', icon: '👢', priceFactor: 0.85 },
    { category: 'accessory', noun: 'Amuleto', grammar: 'm', icon: '💍', priceFactor: 0.95 },
  ];

  TIER_THEMES.forEach((theme, tierIdx) => {
    const powerScale = 1 + tierIdx * 0.72 + Math.pow(tierIdx, 1.35) * 0.14;
    const baseGold = Math.round(42 * Math.pow(1.42, tierIdx));

    for (const rarity of RARITY_LIST) {
      const rCfg = RARITY_CONFIG[rarity];
      const ilvl = theme.tier;

      // 1. Class-specific weapons (5 classes × 3 rarities per tier)
      for (const arch of weaponArchetypes) {
        const legacy = LEGACY_WEAPON_IDS[`${theme.tier}_${arch.classId}_${rarity}`];
        const id = legacy?.id ?? `w_t${theme.tier}_${arch.classId}_${rarity}`;
        const name =
          legacy?.name ??
          `${arch.noun} ${rarityPrefixFor(rarity, arch.grammar)}${theme.themeName}`.replace(/\s+/g, ' ').trim();
        const forgedWord = arch.grammar === 'fp' ? 'forjadas' : arch.grammar === 'f' ? 'forjada' : 'forjado';
        const description =
          legacy?.desc ??
          `${arch.noun} de nível ${theme.tier} (${theme.biomeLabel}) ${forgedWord} para ${arch.classId === 'warrior' ? 'Guerreiros' : arch.classId === 'mage' ? 'Magos' : arch.classId === 'archer' ? 'Arqueiros' : arch.classId === 'assassin' ? 'Assassinos' : 'Curandeiros'}.`;

        const mainPower = Math.max(5, Math.round(6 * powerScale * rCfg.statMult));
        const critVal =
          rarity === 'common'
            ? arch.classId === 'archer' || arch.classId === 'assassin'
              ? 0.04
              : 0
            : Number(
                Math.min(
                  0.2,
                  (rarity === 'rare' ? 0.06 : 0.03) +
                    (arch.classId === 'archer' || arch.classId === 'assassin' ? 0.04 : 0) +
                    tierIdx * 0.004
                ).toFixed(3)
              );

        const stats: ItemDef['stats'] = {};
        if (arch.primaryStat === 'atk') {
          stats.atk = mainPower;
        } else {
          stats.matk = mainPower;
        }
        if (arch.classId === 'warrior' && rarity !== 'common') {
          stats.def = Math.max(2, Math.round(2 * powerScale * (rarity === 'rare' ? 1.4 : 1)));
          if (rarity === 'rare') stats.maxHp = Math.round(14 * powerScale);
        }
        if (arch.classId === 'mage') {
          stats.maxMp = Math.round(12 * powerScale * rCfg.statMult);
        }
        if (arch.classId === 'healer') {
          stats.maxHp = Math.round(10 * powerScale * rCfg.statMult);
          if (rarity !== 'common') stats.maxMp = Math.round(11 * powerScale * rCfg.statMult);
        }
        if ((arch.classId === 'archer' || arch.classId === 'assassin') && rarity !== 'common') {
          stats.speed = Number(Math.min(0.65, (rarity === 'rare' ? 0.25 : 0.14) + tierIdx * 0.025).toFixed(2));
        }
        if (critVal > 0) stats.critChance = critVal;

        const price = Math.round(baseGold * 1.15 * rCfg.priceMult);

        catalog[id] = {
          id,
          name,
          description,
          category: 'weapon',
          rarity,
          allowedClasses: [arch.classId],
          itemLevel: ilvl,
          requiredLevel: theme.tier,
          value: price,
          icon: legacy?.icon ?? arch.icon,
          color: rCfg.color,
          stats,
          visual: {
            primary: rarity === 'common' ? '#cbd5e1' : theme.primary,
            secondary: theme.secondary,
            glow: rarity === 'rare' ? '#fef08a' : theme.glow,
            style: arch.style,
          },
          stackable: false,
        };
      }

      // 2. Universal armor & accessory slots (5 slots × 3 rarities per tier)
      for (const slot of armorSlots) {
        const legacy = LEGACY_ARMOR_IDS[`${theme.tier}_${slot.category}_${rarity}`];
        const id = legacy?.id ?? `g_t${theme.tier}_${slot.category}_${rarity}`;
        const name =
          legacy?.name ??
          `${slot.noun} ${rarityPrefixFor(rarity, slot.grammar)}${theme.themeName}`.replace(/\s+/g, ' ').trim();
        const description =
          legacy?.desc ??
          `Equipamento de ${theme.biomeLabel} para nível ${theme.tier}, resistente e equilibrado.`;

        const stats: ItemDef['stats'] = {};
        if (slot.category === 'armor') {
          stats.def = Math.max(2, Math.round(3.2 * powerScale * rCfg.statMult));
          stats.maxHp = Math.round(16 * powerScale * rCfg.statMult);
          if (rarity === 'rare') stats.maxMp = Math.round(10 * powerScale);
        } else if (slot.category === 'helm') {
          stats.def = Math.max(1, Math.round(2.2 * powerScale * rCfg.statMult));
          stats.maxHp = Math.round(10 * powerScale * rCfg.statMult);
          if (rarity === 'rare') {
            stats.atk = Math.max(2, Math.round(2 * powerScale));
            stats.matk = Math.max(2, Math.round(2 * powerScale));
          } else if (rarity === 'uncommon') {
            stats.maxMp = Math.round(8 * powerScale);
          }
        } else if (slot.category === 'cloak') {
          stats.def = Math.max(1, Math.round(1.8 * powerScale * rCfg.statMult));
          stats.maxMp = Math.round(9 * powerScale * rCfg.statMult);
          if (rarity === 'rare') {
            stats.matk = Math.max(3, Math.round(3 * powerScale));
            stats.critChance = Number(Math.min(0.1, 0.03 + tierIdx * 0.005).toFixed(3));
          } else if (rarity === 'uncommon') {
            stats.speed = Number(Math.min(0.45, 0.15 + tierIdx * 0.02).toFixed(2));
          }
        } else if (slot.category === 'boots') {
          stats.def = Math.max(1, Math.round(1.8 * powerScale * rCfg.statMult));
          stats.speed = Number(
            Math.min(0.75, (rarity === 'rare' ? 0.28 : rarity === 'uncommon' ? 0.2 : 0.1) + tierIdx * 0.03).toFixed(2)
          );
          if (rarity !== 'common') stats.maxHp = Math.round(9 * powerScale);
        } else {
          // accessory
          stats.atk = Math.max(1, Math.round(1.8 * powerScale * rCfg.statMult));
          stats.matk = Math.max(1, Math.round(2.0 * powerScale * rCfg.statMult));
          stats.maxHp = Math.round(10 * powerScale);
          if (rarity !== 'common') {
            stats.critChance = Number(Math.min(0.14, (rarity === 'rare' ? 0.05 : 0.02) + tierIdx * 0.006).toFixed(3));
          }
        }

        const price = Math.round(baseGold * slot.priceFactor * rCfg.priceMult);
        const visual: ItemVisual =
          legacy?.visual ??
          (slot.category === 'helm'
            ? {
                primary: theme.primary,
                secondary: theme.secondary,
                glow: theme.glow,
                style: rarity === 'rare' ? 'crown' : 'hood',
              }
            : slot.category === 'cloak'
              ? { primary: theme.primary, secondary: theme.secondary, glow: theme.glow, style: 'cape' }
              : slot.category === 'accessory'
                ? { primary: theme.primary, glow: theme.glow, style: 'aura' }
                : { primary: theme.primary, secondary: theme.secondary, glow: theme.glow });

        catalog[id] = {
          id,
          name,
          description,
          category: slot.category,
          rarity,
          itemLevel: ilvl,
          requiredLevel: theme.tier,
          value: price,
          icon: legacy?.icon ?? slot.icon,
          color: rCfg.color,
          stats,
          visual,
          stackable: false,
        };
      }
    }
  });

  // Endgame Epic (Nv. 50 — Bosses / Modo Desperto / Fenda Infinita) & Legendary Relics
  const endgameItems: ItemDef[] = [
    // --- EPIC WEAPONS (Nv. 50, ilvl 55) ---
    {
      id: 'epic_warrior_blade',
      name: 'Lâmina Desperta da Fratura',
      description: 'Espada épica forjada com fragmentos dos cinco núcleos elementais.',
      category: 'weapon',
      rarity: 'epic',
      allowedClasses: ['warrior'],
      itemLevel: 55,
      requiredLevel: 50,
      value: 48000,
      icon: '⚔️',
      color: '#c084fc',
      stats: { atk: 170, def: 44, maxHp: 240, critChance: 0.14 },
      visual: { primary: '#a855f7', secondary: '#4c1d95', glow: '#f5d0fe', style: 'blade' },
      stackable: false,
    },
    {
      id: 'epic_mage_staff',
      name: 'Cajado Desperto do Éter',
      description: 'Cajado épico que canaliza energia arcana pura sem esforço.',
      category: 'weapon',
      rarity: 'epic',
      allowedClasses: ['mage'],
      itemLevel: 55,
      requiredLevel: 50,
      value: 48000,
      icon: '🪄',
      color: '#c084fc',
      stats: { matk: 176, maxMp: 320, critChance: 0.16 },
      visual: { primary: '#c084fc', secondary: '#581c87', glow: '#e9d5ff', style: 'relic' },
      stackable: false,
    },
    {
      id: 'epic_archer_bow',
      name: 'Arco Desperto do Horizonte',
      description: 'Arco longo épico cuja corda vibra com o vento das alturas.',
      category: 'weapon',
      rarity: 'epic',
      allowedClasses: ['archer'],
      itemLevel: 55,
      requiredLevel: 50,
      value: 48000,
      icon: '🏹',
      color: '#c084fc',
      stats: { atk: 168, critChance: 0.22, speed: 0.65 },
      visual: { primary: '#a855f7', secondary: '#3b0764', glow: '#f0abfc', style: 'bow' },
      stackable: false,
    },
    {
      id: 'epic_assassin_daggers',
      name: 'Adagas Despertas do Abismo',
      description: 'Par de lâminas épicas quase invisíveis que rasgam armaduras.',
      category: 'weapon',
      rarity: 'epic',
      allowedClasses: ['assassin'],
      itemLevel: 55,
      requiredLevel: 50,
      value: 48000,
      icon: '🗡️',
      color: '#c084fc',
      stats: { atk: 172, critChance: 0.24, speed: 0.65 },
      visual: { primary: '#d946ef', secondary: '#4a044e', glow: '#fae8ff', style: 'daggers' },
      stackable: false,
    },
    {
      id: 'epic_healer_scepter',
      name: 'Cetro Desperto da Alvorada',
      description: 'Cetro sagrado épico imbuído de luz celeste restauradora.',
      category: 'weapon',
      rarity: 'epic',
      allowedClasses: ['healer'],
      itemLevel: 55,
      requiredLevel: 50,
      value: 48000,
      icon: '🌟',
      color: '#c084fc',
      stats: { matk: 174, maxHp: 280, maxMp: 300, def: 28 },
      visual: { primary: '#c084fc', secondary: '#6b21a8', glow: '#fef08a', style: 'scepter' },
      stackable: false,
    },
    // --- EPIC ARMOR / GEAR (Nv. 50, ilvl 55) ---
    {
      id: 'epic_helm',
      name: 'Diadema Desperto de Aethelgard',
      description: 'Elmo rúnico épico que amplia o foco e a vitalidade.',
      category: 'helm',
      rarity: 'epic',
      itemLevel: 55,
      requiredLevel: 50,
      value: 42000,
      icon: '👑',
      color: '#c084fc',
      stats: { def: 62, maxHp: 300, maxMp: 140, atk: 32, matk: 32, critChance: 0.09 },
      visual: { primary: '#9333ea', secondary: '#3b0764', glow: '#e9d5ff', style: 'crown' },
      stackable: false,
    },
    {
      id: 'epic_armor',
      name: 'Couraça Desperta dos Cinco Ventos',
      description: 'Armadura épica tecida com escamas elementais temperadas.',
      category: 'armor',
      rarity: 'epic',
      itemLevel: 55,
      requiredLevel: 50,
      value: 52000,
      icon: '🦺',
      color: '#c084fc',
      stats: { def: 88, maxHp: 480, maxMp: 160, atk: 26, matk: 26 },
      visual: { primary: '#7e22ce', secondary: '#2e1065', glow: '#d8b4fe' },
      stackable: false,
    },
    {
      id: 'epic_cloak',
      name: 'Manto Desperto da Fenda',
      description: 'Capa etérea épica que oscila entre as cinco cores elementais.',
      category: 'cloak',
      rarity: 'epic',
      itemLevel: 55,
      requiredLevel: 50,
      value: 40000,
      icon: '🧣',
      color: '#c084fc',
      stats: { def: 52, maxMp: 250, atk: 42, matk: 46, critChance: 0.11 },
      visual: { primary: '#a855f7', secondary: '#3b0764', glow: '#f5d0fe', style: 'cape' },
      stackable: false,
    },
    {
      id: 'epic_boots',
      name: 'Botas Despertas do Relâmpago',
      description: 'Grevas épicas ultraleves que aceleram cada passo no combate.',
      category: 'boots',
      rarity: 'epic',
      itemLevel: 55,
      requiredLevel: 50,
      value: 40000,
      icon: '👢',
      color: '#c084fc',
      stats: { def: 52, maxHp: 220, speed: 0.78, critChance: 0.09 },
      visual: { primary: '#9333ea', secondary: '#2e1065', glow: '#e9d5ff' },
      stackable: false,
    },
    {
      id: 'epic_accessory',
      name: 'Selo Desperto dos Guardiões',
      description: 'Amuleto épico abençoado pelos cinco guardiões antigos.',
      category: 'accessory',
      rarity: 'epic',
      itemLevel: 55,
      requiredLevel: 50,
      value: 44000,
      icon: '💍',
      color: '#c084fc',
      stats: { atk: 52, matk: 56, maxHp: 220, maxMp: 160, critChance: 0.14 },
      visual: { primary: '#c084fc', glow: '#f5d0fe', style: 'aura' },
      stackable: false,
    },
    // --- LEGENDARY WEAPONS (Nv. 50, ilvl 60 — Relíquias Lendárias de Aethelgard) ---
    {
      id: 'legendary_warrior_blade',
      name: 'Soberana de Aethelgard',
      description: 'Espada Lendária forjada no coração do Grande Cristal. Símbolo do campeão eterno.',
      category: 'weapon',
      rarity: 'legendary',
      allowedClasses: ['warrior'],
      itemLevel: 60,
      requiredLevel: 50,
      value: 120000,
      icon: '⚔️',
      color: '#f97316',
      stats: { atk: 230, def: 62, maxHp: 380, critChance: 0.2 },
      visual: { primary: '#f97316', secondary: '#7c2d12', glow: '#fef08a', style: 'blade' },
      stackable: false,
    },
    {
      id: 'legendary_mage_staff',
      name: 'Cajado dos Cinco Cristais',
      description: 'Cajado Lendário que unifica Floresta, Fogo, Água, Gelo e Ar em cada conjuração.',
      category: 'weapon',
      rarity: 'legendary',
      allowedClasses: ['mage'],
      itemLevel: 60,
      requiredLevel: 50,
      value: 120000,
      icon: '🪄',
      color: '#f97316',
      stats: { matk: 240, maxMp: 420, critChance: 0.22 },
      visual: { primary: '#f59e0b', secondary: '#78350f', glow: '#fef9c3', style: 'relic' },
      stackable: false,
    },
    {
      id: 'legendary_archer_bow',
      name: 'Arco da Aurora Eterna',
      description: 'Arco Lendário esculpido em luz solar sólida. Suas flechas nunca perdem o rumo.',
      category: 'weapon',
      rarity: 'legendary',
      allowedClasses: ['archer'],
      itemLevel: 60,
      requiredLevel: 50,
      value: 120000,
      icon: '🏹',
      color: '#f97316',
      stats: { atk: 226, critChance: 0.28, speed: 0.85 },
      visual: { primary: '#fb923c', secondary: '#7c2d12', glow: '#fef08a', style: 'bow' },
      stackable: false,
    },
    {
      id: 'legendary_assassin_daggers',
      name: 'Presas do Eclipse Solar',
      description: 'Adagas Lendárias forjadas no instante exato da Fratura. Letais e silenciosas.',
      category: 'weapon',
      rarity: 'legendary',
      allowedClasses: ['assassin'],
      itemLevel: 60,
      requiredLevel: 50,
      value: 120000,
      icon: '🗡️',
      color: '#f97316',
      stats: { atk: 234, critChance: 0.3, speed: 0.85 },
      visual: { primary: '#f97316', secondary: '#450a0a', glow: '#fde047', style: 'daggers' },
      stackable: false,
    },
    {
      id: 'legendary_healer_scepter',
      name: 'Cetro do Sol Primordial',
      description: 'Cetro Lendário capaz de restaurar a própria essência de Aethelgard.',
      category: 'weapon',
      rarity: 'legendary',
      allowedClasses: ['healer'],
      itemLevel: 60,
      requiredLevel: 50,
      value: 120000,
      icon: '🌟',
      color: '#f97316',
      stats: { matk: 236, maxHp: 400, maxMp: 420, def: 42 },
      visual: { primary: '#fbbf24', secondary: '#78350f', glow: '#ffffff', style: 'scepter' },
      stackable: false,
    },
    // --- LEGENDARY ARMOR / RELICS (Nv. 50, ilvl 60) ---
    {
      id: 'legendary_helm',
      name: 'Coroa do Guardião de Aethelgard',
      description: 'Coroa Lendária reservada a quem derrotou o Eco da Fratura.',
      category: 'helm',
      rarity: 'legendary',
      itemLevel: 60,
      requiredLevel: 50,
      value: 105000,
      icon: '👑',
      color: '#f97316',
      stats: { def: 84, maxHp: 440, maxMp: 220, atk: 46, matk: 46, critChance: 0.14 },
      visual: { primary: '#f59e0b', secondary: '#78350f', glow: '#fef9c3', style: 'crown' },
      stackable: false,
    },
    {
      id: 'legendary_armor',
      name: 'Armadura Prismática dos Cinco Selos',
      description: 'Couraça Lendária invulnerável que reflete a luz dos cinco biomas.',
      category: 'armor',
      rarity: 'legendary',
      itemLevel: 60,
      requiredLevel: 50,
      value: 130000,
      icon: '🦺',
      color: '#f97316',
      stats: { def: 118, maxHp: 700, maxMp: 240, atk: 42, matk: 42 },
      visual: { primary: '#ea580c', secondary: '#450a0a', glow: '#fef08a' },
      stackable: false,
    },
    {
      id: 'legendary_cloak',
      name: 'Manto da Aurora Elemental',
      description: 'Capa Lendária tecida com fios de nuvem, fogo e maré eterna.',
      category: 'cloak',
      rarity: 'legendary',
      itemLevel: 60,
      requiredLevel: 50,
      value: 100000,
      icon: '🧣',
      color: '#f97316',
      stats: { def: 70, maxMp: 340, atk: 60, matk: 64, critChance: 0.15 },
      visual: { primary: '#f97316', secondary: '#7c2d12', glow: '#fef08a', style: 'cape' },
      stackable: false,
    },
    {
      id: 'legendary_boots',
      name: 'Passos do Vendaval Divino',
      description: 'Botas Lendárias que permitem deslizar sobre qualquer terreno sem esforço.',
      category: 'boots',
      rarity: 'legendary',
      itemLevel: 60,
      requiredLevel: 50,
      value: 100000,
      icon: '👢',
      color: '#f97316',
      stats: { def: 70, maxHp: 340, speed: 1.05, critChance: 0.13 },
      visual: { primary: '#f59e0b', secondary: '#78350f', glow: '#fef08a' },
      stackable: false,
    },
    {
      id: 'legendary_accessory',
      name: 'Coração do Grande Cristal',
      description: 'Relíquia Lendária suprema contendo um fragmento puro do Cristal restaurado.',
      category: 'accessory',
      rarity: 'legendary',
      itemLevel: 60,
      requiredLevel: 50,
      value: 115000,
      icon: '💎',
      color: '#f97316',
      stats: { atk: 72, matk: 76, def: 38, maxHp: 360, maxMp: 260, critChance: 0.18 },
      visual: { primary: '#fb923c', glow: '#fef08a', style: 'aura' },
      stackable: false,
    },
    // --- HEROIC MODE: 5 COMPLETE BIOME SETS (25 PIECES) + 5 NULÍVORO CLASS WEAPONS (30 UNIQUE SPRITES) ---
    // Balanced strictly above Normal Legendaries (ilvl 60): Heroic Epics = ilvl 63, Heroic Legendaries = ilvl 68, Nulívoro Weapons = ilvl 72
    // 1. FOREST SET — Guardião de Cervórion (Cervórion Heroico Nv. 80): Massive HP/DEF · Trade-off: light -ATK/-MATK
    {
      id: 'heroic_forest_boots',
      name: 'Grevas de Raiz Viva',
      description: 'Set Heroico da Floresta (Cervórion): raízes protetoras reforçam vida e defesa com leve custo de ataque.',
      category: 'boots',
      rarity: 'epic',
      heroicSet: 'forest',
      itemLevel: 63,
      requiredLevel: 55,
      value: 88000,
      icon: '🥾',
      spriteUrl: '/assets/sprites/items/heroic/heroic_forest_boots.png',
      color: '#c084fc',
      stats: { maxHp: 560, def: 96, speed: 1.05, critChance: 0.13, atk: -12, matk: -12 },
      visual: { primary: '#166534', secondary: '#14532d', glow: '#86efac' },
      stackable: false,
    },
    {
      id: 'heroic_forest_cloak',
      name: 'Manto de Musgo Ancestral',
      description: 'Set Heroico da Floresta (Cervórion): folhagem viva amplia drasticamente HP e defesa com leve custo ofensivo.',
      category: 'cloak',
      rarity: 'epic',
      heroicSet: 'forest',
      itemLevel: 63,
      requiredLevel: 55,
      value: 92000,
      icon: '🧣',
      spriteUrl: '/assets/sprites/items/heroic/heroic_forest_cloak.png',
      color: '#c084fc',
      stats: { maxHp: 520, def: 102, maxMp: 360, critChance: 0.15, atk: -14, matk: -14 },
      visual: { primary: '#15803d', secondary: '#14532d', glow: '#bbf7d0', style: 'cape' },
      stackable: false,
    },
    {
      id: 'heroic_forest_accessory',
      name: 'Selo do Carvalho Milenar',
      description: 'Set Heroico da Floresta (Cervórion): relíquia de seiva dourada que eleva vigor e defesa acima do Lendário comum.',
      category: 'accessory',
      rarity: 'epic',
      heroicSet: 'forest',
      itemLevel: 63,
      requiredLevel: 55,
      value: 94000,
      icon: '🌿',
      spriteUrl: '/assets/sprites/items/heroic/heroic_forest_accessory.png',
      color: '#c084fc',
      stats: { maxHp: 620, def: 82, maxMp: 280, critChance: 0.18, atk: -16, matk: -16 },
      visual: { primary: '#22c55e', glow: '#fde047', style: 'relic' },
      stackable: false,
    },
    {
      id: 'heroic_forest_armor',
      name: 'Couraça Viva de Cervórion',
      description: 'Lendário Heroico da Floresta (Cervórion): armadura ancestral de vitalidade e defesa supremas.',
      category: 'armor',
      rarity: 'legendary',
      heroicSet: 'forest',
      itemLevel: 68,
      requiredLevel: 55,
      value: 162000,
      icon: '🛡️',
      spriteUrl: '/assets/sprites/items/heroic/heroic_forest_armor.png',
      color: '#f97316',
      stats: { maxHp: 1180, def: 174, maxMp: 280, critChance: 0.08, atk: -18, matk: -18 },
      visual: { primary: '#15803d', secondary: '#365314', glow: '#86efac' },
      stackable: false,
    },
    {
      id: 'heroic_forest_helm',
      name: 'Coroa de Galhadas Eternas',
      description: 'Lendário Heroico da Floresta (Cervórion): galhadas luminosas com resiliência, mana e crítico superiores.',
      category: 'helm',
      rarity: 'legendary',
      heroicSet: 'forest',
      itemLevel: 68,
      requiredLevel: 55,
      value: 158000,
      icon: '🦌',
      spriteUrl: '/assets/sprites/items/heroic/heroic_forest_helm.png',
      color: '#f97316',
      stats: { maxHp: 880, def: 138, maxMp: 260, critChance: 0.16, atk: -16, matk: -16 },
      visual: { primary: '#16a34a', secondary: '#5c3a21', glow: '#bbf7d0', style: 'crown' },
      stackable: false,
    },
    // 2. FIRE SET — Chama de Pirofênix (Pirofênix Heroica Nv. 80): Explosive ATK/MATK/Crit · Trade-off: light -DEF
    {
      id: 'heroic_fire_boots',
      name: 'Botas de Cinza Ardente',
      description: 'Set Heroico do Fogo (Pirofênix): passos incandescentes aceleram golpes e críticos em troca de defesa.',
      category: 'boots',
      rarity: 'epic',
      heroicSet: 'fire',
      itemLevel: 63,
      requiredLevel: 55,
      value: 88000,
      icon: '🥾',
      spriteUrl: '/assets/sprites/items/heroic/heroic_fire_boots.png',
      color: '#c084fc',
      stats: { atk: 64, matk: 64, critChance: 0.18, speed: 1.12, maxHp: 340, def: -18 },
      visual: { primary: '#b91c1c', secondary: '#450a0a', glow: '#facc15' },
      stackable: false,
    },
    {
      id: 'heroic_fire_helm',
      name: 'Elmo da Crista Solar',
      description: 'Set Heroico do Fogo (Pirofênix): crista flamejante que amplia muito o dano e o crítico em troca de defesa.',
      category: 'helm',
      rarity: 'epic',
      heroicSet: 'fire',
      itemLevel: 63,
      requiredLevel: 55,
      value: 92000,
      icon: '🪖',
      spriteUrl: '/assets/sprites/items/heroic/heroic_fire_helm.png',
      color: '#c084fc',
      stats: { atk: 94, matk: 94, critChance: 0.19, maxHp: 420, maxMp: 220, def: -20 },
      visual: { primary: '#dc2626', secondary: '#7c2d12', glow: '#fde047', style: 'helm' },
      stackable: false,
    },
    {
      id: 'heroic_fire_cloak',
      name: 'Manto de Brasas da Fênix',
      description: 'Set Heroico do Fogo (Pirofênix): plumas vivas de brasa que elevam ataque e crítico sacrificando defesa.',
      category: 'cloak',
      rarity: 'epic',
      heroicSet: 'fire',
      itemLevel: 63,
      requiredLevel: 55,
      value: 94000,
      icon: '🔥',
      spriteUrl: '/assets/sprites/items/heroic/heroic_fire_cloak.png',
      color: '#c084fc',
      stats: { atk: 108, matk: 108, critChance: 0.2, maxMp: 340, def: -22 },
      visual: { primary: '#ea580c', secondary: '#7c2d12', glow: '#fde047', style: 'cape' },
      stackable: false,
    },
    {
      id: 'heroic_fire_armor',
      name: 'Peitoral de Magma Forjado',
      description: 'Lendário Heroico do Fogo (Pirofênix): couraça vulcânica com poder ofensivo e crítico ferozes em troca de defesa.',
      category: 'armor',
      rarity: 'legendary',
      heroicSet: 'fire',
      itemLevel: 68,
      requiredLevel: 55,
      value: 162000,
      icon: '🦺',
      spriteUrl: '/assets/sprites/items/heroic/heroic_fire_armor.png',
      color: '#f97316',
      stats: { atk: 132, matk: 132, critChance: 0.16, maxHp: 640, maxMp: 240, def: -28 },
      visual: { primary: '#dc2626', secondary: '#450a0a', glow: '#f97316' },
      stackable: false,
    },
    {
      id: 'heroic_fire_accessory',
      name: 'Brasão Incandescente de Pirofênix',
      description: 'Lendário Heroico do Fogo (Pirofênix): dano e taxa crítica supremos em troca de redução defensiva.',
      category: 'accessory',
      rarity: 'legendary',
      heroicSet: 'fire',
      itemLevel: 68,
      requiredLevel: 55,
      value: 165000,
      icon: '☄️',
      spriteUrl: '/assets/sprites/items/heroic/heroic_fire_accessory.png',
      color: '#f97316',
      stats: { atk: 156, matk: 156, critChance: 0.24, maxHp: 340, maxMp: 260, def: -28 },
      visual: { primary: '#f97316', glow: '#fef08a', style: 'aura' },
      stackable: false,
    },
    // 3. WATER SET — Profundezas de Leviacral (Leviacral Heroico Nv. 80): Massive MATK/MP/DEF · Trade-off: light -Speed
    {
      id: 'heroic_water_boots',
      name: 'Botas da Maré Profunda',
      description: 'Set Heroico da Água (Leviacral): canaliza enorme mana, magia e defesa; o peso abissal reduz leve velocidade.',
      category: 'boots',
      rarity: 'epic',
      heroicSet: 'water',
      itemLevel: 63,
      requiredLevel: 55,
      value: 88000,
      icon: '🌊',
      spriteUrl: '/assets/sprites/items/heroic/heroic_water_boots.png',
      color: '#c084fc',
      stats: { matk: 82, maxMp: 420, def: 96, maxHp: 380, critChance: 0.14, speed: -0.15 },
      visual: { primary: '#0284c7', secondary: '#0c4a6e', glow: '#7dd3fc' },
      stackable: false,
    },
    {
      id: 'heroic_water_helm',
      name: 'Diadema de Coral Abissal',
      description: 'Set Heroico da Água (Leviacral): corais bioluminescentes ampliam magia, mana e defesa com leve perda de velocidade.',
      category: 'helm',
      rarity: 'epic',
      heroicSet: 'water',
      itemLevel: 63,
      requiredLevel: 55,
      value: 92000,
      icon: '👑',
      spriteUrl: '/assets/sprites/items/heroic/heroic_water_helm.png',
      color: '#c084fc',
      stats: { matk: 104, atk: 46, maxMp: 460, def: 102, maxHp: 460, critChance: 0.16, speed: -0.15 },
      visual: { primary: '#0ea5e9', secondary: '#0c4a6e', glow: '#f472b6', style: 'crown' },
      stackable: false,
    },
    {
      id: 'heroic_water_cloak',
      name: 'Veleiro das Correntes Sombrias',
      description: 'Set Heroico da Água (Leviacral): manto oceânico denso que protege e alimenta feitiços contínuos.',
      category: 'cloak',
      rarity: 'epic',
      heroicSet: 'water',
      itemLevel: 63,
      requiredLevel: 55,
      value: 94000,
      icon: '🧣',
      spriteUrl: '/assets/sprites/items/heroic/heroic_water_cloak.png',
      color: '#c084fc',
      stats: { matk: 118, atk: 60, maxMp: 540, def: 96, critChance: 0.17, speed: -0.18 },
      visual: { primary: '#0369a1', secondary: '#0c2d48', glow: '#22d3ee', style: 'cape' },
      stackable: false,
    },
    {
      id: 'heroic_water_armor',
      name: 'Armadura de Escamas Abissais',
      description: 'Lendário Heroico da Água (Leviacral): escamas marinhas impenetráveis carregadas de poder arcano.',
      category: 'armor',
      rarity: 'legendary',
      heroicSet: 'water',
      itemLevel: 68,
      requiredLevel: 55,
      value: 162000,
      icon: '🛡️',
      spriteUrl: '/assets/sprites/items/heroic/heroic_water_armor.png',
      color: '#f97316',
      stats: { matk: 144, atk: 54, maxMp: 640, def: 158, maxHp: 820, critChance: 0.1, speed: -0.22 },
      visual: { primary: '#0284c7', secondary: '#0c2d48', glow: '#22d3ee' },
      stackable: false,
    },
    {
      id: 'heroic_water_accessory',
      name: 'Coração Abissal de Leviacral',
      description: 'Lendário Heroico da Água (Leviacral): pérola colossal de mana, magia e defesa com leve custo de agilidade.',
      category: 'accessory',
      rarity: 'legendary',
      heroicSet: 'water',
      itemLevel: 68,
      requiredLevel: 55,
      value: 165000,
      icon: '🫧',
      spriteUrl: '/assets/sprites/items/heroic/heroic_water_accessory.png',
      color: '#f97316',
      stats: { matk: 162, atk: 76, maxMp: 680, def: 88, maxHp: 440, critChance: 0.2, speed: -0.22 },
      visual: { primary: '#0ea5e9', glow: '#bae6fd', style: 'aura' },
      stackable: false,
    },
    // 4. ICE SET — Bastião de Crioursa (Crioursa Heroica Nv. 80): Fortress DEF & HP + solid offense · Trade-off: light -Crit
    {
      id: 'heroic_ice_boots',
      name: 'Botas de Permafrost',
      description: 'Set Heroico do Gelo (Crioursa): blindagem glacial pesada de alta defesa e ataque, reduzindo leve crítico.',
      category: 'boots',
      rarity: 'epic',
      heroicSet: 'ice',
      itemLevel: 63,
      requiredLevel: 55,
      value: 88000,
      icon: '🥾',
      spriteUrl: '/assets/sprites/items/heroic/heroic_ice_boots.png',
      color: '#c084fc',
      stats: { def: 114, maxHp: 580, atk: 36, matk: 36, speed: 0.95, critChance: -0.04 },
      visual: { primary: '#3b82f6', secondary: '#1e3a8a', glow: '#e0f2fe' },
      stackable: false,
    },
    {
      id: 'heroic_ice_cloak',
      name: 'Pele Polar da Matriarca',
      description: 'Set Heroico do Gelo (Crioursa): manto espesso de pele branca e estalactites de defesa superior.',
      category: 'cloak',
      rarity: 'epic',
      heroicSet: 'ice',
      itemLevel: 63,
      requiredLevel: 55,
      value: 92000,
      icon: '🧣',
      spriteUrl: '/assets/sprites/items/heroic/heroic_ice_cloak.png',
      color: '#c084fc',
      stats: { def: 118, maxHp: 540, maxMp: 360, atk: 68, matk: 68, critChance: -0.04 },
      visual: { primary: '#60a5fa', secondary: '#1e3a8a', glow: '#f8fafc', style: 'cape' },
      stackable: false,
    },
    {
      id: 'heroic_ice_accessory',
      name: 'Prisma da Nevasca Eterna',
      description: 'Set Heroico do Gelo (Crioursa): cristal hexagonal que ergue barreira gélida com leve perda de crítico.',
      category: 'accessory',
      rarity: 'epic',
      heroicSet: 'ice',
      itemLevel: 63,
      requiredLevel: 55,
      value: 94000,
      icon: '❄️',
      spriteUrl: '/assets/sprites/items/heroic/heroic_ice_accessory.png',
      color: '#c084fc',
      stats: { def: 102, maxHp: 620, maxMp: 320, atk: 88, matk: 88, critChance: -0.04 },
      visual: { primary: '#93c5fd', glow: '#ffffff', style: 'relic' },
      stackable: false,
    },
    {
      id: 'heroic_ice_helm',
      name: 'Elmo da Geada Perpétua',
      description: 'Lendário Heroico do Gelo (Crioursa): elmo chifrudo de gelo sólido com defesa, vida e poder elevados.',
      category: 'helm',
      rarity: 'legendary',
      heroicSet: 'ice',
      itemLevel: 68,
      requiredLevel: 55,
      value: 162000,
      icon: '🪖',
      spriteUrl: '/assets/sprites/items/heroic/heroic_ice_helm.png',
      color: '#f97316',
      stats: { def: 158, maxHp: 840, maxMp: 260, atk: 68, matk: 68, critChance: -0.05 },
      visual: { primary: '#38bdf8', secondary: '#1e3a8a', glow: '#ffffff', style: 'helm' },
      stackable: false,
    },
    {
      id: 'heroic_ice_armor',
      name: 'Baluarte Glacial de Crioursa',
      description: 'Lendário Heroico do Gelo (Crioursa): a maior defesa física de Aethelgard com leve custo de crítico.',
      category: 'armor',
      rarity: 'legendary',
      heroicSet: 'ice',
      itemLevel: 68,
      requiredLevel: 55,
      value: 168000,
      icon: '🧊',
      spriteUrl: '/assets/sprites/items/heroic/heroic_ice_armor.png',
      color: '#f97316',
      stats: { def: 212, maxHp: 1240, maxMp: 280, atk: 72, matk: 72, critChance: -0.05 },
      visual: { primary: '#60a5fa', secondary: '#1e3a8a', glow: '#ffffff' },
      stackable: false,
    },
    // 5. AIR SET — Tempestade de Zefírion (Zefírion Heroico Nv. 80): Extreme Speed, Crit & Offense · Trade-off: light -Max HP
    {
      id: 'heroic_air_helm',
      name: 'Elmo Alado do Ciclone',
      description: 'Set Heroico do Ar (Zefírion): asas celestes ampliam velocidade, ataque e críticos com leve custo de HP.',
      category: 'helm',
      rarity: 'epic',
      heroicSet: 'air',
      itemLevel: 63,
      requiredLevel: 55,
      value: 92000,
      icon: '🪖',
      spriteUrl: '/assets/sprites/items/heroic/heroic_air_helm.png',
      color: '#c084fc',
      stats: { speed: 0.55, critChance: 0.21, atk: 88, matk: 88, def: 84, maxMp: 240, maxHp: -140 },
      visual: { primary: '#9333ea', secondary: '#3b0764', glow: '#fef08a', style: 'crown' },
      stackable: false,
    },
    {
      id: 'heroic_air_boots',
      name: 'Grevas do Relâmpago de Zefírion',
      description: 'Set Heroico do Ar (Zefírion): velocidade e precisão fulminantes com leve custo de vitalidade.',
      category: 'boots',
      rarity: 'epic',
      heroicSet: 'air',
      itemLevel: 63,
      requiredLevel: 55,
      value: 94000,
      icon: '⚡',
      spriteUrl: '/assets/sprites/items/heroic/heroic_air_boots.png',
      color: '#c084fc',
      stats: { speed: 1.45, critChance: 0.2, atk: 58, matk: 58, def: 74, maxHp: -140 },
      visual: { primary: '#a855f7', secondary: '#4c1d95', glow: '#fef08a' },
      stackable: false,
    },
    {
      id: 'heroic_air_accessory',
      name: 'Amuleto do Olho do Furacão',
      description: 'Set Heroico do Ar (Zefírion): vórtice de raios que acelera ataques e críticos com leve custo de HP.',
      category: 'accessory',
      rarity: 'epic',
      heroicSet: 'air',
      itemLevel: 63,
      requiredLevel: 55,
      value: 96000,
      icon: '🌀',
      spriteUrl: '/assets/sprites/items/heroic/heroic_air_accessory.png',
      color: '#c084fc',
      stats: { speed: 0.65, critChance: 0.24, atk: 124, matk: 124, def: 42, maxMp: 280, maxHp: -160 },
      visual: { primary: '#c084fc', glow: '#38bdf8', style: 'aura' },
      stackable: false,
    },
    {
      id: 'heroic_air_armor',
      name: 'Couraça Etérea das Nuvens',
      description: 'Lendário Heroico do Ar (Zefírion): armadura levíssima de tempestade com alta ofensiva, crítico e velocidade.',
      category: 'armor',
      rarity: 'legendary',
      heroicSet: 'air',
      itemLevel: 68,
      requiredLevel: 55,
      value: 164000,
      icon: '🦺',
      spriteUrl: '/assets/sprites/items/heroic/heroic_air_armor.png',
      color: '#f97316',
      stats: { speed: 0.8, critChance: 0.18, atk: 118, matk: 118, def: 118, maxMp: 280, maxHp: -200 },
      visual: { primary: '#a855f7', secondary: '#3b0764', glow: '#fef08a' },
      stackable: false,
    },
    {
      id: 'heroic_air_cloak',
      name: 'Asas Tempestuosas de Zefírion',
      description: 'Lendário Heroico do Ar (Zefírion): aceleração celeste extrema e golpes letais com leve redução de HP máximo.',
      category: 'cloak',
      rarity: 'legendary',
      heroicSet: 'air',
      itemLevel: 68,
      requiredLevel: 55,
      value: 168000,
      icon: '🌪️',
      spriteUrl: '/assets/sprites/items/heroic/heroic_air_cloak.png',
      color: '#f97316',
      stats: { speed: 1.15, critChance: 0.24, atk: 128, matk: 128, def: 78, maxMp: 380, maxHp: -200 },
      visual: { primary: '#c084fc', secondary: '#3b0764', glow: '#fef08a', style: 'cape' },
      stackable: false,
    },
    // 6. FINAL BOSS — Nulívoro Heroico (Nv. 100): 5 Class-Exclusive Heroic Legendary Weapons (ilvl 72)
    {
      id: 'heroic_nul_warrior',
      name: 'Montante da Fissura Heroica',
      description: 'Arma Lendária Heroica do Guerreiro (Nulívoro Nv. 100): poder e vitalidade supremos com leve custo defensivo.',
      category: 'weapon',
      rarity: 'legendary',
      heroicSet: 'nulivoro',
      itemLevel: 72,
      requiredLevel: 55,
      allowedClasses: ['warrior'],
      value: 195000,
      icon: '🗡️',
      spriteUrl: '/assets/sprites/items/heroic/heroic_nul_warrior.png',
      color: '#f97316',
      stats: { atk: 345, maxHp: 560, critChance: 0.24, def: -24 },
      visual: { primary: '#f43f5e', secondary: '#4c0519', glow: '#fde047', style: 'blade' },
      stackable: false,
    },
    {
      id: 'heroic_nul_mage',
      name: 'Cajado do Vazio Heroico',
      description: 'Arma Lendária Heroica do Mago (Nulívoro Nv. 100): poder arcano, mana e crítico supremos com leve custo de HP.',
      category: 'weapon',
      rarity: 'legendary',
      heroicSet: 'nulivoro',
      itemLevel: 72,
      requiredLevel: 55,
      allowedClasses: ['mage'],
      value: 195000,
      icon: '🪄',
      spriteUrl: '/assets/sprites/items/heroic/heroic_nul_mage.png',
      color: '#f97316',
      stats: { matk: 360, maxMp: 640, critChance: 0.26, maxHp: -180 },
      visual: { primary: '#a855f7', secondary: '#2e1065', glow: '#38bdf8', style: 'scepter' },
      stackable: false,
    },
    {
      id: 'heroic_nul_archer',
      name: 'Arco Prismático da Fissura',
      description: 'Arma Lendária Heroica do Arqueiro (Nulívoro Nv. 100): disparos ultrarrápidos e letais com leve custo defensivo.',
      category: 'weapon',
      rarity: 'legendary',
      heroicSet: 'nulivoro',
      itemLevel: 72,
      requiredLevel: 55,
      allowedClasses: ['archer'],
      value: 195000,
      icon: '🏹',
      spriteUrl: '/assets/sprites/items/heroic/heroic_nul_archer.png',
      color: '#f97316',
      stats: { atk: 340, critChance: 0.34, speed: 1.15, def: -26 },
      visual: { primary: '#f59e0b', secondary: '#451a03', glow: '#38bdf8', style: 'bow' },
      stackable: false,
    },
    {
      id: 'heroic_nul_assassin',
      name: 'Garras do Eco Heroico',
      description: 'Arma Lendária Heroica do Assassino (Nulívoro Nv. 100): letalidade e velocidade máximas com leve custo de HP.',
      category: 'weapon',
      rarity: 'legendary',
      heroicSet: 'nulivoro',
      itemLevel: 72,
      requiredLevel: 55,
      allowedClasses: ['assassin'],
      value: 195000,
      icon: '⚔️',
      spriteUrl: '/assets/sprites/items/heroic/heroic_nul_assassin.png',
      color: '#f97316',
      stats: { atk: 350, critChance: 0.36, speed: 1.2, maxHp: -200 },
      visual: { primary: '#ec4899', secondary: '#500724', glow: '#c084fc', style: 'daggers' },
      stackable: false,
    },
    {
      id: 'heroic_nul_healer',
      name: 'Cetro da Aurora Fraturada',
      description: 'Arma Lendária Heroica do Curandeiro (Nulívoro Nv. 100): luz divina, mana e vitalidade supremas com leve custo de velocidade.',
      category: 'weapon',
      rarity: 'legendary',
      heroicSet: 'nulivoro',
      itemLevel: 72,
      requiredLevel: 55,
      allowedClasses: ['healer'],
      value: 195000,
      icon: '✨',
      spriteUrl: '/assets/sprites/items/heroic/heroic_nul_healer.png',
      color: '#f97316',
      stats: { matk: 352, maxHp: 620, maxMp: 660, def: 74, critChance: 0.14, speed: -0.2 },
      visual: { primary: '#fbbf24', secondary: '#78350f', glow: '#ffffff', style: 'scepter' },
      stackable: false,
    },
  ];

  for (const it of endgameItems) {
    catalog[it.id] = it;
  }

  return catalog;
}

export const HEROIC_BOSS_LOOT: Record<
  string,
  { epicIds: string[]; legendaryIds: string[] }
> = {
  boss_cervorion: {
    epicIds: ['heroic_forest_boots', 'heroic_forest_cloak', 'heroic_forest_accessory'],
    legendaryIds: ['heroic_forest_armor', 'heroic_forest_helm'],
  },
  boss_pirofenix: {
    epicIds: ['heroic_fire_boots', 'heroic_fire_helm', 'heroic_fire_cloak'],
    legendaryIds: ['heroic_fire_armor', 'heroic_fire_accessory'],
  },
  boss_leviacral: {
    epicIds: ['heroic_water_boots', 'heroic_water_helm', 'heroic_water_cloak'],
    legendaryIds: ['heroic_water_armor', 'heroic_water_accessory'],
  },
  boss_crioursa: {
    epicIds: ['heroic_ice_boots', 'heroic_ice_cloak', 'heroic_ice_accessory'],
    legendaryIds: ['heroic_ice_helm', 'heroic_ice_armor'],
  },
  boss_zefirion: {
    epicIds: ['heroic_air_helm', 'heroic_air_boots', 'heroic_air_accessory'],
    legendaryIds: ['heroic_air_armor', 'heroic_air_cloak'],
  },
  boss_nulivoro: {
    epicIds: [
      'heroic_forest_boots',
      'heroic_forest_cloak',
      'heroic_forest_accessory',
      'heroic_fire_boots',
      'heroic_fire_helm',
      'heroic_fire_cloak',
      'heroic_water_boots',
      'heroic_water_helm',
      'heroic_water_cloak',
      'heroic_ice_boots',
      'heroic_ice_cloak',
      'heroic_ice_accessory',
      'heroic_air_helm',
      'heroic_air_boots',
      'heroic_air_accessory',
    ],
    legendaryIds: [
      'heroic_nul_warrior',
      'heroic_nul_mage',
      'heroic_nul_archer',
      'heroic_nul_assassin',
      'heroic_nul_healer',
    ],
  },
};

export const ITEMS: Record<string, ItemDef> = buildAllItems();

export function getShopCatalogItemIds(levelRange?: [number, number]): string[] {
  const slotOrder: Record<ItemDef['category'], number> = {
    consumable: 0,
    weapon: 1,
    helm: 2,
    armor: 3,
    cloak: 4,
    boots: 5,
    accessory: 6,
  };
  const rOrder: Record<ItemRarity, number> = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };

  return Object.values(ITEMS)
    .filter((it) => {
      // Epic & Legendary are exclusive Boss / Awakened Mode / Infinite Rift drops
      if (it.rarity === 'epic' || it.rarity === 'legendary') return false;
      if (!levelRange) return true;
      const [minLvl, maxLvl] = levelRange;
      const req = it.requiredLevel ?? 1;
      if (it.category === 'consumable') return req <= maxLvl;
      return req >= minLvl && req <= maxLvl;
    })
    .sort((a, b) => {
      if (a.category === 'consumable' && b.category !== 'consumable') return -1;
      if (a.category !== 'consumable' && b.category === 'consumable') return 1;
      const lvlDiff = (a.requiredLevel ?? 1) - (b.requiredLevel ?? 1);
      if (lvlDiff !== 0) return lvlDiff;
      const rarDiff = rOrder[a.rarity] - rOrder[b.rarity];
      if (rarDiff !== 0) return rarDiff;
      return slotOrder[a.category] - slotOrder[b.category];
    })
    .map((it) => it.id);
}
