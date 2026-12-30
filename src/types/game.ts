export type ClassId = 'warrior' | 'mage' | 'archer' | 'assassin' | 'healer';
export type Gender = 'male' | 'female';
export type ElementalCoreId = 'forest' | 'fire' | 'water' | 'ice' | 'air';
export type BiomeType = ElementalCoreId | 'rift';
export type ScreenMode = 'auth' | 'lobby' | 'create' | 'playing';
export type AuthProvider = 'email' | 'google' | 'apple';
export type FacingDir = 'se' | 'sw' | 'ne' | 'nw';

export type SkillKey = 'W' | 'A' | 'S' | 'D';
export type SkillEffectType =
  | 'melee_strike'
  | 'aoe_self'
  | 'aoe_target'
  | 'projectile'
  | 'dash_strike'
  | 'blink_strike'
  | 'buff_shield'
  | 'buff_stealth'
  | 'buff_haste_backstep'
  | 'heal_self'
  | 'buff_regen'
  | 'poison_shot'
  | 'holy_pillar';

export interface SkillDef {
  id: string;
  key: SkillKey;
  altKey: '1' | '2' | '3' | '4';
  name: string;
  description: string;
  manaCost: number;
  cooldown: number;
  range: number;
  powerMultiplier: number;
  damageType: 'physical' | 'magic' | 'support';
  effectType: SkillEffectType;
  color: string;
  secondaryColor: string;
  requiresTarget: boolean;
  icon: string;
  aoeRadius?: number;
  duration?: number;
  bonusCrit?: number;
  executeThreshold?: number;
  lifestealRatio?: number;
}

export type AttributeKey = 'strength' | 'agility' | 'intellect' | 'stamina' | 'spirit';

export interface AttributePoints {
  strength: number;
  agility: number;
  intellect: number;
  stamina: number;
  spirit: number;
}

export interface StatBlock {
  maxHp: number;
  maxMp: number;
  atk: number;
  matk: number;
  def: number;
  speed: number;
  critChance: number;
  attackRange: number;
  attackCooldown: number;
}

export interface ComputedStats extends StatBlock {
  manaCostMult: number;
  cooldownMult: number;
  hpRegenBonus: number;
  mpRegenBonus: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  title: string;
  description: string;
  roleTag: string;
  primaryColor: string;
  accentColor: string;
  basicAttackType: 'melee' | 'magic_bolt' | 'arrow';
  baseStats: StatBlock;
  growthPerLevel: Partial<StatBlock>;
  skills: [SkillDef, SkillDef, SkillDef, SkillDef];
  startingWeaponId: string;
}

export type ItemCategory =
  | 'consumable'
  | 'weapon'
  | 'armor'
  | 'helm'
  | 'boots'
  | 'cloak'
  | 'accessory';
export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface ItemStats {
  atk?: number;
  matk?: number;
  def?: number;
  maxHp?: number;
  maxMp?: number;
  critChance?: number;
  speed?: number;
  healHp?: number;
  restoreMp?: number;
}

export interface ItemVisual {
  primary: string;
  secondary?: string;
  glow?: string;
  style?: 'hood' | 'crown' | 'helm' | 'cape' | 'aura' | 'relic' | 'blade' | 'bow' | 'daggers' | 'scepter';
}

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  rarity: ItemRarity;
  allowedClasses?: ClassId[];
  itemLevel?: number;
  requiredLevel?: number;
  value: number;
  icon: string;
  spriteUrl?: string;
  heroicSet?: 'forest' | 'fire' | 'water' | 'ice' | 'air' | 'nulivoro';
  color: string;
  stats: ItemStats;
  visual?: ItemVisual;
  stackable: boolean;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
}

export type EquipmentSlotKey = 'helm' | 'armor' | 'boots' | 'weapon' | 'cloak' | 'accessory';

export interface EquipmentState {
  helm: string | null;
  armor: string | null;
  boots: string | null;
  weapon: string | null;
  cloak: string | null;
  accessory: string | null;
}

