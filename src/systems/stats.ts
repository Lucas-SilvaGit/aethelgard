import { CLASSES } from '../data/classes';
import { ITEMS } from '../data/items';
import type { ComputedStats, PlayerState } from '../types/game';

export const MAX_PLAYER_LEVEL = 60;

export function xpNeededForLevel(level: number): number {
  const n = Math.max(1, level);
  // Smooth MMORPG polynomial curve so leveling stays ~10-18 kills per level across all biomes (1 -> 60)
  return Math.round(90 + (n - 1) * 75 + Math.pow(n - 1, 2.35) * 8);
}

export function computePlayerStats(player: PlayerState): ComputedStats {
  const cls = CLASSES[player.classId];
  const lvlBonus = Math.max(0, player.level - 1);
  const attrs = player.attributes;

  let maxHp = cls.baseStats.maxHp + (cls.growthPerLevel.maxHp ?? 0) * lvlBonus;
  let maxMp = cls.baseStats.maxMp + (cls.growthPerLevel.maxMp ?? 0) * lvlBonus;
  let atk = cls.baseStats.atk + (cls.growthPerLevel.atk ?? 0) * lvlBonus;
  let matk = cls.baseStats.matk + (cls.growthPerLevel.matk ?? 0) * lvlBonus;
  let def = cls.baseStats.def + (cls.growthPerLevel.def ?? 0) * lvlBonus;
  let speed = cls.baseStats.speed;
  let critChance = cls.baseStats.critChance + (cls.growthPerLevel.critChance ?? 0) * lvlBonus;
  let attackCooldown = cls.baseStats.attackCooldown;

  // Equipped gear bonuses
  const equippedIds = [
    player.equipment.helm,
    player.equipment.armor,
    player.equipment.boots,
    player.equipment.weapon,
    player.equipment.cloak,
    player.equipment.accessory,
  ];

  for (const id of equippedIds) {
    if (!id) continue;
    const item = ITEMS[id];
    if (!item) continue;
    atk += item.stats.atk ?? 0;
    matk += item.stats.matk ?? 0;
    def += item.stats.def ?? 0;
    maxHp += item.stats.maxHp ?? 0;
    maxMp += item.stats.maxMp ?? 0;
    critChance += item.stats.critChance ?? 0;
    speed += item.stats.speed ?? 0;
  }

  // Primary WoW Attribute per-point gains
  atk += attrs.strength * 2 + attrs.agility * 1.5;
  matk += attrs.intellect * 2.5 + attrs.spirit * 1.0;
  def += attrs.strength * 0.5 + attrs.stamina * 0.8;
  maxHp += attrs.stamina * 14;
  maxMp += attrs.intellect * 10 + attrs.spirit * 8;
  critChance += attrs.agility * 0.01 + attrs.intellect * 0.004;
  speed += attrs.agility * 0.04;

  let manaCostMult = 1;
  let cooldownMult = 1;
  let hpRegenBonus = attrs.spirit * 0.35;
  let mpRegenBonus = attrs.spirit * 0.45;

  // Strength milestone passives (5 / 10 / 15)
  if (attrs.strength >= 15) {
    atk *= 1.15;
  } else if (attrs.strength >= 5) {
    atk *= 1.08;
  }
  if (attrs.strength >= 10) {
    critChance += 0.05;
  }

  // Agility milestone passives (5 / 10 / 15)
  if (attrs.agility >= 15) {
    attackCooldown *= 0.82;
  } else if (attrs.agility >= 5) {
    attackCooldown *= 0.9;
  }
  if (attrs.agility >= 10) {
    critChance += 0.06;
  }

  // Intellect milestone passives (5 / 10 / 15)
  if (attrs.intellect >= 15) {
    manaCostMult = 0.78;
    matk *= 1.15;
  } else {
    if (attrs.intellect >= 5) manaCostMult = 0.88;
    if (attrs.intellect >= 10) matk *= 1.1;
  }

  // Stamina milestone passives (5 / 10 / 15)
  if (attrs.stamina >= 15) {
    maxHp *= 1.2;
  } else if (attrs.stamina >= 5) {
    maxHp *= 1.1;
  }
  if (attrs.stamina >= 10) {
    def += 6;
  }

  // Spirit milestone passives (5 / 10 / 15)
  if (attrs.spirit >= 15) {
    cooldownMult = 0.82;
    hpRegenBonus *= 1.5;
    mpRegenBonus *= 1.5;
  } else {
    if (attrs.spirit >= 5) {
      hpRegenBonus *= 1.3;
      mpRegenBonus *= 1.3;
    }
    if (attrs.spirit >= 10) {
      cooldownMult = 0.9;
    }
  }

  // Active combat buffs
  if (player.buffs.shieldTimer > 0) {
    def += player.buffs.shieldDefBonus;
  }
  if (player.buffs.hasteTimer > 0) {
    speed *= 1.38;
  }
  if (player.buffs.stealthTimer > 0) {
    speed *= 1.25;
  }

  return {
    maxHp: Math.max(100, Math.round(maxHp)),
    maxMp: Math.max(40, Math.round(maxMp)),
    atk: Math.max(1, Math.round(atk)),
    matk: Math.max(1, Math.round(matk)),
    def: Math.max(0, Math.round(def)),
    speed: Math.max(1.8, speed),
    critChance: Math.max(0, Math.min(0.85, critChance)),
    attackRange: cls.baseStats.attackRange,
    attackCooldown: Math.max(0.35, attackCooldown),
    manaCostMult,
    cooldownMult,
    hpRegenBonus,
    mpRegenBonus,
  };
}
