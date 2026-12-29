import type { BestiaryState, MonsterSpecies } from '../types/game';

export interface BestiaryTierDef {
  tier: number;
  grade: string;
  name: string;
  killsRequired: number;
  color: string;
  damageBonus: number;
  damageReduction: number;
  goldBonus: number;
  dropChanceBonus: number;
  xpBonus: number;
  rewardXp: number;
  rewardGold: number;
  rewardAttrPoints: number;
  summary: string;
}

export const BESTIARY_TIERS: BestiaryTierDef[] = [
  {
    tier: 1,
    grade: 'C',
    name: 'Bronze',
    killsRequired: 10,
    color: '#cd7f32',
    damageBonus: 0.05,
    damageReduction: 0,
    goldBonus: 0,
    dropChanceBonus: 0,
    xpBonus: 0,
    rewardXp: 80,
    rewardGold: 60,
    rewardAttrPoints: 0,
    summary: '+5% dano vs. espécie · Revela taxas de drop (%)',
  },
  {
    tier: 2,
    grade: 'B',
    name: 'Prata',
    killsRequired: 50,
    color: '#cbd5e1',
    damageBonus: 0.05,
    damageReduction: 0.08,
    goldBonus: 0.1,
    dropChanceBonus: 0,
    xpBonus: 0,
    rewardXp: 220,
    rewardGold: 160,
    rewardAttrPoints: 1,
    summary: '-8% dano recebido · +10% Ouro da espécie',
  },
  {
    tier: 3,
    grade: 'A',
    name: 'Ouro',
    killsRequired: 100,
    color: '#fbbf24',
    damageBonus: 0.12,
    damageReduction: 0.08,
    goldBonus: 0.1,
    dropChanceBonus: 0.15,
    xpBonus: 0,
    rewardXp: 450,
    rewardGold: 350,
    rewardAttrPoints: 1,
    summary: '+12% dano vs. espécie · +15% chance de drop',
  },
  {
    tier: 4,
    grade: 'A+',
    name: 'Platina',
    killsRequired: 250,
    color: '#38bdf8',
    damageBonus: 0.18,
    damageReduction: 0.15,
    goldBonus: 0.15,
    dropChanceBonus: 0.2,
    xpBonus: 0.25,
    rewardXp: 900,
    rewardGold: 700,
    rewardAttrPoints: 2,
    summary: '+18% dano · -15% dano recebido · +25% XP da espécie',
  },
  {
    tier: 5,
    grade: 'S',
    name: 'Mestre',
    killsRequired: 500,
    color: '#c084fc',
    damageBonus: 0.25,
    damageReduction: 0.2,
    goldBonus: 0.25,
    dropChanceBonus: 0.3,
    xpBonus: 0.35,
    rewardXp: 2000,
    rewardGold: 1500,
    rewardAttrPoints: 3,
    summary: '+25% dano · -20% dano recebido · +30% drop · Título Mestre',
  },
];

export const ALL_MONSTER_SPECIES: MonsterSpecies[] = [
  'musgolobo',
  'vesparco',
  'cascopedra',
  'boss_cervorion',
  'cinzalamandra',
  'escorpibrasa',
  'ignitauro',
  'boss_pirofenix',
  'sapomares',
  'arraialuz',
  'caranguejalga',
  'boss_leviacral',
  'rapogelo',
  'corujalgida',
  'mamutegelo',
  'boss_crioursa',
  'linxvento',
  'falcaotrovao',
  'grifonuvem',
  'boss_zefirion',
  'boss_nulivoro',
];

export function createInitialBestiary(): BestiaryState {
  const state = {} as BestiaryState;
  for (const sp of ALL_MONSTER_SPECIES) {
    state[sp] = { seen: false, kills: 0, claimedTier: 0 };
  }
  return state;
}

export function getBestiaryTierLevel(kills: number): number {
  let tier = 0;
  for (const t of BESTIARY_TIERS) {
    if (kills >= t.killsRequired) tier = t.tier;
  }
  return tier;
}

export function getBestiaryTierDef(tier: number): BestiaryTierDef | null {
  if (tier <= 0) return null;
  return BESTIARY_TIERS.find((t) => t.tier === tier) ?? null;
}

export function getNextBestiaryTierDef(kills: number): BestiaryTierDef | null {
  return BESTIARY_TIERS.find((t) => kills < t.killsRequired) ?? null;
}

export function getSpeciesMasteryBonuses(kills: number): {
  tier: number;
  damageBonus: number;
  damageReduction: number;
  goldBonus: number;
  dropChanceBonus: number;
  xpBonus: number;
} {
  const tier = getBestiaryTierLevel(kills);
  const def = getBestiaryTierDef(tier);
  if (!def) {
    return {
      tier: 0,
      damageBonus: 0,
      damageReduction: 0,
      goldBonus: 0,
      dropChanceBonus: 0,
      xpBonus: 0,
    };
  }
  return {
    tier: def.tier,
    damageBonus: def.damageBonus,
    damageReduction: def.damageReduction,
    goldBonus: def.goldBonus,
    dropChanceBonus: def.dropChanceBonus,
    xpBonus: def.xpBonus,
  };
}