export type MonsterSpecies =
  | 'musgolobo'
  | 'vesparco'
  | 'cascopedra'
  | 'boss_cervorion'
  | 'cinzalamandra'
  | 'escorpibrasa'
  | 'ignitauro'
  | 'boss_pirofenix'
  | 'sapomares'
  | 'arraialuz'
  | 'caranguejalga'
  | 'boss_leviacral'
  | 'rapogelo'
  | 'corujalgida'
  | 'mamutegelo'
  | 'boss_crioursa'
  | 'linxvento'
  | 'falcaotrovao'
  | 'grifonuvem'
  | 'boss_zefirion'
  | 'boss_nulivoro';

export interface MonsterDropEntry {
  itemId: string;
  chance: number;
}

export interface MonsterDef {
  id: MonsterSpecies;
  name: string;
  title: string;
  biome: BiomeType;
  description: string;
  level: number;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  aggroRange: number;
  attackRange: number;
  attackCooldown: number;
  attackStyle: 'melee' | 'ranged' | 'heavy_aoe';
  xpReward: number;
  goldMin: number;
  goldMax: number;
  respawnSeconds: number;
  scale: number;
  isBoss?: boolean;
  grantsCore?: ElementalCoreId;
  isFinalBoss?: boolean;
  drops: MonsterDropEntry[];
}

export interface MonsterEntity {
  uid: string;
  defId: MonsterSpecies;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  attackTimer: number;
  hitFlash: number;
  stunTimer: number;
  slowTimer: number;
  poisonTimer: number;
  poisonTickTimer: number;
  poisonDamage: number;
  facing: FacingDir;
  animTime: number;
  isMoving?: boolean;
  attackAnimTimer?: number;
  deathAnimTimer?: number;
  bossSpecialTimer?: number;
  bossEnraged?: boolean;
  isAwakened?: boolean;
  heroicLevel?: number;
  isPacified?: boolean;
  isSummonedMinion?: boolean;
  riftLevel?: number;
  riftAtkScale?: number;
  wanderTargetX: number;
  wanderTargetY: number;
  wanderCooldown: number;
}

export type NpcRole = 'quest' | 'merchant';
export type NpcSpriteKey =
  | 'elder'
  | 'merchant'
  | 'smith'
  | 'fire_merchant'
  | 'water_guardian'
  | 'water_merchant'
  | 'ice_guardian'
  | 'ice_merchant'
  | 'air_guardian'
  | 'air_merchant';

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  x: number;
  y: number;
  greeting: string;
  shopItemIds?: string[];
  shopLevelRange?: [number, number];
  spriteKey: NpcSpriteKey;
}

export interface ChestDef {
  id: string;
  name: string;
  x: number;
  y: number;
  gold: number;
  itemIds: string[];
  tier: 'wood' | 'runic';
}

export interface ChestEntity extends ChestDef {
  opened: boolean;
}

export interface FloorDrop {
  uid: string;
  x: number;
  y: number;
  itemId?: string;
  gold?: number;
  label: string;
  color: string;
  isInitial: boolean;
  bobOffset: number;
  age?: number;
  maxAge?: number;
}

export type TileType =
  | 'grass'
  | 'grass_flower'
  | 'dirt_path'
  | 'stone_camp'
  | 'water'
  | 'bridge'
  | 'ruins'
  | 'portal'
  | 'ash_ground'
  | 'scorched_crack'
  | 'obsidian_path'
  | 'obsidian_camp'
  | 'lava'
  | 'basalt_bridge'
  | 'volcanic_ruins'
  | 'coral_sand'
  | 'shallow_water'
  | 'deep_abyss'
  | 'coral_bridge'
  | 'coral_camp'
  | 'sunken_ruins'
  | 'abyssal_path'
  | 'snow_ground'
  | 'ice_sheet'
  | 'frozen_chasm'
  | 'ice_bridge'
  | 'frost_camp'
  | 'glacial_ruins'
  | 'snow_path'
  | 'cloud_stone'
  | 'wind_stream'
  | 'sky_void'
  | 'sky_bridge'
  | 'celestial_camp'
  | 'sky_ruins'
  | 'golden_path'
  | 'rift_floor'
  | 'rift_void';

export interface MapProp {
  kind:
    | 'tree_oak'
    | 'tree_pine'
    | 'rock'
    | 'mushroom'
    | 'campfire'
    | 'pillar'
    | 'portal_arch'
    | 'charred_tree'
    | 'obsidian_spire'
    | 'lava_rock'
    | 'ember_crystal'
    | 'brazier'
    | 'coral_tree'
    | 'sea_anemone'
    | 'abyss_crystal'
    | 'water_lantern'
    | 'pine_snow'
    | 'ice_crystal'
    | 'frost_brazier'
    | 'snow_boulder'
    | 'sky_tree'
    | 'storm_obelisk'
    | 'celestial_brazier'
    | 'fracture_altar';
  x: number;
  y: number;
  blocksMovement: boolean;
}

export interface PortalDef {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  targetMapId: string;
  targetX: number;
  targetY: number;
  minLevel: number;
  unlockGold: number;
  requireMainQuestsBiome?: BiomeType;
  requireCore?: ElementalCoreId;
  requireDefeatedFinalBoss?: boolean;
  accentColor: string;
  lockedByRoadmap?: boolean;
}

export interface MonsterSpawnPoint {
  uid: string;
  defId: MonsterSpecies;
  x: number;
  y: number;
}

export interface MapDef {
  id: string;
  name: string;
  subtitle: string;
  biome: BiomeType;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  campCenterX: number;
  campCenterY: number;
  tiles: TileType[][];
  props: MapProp[];
  npcs: NpcDef[];
  chests: ChestDef[];
  initialDrops: Omit<FloorDrop, 'bobOffset'>[];
  monsterSpawns: MonsterSpawnPoint[];
  portals: PortalDef[];
}

export interface BuffState {
  shieldTimer: number;
  shieldDefBonus: number;
  stealthTimer: number;
  hasteTimer: number;
  regenTimer: number;
  regenTickTimer: number;
}

export type QuestStatus = 'available' | 'active' | 'completed';
export type QuestKind = 'main' | 'side';

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  giverNpcId: string;
  biome: BiomeType;
  kind: QuestKind;
  targetMonsterSpecies?: MonsterSpecies; // omitted = any monster
  monstersRequired: number;
  chestsRequired: number;
  rewardXp: number;
  rewardGold: number;
  rewardItemId?: string;
  rewardItemQty?: number;
}

export interface QuestProgress {
  questId: string;
  status: QuestStatus;
  monstersDefeated: number;
  chestsOpened: number;
}

export interface LegacyQuestState {
  accepted: boolean;
  completed: boolean;
  monstersDefeated: number;
  monstersRequired: number;
  chestsOpened: number;
  chestsRequired: number;
}

export interface BestiaryEntry {
  seen: boolean;
  kills: number;
  claimedTier: number; // 0..5
}

export type BestiaryState = Record<MonsterSpecies, BestiaryEntry>;

export interface QuestState {
  accepted: boolean;
  completed: boolean;
  monstersDefeated: number;
  monstersRequired: number;
  chestsOpened: number;
  chestsRequired: number;
}

export interface PlayerState {
  name: string;
  gender: Gender;
  classId: ClassId;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  x: number;
  y: number;
  hp: number;
  mp: number;
  facing: FacingDir;
  animTime: number;
  isMoving: boolean;
  moveTarget: { x: number; y: number } | null;
  basicAttackTimer: number;
  skillCooldowns: Record<string, number>;
  hitFlash: number;
  attackAnimTimer: number;
  attackAnimDuration: number;
  attackAnimKind: 'attack1' | 'attack2' | 'attack3' | 'block';
  attackComboIndex: number;
  deadTimer: number;
  buffs: BuffState;
  inventory: InventorySlot[];
  bagCapacity: number;
  equipment: EquipmentState;
  attributes: AttributePoints;
  unspentAttributePoints: number;
  respecCount: number;
  quickHpPotionId?: string | null;
  quickMpPotionId?: string | null;
}

export type TargetKind = 'monster' | 'npc' | 'chest' | 'drop' | 'portal';

export interface TargetRef {
  kind: TargetKind;
  id: string;
}

export interface Projectile {
  id: string;
  fromPlayer: boolean;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  targetUid?: string;
  speed: number;
  damage: number;
  isCrit: boolean;
  color: string;
  secondaryColor: string;
  aoeRadius?: number;
  applyPoison?: boolean;
  sourceSpecies?: MonsterSpecies;
  style: 'bolt' | 'arrow' | 'fireball' | 'spore' | 'holy';
}

export interface BossTelegraph {
  id: string;
  x: number;
  y: number;
  radius: number;
  age: number;
  duration: number;
  damage: number;
  color: string;
  secondaryColor: string;
  label: string;
  effectStatus?: 'slow' | 'stun';
  sourceSpecies: MonsterSpecies;
}

export interface SpellEffect {
  x: number;
  y: number;
  radius: number;
  color: string;
  secondaryColor: string;
  age: number;
  duration: number;
  kind: 'ring' | 'slash' | 'pillar' | 'heal' | 'nova' | 'click_marker';
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  age: number;
  maxAge: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
  scale: number;
}

export type AchievementId = 'campaign_normal' | 'campaign_heroic';

export interface HeroicCampaignProgress {
  mapId: string;
  x: number;
  y: number;
  quests: QuestProgress[];
  unlockedPortalIds: string[];
  collectedCores: ElementalCoreId[];
  openedChestIds: string[];
  collectedInitialDropIds: string[];
  defeatedFinalBoss: boolean;
  playTimeSeconds: number;
  coreSplits: Partial<Record<ElementalCoreId, number>>;
  questSplits: Record<string, number>;
}

export interface SaveData {
  version: number;
  savedAt: string;
  mapId: string;
  player: {
    name: string;
    gender: Gender;
    classId: ClassId;
    level: number;
    xp: number;
    xpToNext: number;
    gold: number;
    x: number;
    y: number;
    hp: number;
    mp: number;
    inventory: InventorySlot[];
    bagCapacity?: number;
    equipment: EquipmentState;
    attributes?: AttributePoints;
    unspentAttributePoints?: number;
    respecCount?: number;
    quickHpPotionId?: string | null;
    quickMpPotionId?: string | null;
  };
  openedChestIds: string[];
  collectedInitialDropIds: string[];
  unlockedPortalIds?: string[];
  collectedCores?: ElementalCoreId[];
  defeatedFinalBoss?: boolean;
  awakenedMode?: boolean;
  heroicProgress?: HeroicCampaignProgress;
  achievements?: AchievementId[];
  bestRiftFloor?: number;
  bestHighlanderFloor?: number;
  riftLegendaryPity?: number;
  playTimeSeconds?: number;
  coreSplits?: Partial<Record<ElementalCoreId, number>>;
  questSplits?: Record<string, number>;
  quest?: QuestState;
  quests?: QuestProgress[];
  bestiary?: Partial<BestiaryState>;
  appliedBonuses?: string[];
}

export type CampaignMode = 'normal' | 'awakened';
export type RiftMode = 'timed' | 'highlander';

export interface CampaignRunRecord {
  id: string;
  accountId: string;
  characterId: string;
  characterName: string;
  classId: ClassId;
  gender: Gender;
  level: number;
  mode: CampaignMode;
  totalSeconds: number;
  coreSplits: Partial<Record<ElementalCoreId, number>>;
  questSplits: Record<string, number>;
  completedAt: string;
}

export interface CharacterRecord extends SaveData {
  characterId: string;
  accountId: string;
  createdAt: string;
}

export interface GlobalCampaignEntry {
  id: string;
  userId: string;
  playerName: string;
  characterId: string;
  characterName: string;
  classId: ClassId;
  gender: Gender;
  level: number;
  mode: CampaignMode;
  totalSeconds: number;
  completedAt: string;
}

export interface GlobalRiftEntry {
  characterId: string;
  userId: string;
  playerName: string;
  characterName: string;
  classId: ClassId;
  level: number;
  mode: RiftMode;
  bestFloor: number;
  updatedAt: string;
}

export interface AccountRecord {
  id: string;
  email: string;
  displayName: string;
  provider: AuthProvider;
  passwordHash?: string;
  isCloud?: boolean;
  createdAt: string;
  characters: CharacterRecord[];
  campaignRecords?: CampaignRunRecord[];
}
