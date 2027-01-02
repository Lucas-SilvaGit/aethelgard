import {
  attributePointsForLevel,
  computeRespecCost,
  EMPTY_ATTRIBUTES,
  totalAttributePointsEarnedByLevel,
  totalSpentAttributePoints,
} from '../data/attributes';
import {
  ALL_MONSTER_SPECIES,
  BESTIARY_TIERS,
  createInitialBestiary,
  getBestiaryTierLevel,
  getSpeciesMasteryBonuses,
} from '../data/bestiary';
import { CLASSES } from '../data/classes';
import {
  BAG_EXPANSION_STEP,
  BASE_BAG_SLOTS,
  getNextBagExpansionCost,
  HEROIC_BOSS_LOOT,
  ITEMS,
  MAX_ITEM_STACK,
} from '../data/items';
import { ALL_MAPS, CAMP_SAFE_RADIUS, FOREST_MAP, getMapById, PORTAL_SAFE_RADIUS } from '../data/maps';
import { MONSTERS } from '../data/monsters';
import {
  createInitialQuests,
  getMainQuestsForBiome,
  getQuestDef,
  isQuestReadyToTurnIn,
  QUESTS,
} from '../data/quests';
import {
  createNewCharacterId,
  getAccountById,
  MAX_CHARACTERS_PER_ACCOUNT,
  recordAccountCampaignRun,
  saveCharacterForAccount,
} from '../systems/accounts';
import { computePlayerStats, MAX_PLAYER_LEVEL, xpNeededForLevel } from '../systems/stats';
import type {
  AchievementId,
  AttributeKey,
  BestiaryState,
  BossTelegraph,
  CampaignMode,
  CampaignRunRecord,
  CharacterRecord,
  ChestEntity,
  ClassId,
  ElementalCoreId,
  EquipmentState,
  ItemDef,
  FloatingText,
  FloorDrop,
  Gender,
  HeroicCampaignProgress,
  ItemRarity,
  MapDef,
  MonsterEntity,
  MonsterSpecies,
  NpcDef,
  Particle,
  PlayerState,
  PortalDef,
  Projectile,
  QuestProgress,
  RiftMode,
  SaveData,
  SkillDef,
  SkillKey,
  SpellEffect,
  TargetRef,
} from '../types/game';
import { sound } from './audio';
import { distance, getFacing, screenToWorld, worldToScreen } from './iso';
import { renderGameFrame } from './renderer';

export const MIN_CAMERA_ZOOM = 0.75;
export const MAX_CAMERA_ZOOM = 2.4;
const ZOOM_STORAGE_KEY = 'aethelgard_camera_zoom_v1';
const SPACE_INTERACT_RADIUS = 10.5;
const SPACE_CYCLE_RESET_SEC = 2.5;
const DROP_DESPAWN_SECONDS = 45;
const RARE_DROP_DESPAWN_SECONDS = 90;
const MAX_DYNAMIC_FLOOR_DROPS = 45;
const PLAYER_DEATH_RESPAWN_SECONDS = 3.0;
const RIFT_FLOOR_DURATION_SECONDS = 30.0;
const RIFT_INTERMISSION_SECONDS = 5.0;
const RIFT_LEVEL_STEP = 10;

export interface GameSnapshot {
  map: MapDef;
  player: PlayerState;
  stats: ReturnType<typeof computePlayerStats>;
  selectedTarget: TargetRef | null;
  selectedMonster: MonsterEntity | null;
  selectedNpc: NpcDef | null;
  selectedChest: ChestEntity | null;
  selectedDrop: FloorDrop | null;
  selectedPortal: PortalDef | null;
  quests: QuestProgress[];
  bestiary: BestiaryState;
  activeNpc: NpcDef | null;
  activePortal: PortalDef | null;
  unlockedPortalIds: string[];
  collectedCores: ElementalCoreId[];
  defeatedFinalBoss: boolean;
  awakenedMode: boolean;
  achievements: AchievementId[];
  bestRiftFloor: number;
  bestHighlanderFloor: number;
  riftLegendaryPity: number;
  riftMode: RiftMode;
  riftFloor: number;
  riftFloorTimer: number;
  riftWaveRemaining: number;
  activeBoss: {
    name: string;
    title: string;
    level: number;
    hp: number;
    maxHp: number;
    awakened: boolean;
    enraged: boolean;
    sealed: boolean;
    pacified: boolean;
    isFinal: boolean;
  } | null;
  openModal: 'none' | 'inventory' | 'character' | 'quests' | 'bestiary' | 'pause' | 'npc' | 'portal' | 'victory';
  victorySummary: {
    record: CampaignRunRecord;
    rank: number;
    top5: CampaignRunRecord[];
  } | null;
  toast: string | null;
  muted: boolean;
  zoom: number;
}

export class GameEngine {
  public map: MapDef = FOREST_MAP;
  public player!: PlayerState;
  public monsters: MonsterEntity[] = [];
  public chests: ChestEntity[] = [];
  public drops: FloorDrop[] = [];
  public projectiles: Projectile[] = [];
  public bossTelegraphs: BossTelegraph[] = [];
  public effects: SpellEffect[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public quests: QuestProgress[] = [];
  public bestiary: BestiaryState = createInitialBestiary();

  public camX = 7.5;
  public camY = 16.2;
  public zoom = 1.0;
  public targetZoom = 1.0;
  public time = 0;

  public selectedTarget: TargetRef | null = null;
  public hoveredTarget: TargetRef | null = null;
  public hoverWorld: { x: number; y: number } | null = null;
  public activeNpcId: string | null = null;
  public activePortalId: string | null = null;
  public openModal: GameSnapshot['openModal'] = 'none';

  private keysDown = new Set<string>();
  private autoChaseMonster = false;
  private pendingSkill: SkillDef | null = null;
  private spaceCycleVisited = new Set<string>();
  private lastSpaceCycleTime = -999;
  private openedChestIds = new Set<string>();
  private collectedInitialDropIds = new Set<string>();
  private unlockedPortalIds = new Set<string>();
  private collectedCores = new Set<ElementalCoreId>();
  private defeatedFinalBoss = false;
  private normalDefeatedFinalBoss = false;
  private normalCampaignCache: HeroicCampaignProgress | null = null;
  private heroicCampaignCache: HeroicCampaignProgress | null = null;
  private achievements = new Set<AchievementId>();
  private finalBossDuelActive = false;
  private stashedMonstersDuringDuel: MonsterEntity[] = [];
  private awakenedMode = false;
  private bestRiftFloor = 0;
  private bestHighlanderFloor = 0;
  private riftLegendaryPity = 0;
  private lastRewardedRiftFloor = 0;
  private riftMode: RiftMode = 'timed';
  private riftFloor = 0;
  private riftFloorTimer = 0;
  private riftNextFloorTimer = 0;
  private playTimeSeconds = 0;
  private coreSplits: Partial<Record<ElementalCoreId, number>> = {};
  private questSplits: Record<string, number> = {};
  private awakenedDuelSeconds = 0;
  private victorySummary: {
    record: CampaignRunRecord;
    rank: number;
    top5: CampaignRunRecord[];
  } | null = null;
  private scorchedTickTimer = 0;
  private appliedBonuses = new Set<string>();
  private activeAccountId: string | null = null;
  private activeCharacterId: string | null = null;
  private autoSaveTimer = 0;
  private uidCounter = 1;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private uiNotifyTimer = 0;
  private onUiUpdate: (snap: GameSnapshot) => void;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private running = false;
  private backdropRunning = false;
  private backdropMap: MapDef = FOREST_MAP;
  private lastFrameTime = 0;
  private gameRafId = 0;
  private backdropRafId = 0;

  constructor(canvas: HTMLCanvasElement, onUiUpdate: (snap: GameSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onUiUpdate = onUiUpdate;
    this.restoreSavedZoom();
  }

  private restoreSavedZoom(): void {
    try {
      const saved = Number(localStorage.getItem(ZOOM_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= MIN_CAMERA_ZOOM && saved <= MAX_CAMERA_ZOOM) {
        this.zoom = saved;
        this.targetZoom = saved;
      }
    } catch {
      // Ignore storage errors
    }
  }

  public adjustZoom(delta: number): void {
    if (!this.running || this.openModal !== 'none') return;
    this.setZoom(this.targetZoom + delta);
  }

  public setZoom(value: number): void {
    const clamped = Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, Number(value.toFixed(2))));
    this.targetZoom = clamped;
    try {
      localStorage.setItem(ZOOM_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
    this.notifyUi();
  }

  public handleWheel(e: WheelEvent): void {
    if (!this.running || this.openModal !== 'none') return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.15 : -0.15;
    this.adjustZoom(step);
  }

  private unzoomScreenPoint(sx: number, sy: number, viewW: number, viewH: number): { x: number; y: number } {
    return {
      x: (sx - viewW / 2) / this.zoom + viewW / 2,
      y: (sy - viewH / 2) / this.zoom + viewH / 2,
    };
  }

  public startNewGame(
    accountId: string,
    name: string,
    gender: Gender,
    classId: ClassId
  ): boolean {
    const cleanName = name.trim();
    const cls = CLASSES[classId];
    const account = getAccountById(accountId);
    if (!account || account.characters.length >= MAX_CHARACTERS_PER_ACCOUNT) {
      sound.playError();
      return false;
    }
    if (!cleanName || !cls || (gender !== 'male' && gender !== 'female')) {
      sound.playError();
      return false;
    }

    this.activeAccountId = accountId;
    this.activeCharacterId = createNewCharacterId();
    this.map = FOREST_MAP;
    this.openedChestIds.clear();
    this.collectedInitialDropIds.clear();
    this.unlockedPortalIds.clear();
    this.appliedBonuses = new Set();

    this.player = {
      name: cleanName,
      gender,
      classId,
      level: 1,
      xp: 0,
      xpToNext: xpNeededForLevel(1),
      gold: 45,
      x: this.map.spawnX,
      y: this.map.spawnY,
      hp: cls.baseStats.maxHp,
      mp: cls.baseStats.maxMp,
      facing: 'se',
      animTime: 0,
      isMoving: false,
      moveTarget: null,
      basicAttackTimer: 0,
      skillCooldowns: {},
      hitFlash: 0,
      attackAnimTimer: 0,
      attackAnimDuration: 0.44,
      attackAnimKind: 'attack1',
      attackComboIndex: 0,
      deadTimer: 0,
      buffs: {
        shieldTimer: 0,
        shieldDefBonus: 0,
        stealthTimer: 0,
        hasteTimer: 0,
        regenTimer: 0,
        regenTickTimer: 0,
      },
      inventory: [
        { itemId: 'potion_hp_small', quantity: 3 },
        { itemId: 'potion_mp_small', quantity: 2 },
      ],
      bagCapacity: BASE_BAG_SLOTS,
      equipment: {
        helm: null,
        armor: null,
        boots: null,
        weapon: cls.startingWeaponId,
        cloak: null,
        accessory: null,
      },
      attributes: { ...EMPTY_ATTRIBUTES },
      unspentAttributePoints: 0,
      respecCount: 0,
    };

    const stats = computePlayerStats(this.player);
    this.player.hp = stats.maxHp;
    this.player.mp = stats.maxMp;

    this.quests = createInitialQuests(0);
    this.bestiary = createInitialBestiary();
    this.collectedCores.clear();
    this.defeatedFinalBoss = false;
    this.normalDefeatedFinalBoss = false;
    this.normalCampaignCache = null;
    this.heroicCampaignCache = null;
    this.achievements.clear();
    this.awakenedMode = false;
    this.bestRiftFloor = 0;
    this.bestHighlanderFloor = 0;
    this.riftLegendaryPity = 0;
    this.lastRewardedRiftFloor = 0;
    this.riftMode = 'timed';
    this.riftFloor = 0;
    this.riftFloorTimer = 0;
    this.riftNextFloorTimer = 0;
    this.playTimeSeconds = 0;
    this.coreSplits = {};
    this.questSplits = {};
    this.awakenedDuelSeconds = 0;
    this.victorySummary = null;

    this.syncCurrentVitalsToMax();
    this.resetWorldEntities();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.selectedTarget = null;
    this.openModal = 'none';
    this.activeNpcId = null;
    this.activePortalId = null;

    this.saveGame(false);
    const welcome = this.player.gender === 'female' ? 'Bem-vinda' : 'Bem-vindo';
    this.showToast(`${welcome} ao ${this.map.name}, ${this.player.name}! Fale com o Ancião Eldrin.`);
    this.startLoop();
    this.notifyUi();
    return true;
  }

  public loadFromSave(save: CharacterRecord): void {
    this.activeAccountId = save.accountId;
    this.activeCharacterId = save.characterId;
    this.normalDefeatedFinalBoss = Boolean(save.defeatedFinalBoss);
    this.achievements = new Set(save.achievements ?? []);
    if (this.normalDefeatedFinalBoss) this.achievements.add('campaign_normal');
    if (save.heroicProgress?.defeatedFinalBoss) this.achievements.add('campaign_heroic');

    this.awakenedMode = Boolean(save.awakenedMode && this.normalDefeatedFinalBoss);
    this.bestRiftFloor = Math.max(0, save.bestRiftFloor ?? 0);
    this.bestHighlanderFloor = Math.max(0, save.bestHighlanderFloor ?? 0);
    this.riftLegendaryPity = Math.max(0, save.riftLegendaryPity ?? 0);
    this.lastRewardedRiftFloor = 0;
    this.riftMode = 'timed';
    this.riftFloor = 0;
    this.riftFloorTimer = 0;
    this.riftNextFloorTimer = 0;
    this.awakenedDuelSeconds = 0;
    this.victorySummary = null;
    this.appliedBonuses = new Set(save.appliedBonuses ?? []);

    const normalOpenedSet = new Set(save.openedChestIds ?? []);
    const normalQuests = migrateQuestsFromSave(save, countOpenedChestsByBiome(normalOpenedSet));
    const normalCampaign: HeroicCampaignProgress = {
      mapId: save.mapId,
      x: save.player.x,
      y: save.player.y,
      quests: normalQuests,
      unlockedPortalIds: [...(save.unlockedPortalIds ?? [])],
      collectedCores: [...(save.collectedCores ?? [])],
      openedChestIds: [...(save.openedChestIds ?? [])],
      collectedInitialDropIds: [...(save.collectedInitialDropIds ?? [])],
      defeatedFinalBoss: Boolean(save.defeatedFinalBoss),
      playTimeSeconds: Math.max(0, save.playTimeSeconds ?? 0),
      coreSplits: { ...(save.coreSplits ?? {}) },
      questSplits: { ...(save.questSplits ?? {}) },
    };

    const existingHeroic = save.heroicProgress;
    const freshHeroic: HeroicCampaignProgress = {
      mapId: FOREST_MAP.id,
      x: FOREST_MAP.spawnX,
      y: FOREST_MAP.spawnY,
      quests: createInitialQuests(0),
      unlockedPortalIds: [],
      collectedCores: [],
      openedChestIds: [],
      collectedInitialDropIds: [],
      defeatedFinalBoss: false,
      playTimeSeconds: 0,
      coreSplits: {},
      questSplits: {},
    };
    const heroicCampaign: HeroicCampaignProgress = existingHeroic
      ? {
          ...freshHeroic,
          ...existingHeroic,
          quests:
            Array.isArray(existingHeroic.quests) && existingHeroic.quests.length > 0
              ? existingHeroic.quests.map((q) => ({ ...q }))
              : createInitialQuests(0),
          coreSplits: { ...(existingHeroic.coreSplits ?? {}) },
          questSplits: { ...(existingHeroic.questSplits ?? {}) },
        }
      : freshHeroic;

    const activeCampaign = this.awakenedMode ? heroicCampaign : normalCampaign;
    this.normalCampaignCache = this.awakenedMode ? normalCampaign : null;
    this.heroicCampaignCache = this.awakenedMode ? null : existingHeroic ? heroicCampaign : null;

    this.map = getMapById(activeCampaign.mapId);
    this.openedChestIds = new Set(activeCampaign.openedChestIds);
    this.collectedInitialDropIds = new Set(activeCampaign.collectedInitialDropIds);
    this.unlockedPortalIds = new Set(activeCampaign.unlockedPortalIds);
    this.collectedCores = new Set(activeCampaign.collectedCores);
    this.defeatedFinalBoss = activeCampaign.defeatedFinalBoss;
    this.playTimeSeconds = Math.max(0, activeCampaign.playTimeSeconds);
    this.coreSplits = { ...activeCampaign.coreSplits };
    this.questSplits = { ...activeCampaign.questSplits };
    this.quests = activeCampaign.quests.map((q) => ({ ...q }));

    const loadedAttrs = {
      strength: save.player.attributes?.strength ?? 0,
      agility: save.player.attributes?.agility ?? 0,
      intellect: save.player.attributes?.intellect ?? 0,
      stamina: save.player.attributes?.stamina ?? 0,
      spirit: save.player.attributes?.spirit ?? 0,
    };
    const spent = totalSpentAttributePoints(loadedAttrs);
    const totalEarned = totalAttributePointsEarnedByLevel(save.player.level);
    const unspent =
      save.player.unspentAttributePoints !== undefined
        ? save.player.unspentAttributePoints
        : Math.max(0, totalEarned - spent);

    this.player = {
      name: save.player.name,
      gender: save.player.gender,
      classId: save.player.classId,
      level: save.player.level,
      xp:
        save.player.level >= MAX_PLAYER_LEVEL
          ? xpNeededForLevel(save.player.level)
          : Math.min(save.player.xp, Math.max(0, xpNeededForLevel(save.player.level) - 1)),
      xpToNext: xpNeededForLevel(save.player.level),
      gold: save.player.gold,
      x: activeCampaign.x,
      y: activeCampaign.y,
      hp: save.player.hp,
      mp: save.player.mp,
      facing: 'se',
      animTime: 0,
      isMoving: false,
      moveTarget: null,
      basicAttackTimer: 0,
      skillCooldowns: {},
      hitFlash: 0,
      attackAnimTimer: 0,
      attackAnimDuration: 0.44,
      attackAnimKind: 'attack1',
      attackComboIndex: 0,
      deadTimer: 0,
      buffs: {
        shieldTimer: 0,
        shieldDefBonus: 0,
        stealthTimer: 0,
        hasteTimer: 0,
        regenTimer: 0,
        regenTickTimer: 0,
      },
      inventory: normalizeInventoryStacks(save.player.inventory ?? []),
      bagCapacity: Math.max(BASE_BAG_SLOTS, save.player.bagCapacity ?? BASE_BAG_SLOTS),
      equipment: {
        helm: save.player.equipment?.helm ?? null,
        armor: save.player.equipment?.armor ?? null,
        boots: save.player.equipment?.boots ?? null,
        weapon: save.player.equipment?.weapon ?? null,
        cloak: save.player.equipment?.cloak ?? null,
        accessory: save.player.equipment?.accessory ?? null,
      },
      attributes: loadedAttrs,
      unspentAttributePoints: unspent,
      respecCount: save.player.respecCount ?? 0,
      quickHpPotionId: save.player.quickHpPotionId ?? null,
      quickMpPotionId: save.player.quickMpPotionId ?? null,
    };

    this.bestiary = migrateBestiaryFromSave(save);

    this.syncCurrentVitalsToMax();
    this.resetWorldEntities();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.selectedTarget = null;
    this.openModal = 'none';
    this.activeNpcId = null;
    this.activePortalId = null;

    this.showToast(
      this.awakenedMode
        ? existingHeroic
          ? `🔥 Modo Heroico ativo! Bem-vindo de volta, ${this.player.name}.`
          : `🔥 Nova Jornada no MODO HEROICO iniciada! Chefes Nv. 80, Nulívoro Nv. 100 e relíquias exclusivas por bioma!`
        : `Progresso carregado! Bem-vindo de volta, ${this.player.name}.`
    );
    this.startLoop();
    this.notifyUi();
  }

  private resetWorldEntities(): void {
    this.chests = this.map.chests.map((c) => ({
      ...c,
      opened: this.openedChestIds.has(c.id),
    }));

    this.drops = this.map.initialDrops
      .filter((d) => !this.collectedInitialDropIds.has(d.uid))
      .map((d, i) => ({
        ...d,
        bobOffset: i * 1.4,
      }));

    this.finalBossDuelActive = false;
    this.stashedMonstersDuringDuel = [];
    this.monsters = this.map.monsterSpawns
      .filter((sp) => sp.defId !== 'boss_nulivoro' || this.isFinalBossUnlocked())
      .map((sp) => this.createMonsterFromSpawn(sp.uid, sp.defId, sp.x, sp.y));

    if (this.map.biome === 'rift') {
      this.riftFloor = Math.max(1, this.riftFloor || 1);
      this.riftNextFloorTimer = 0;
      this.lastRewardedRiftFloor = 0;
      this.spawnRiftFloor(this.riftFloor);
    } else {
      this.riftFloor = 0;
      this.riftFloorTimer = 0;
      this.riftNextFloorTimer = 0;
      this.lastRewardedRiftFloor = 0;
    }

    this.projectiles = [];
    this.bossTelegraphs = [];
    this.effects = [];
    this.particles = [];
    this.floatingTexts = [];
    this.autoChaseMonster = false;
    this.pendingSkill = null;
    this.spaceCycleVisited.clear();
    this.lastSpaceCycleTime = -999;
  }

  private createMonsterFromSpawn(
    uid: string,
    defId: MonsterSpecies,
    x: number,
    y: number,
    riftFloor = 0
  ): MonsterEntity {
    const def = MONSTERS[defId];
    // Heroic Mode scales ALL world monsters in the 5 biomes, while Infinite Rift remains unaffected
    const isAwakened = Boolean(this.awakenedMode && riftFloor === 0);
    // After beating the Final Boss in the active mode (Normal or Heroic), keep him at the Altar as a peaceful conquered echo
    const isPacified = Boolean(def.isFinalBoss && this.defeatedFinalBoss && riftFloor === 0);
    let maxHp = def.maxHp;
    let heroicLevel: number | undefined;
    let riftLevel: number | undefined;
    let riftAtkScale: number | undefined;

    if (riftFloor > 0) {
      // Infinite Rift scales in 10-level bands per floor: Floor 1 = Nv. 1-10, Floor 2 = Nv. 11-20, Floor 6 = Nv. 51-60...
      const minLvl = (riftFloor - 1) * RIFT_LEVEL_STEP + 1;
      const maxLvl = riftFloor * RIFT_LEVEL_STEP;
      const rolledLevel = def.isBoss
        ? maxLvl
        : minLvl + Math.floor(Math.random() * (maxLvl - minLvl + 1));
      riftLevel = rolledLevel;
      const baseHpForLevel = Math.round(95 + rolledLevel * 55 + Math.pow(rolledLevel, 1.55) * 14);
      const baseAtkForLevel = Math.round(14 + rolledLevel * 4.8 + Math.pow(rolledLevel, 1.25) * 0.9);
      maxHp = Math.round(baseHpForLevel * (def.isBoss ? 2.6 : 1));
      riftAtkScale = (baseAtkForLevel * (def.isBoss ? 1.35 : 1)) / Math.max(1, def.atk);
    } else if (isAwakened) {
      if (def.isBoss) {
        const bossHeroicTable: Record<string, { lvl: number; hp: number; atk: number }> = {
          boss_cervorion: { lvl: 80, hp: 95000, atk: 720 },
          boss_pirofenix: { lvl: 80, hp: 110000, atk: 780 },
          boss_leviacral: { lvl: 80, hp: 128000, atk: 840 },
          boss_crioursa: { lvl: 80, hp: 150000, atk: 905 },
          boss_zefirion: { lvl: 80, hp: 180000, atk: 980 },
          boss_nulivoro: { lvl: 100, hp: 280000, atk: 1160 },
        };
        const cfg = bossHeroicTable[def.id] ?? { lvl: 80, hp: 110000, atk: 780 };
        heroicLevel = cfg.lvl;
        maxHp = cfg.hp;
        riftAtkScale = cfg.atk / Math.max(1, def.atk);
      } else {
        // Heroic world monsters re-scale across Lv. 55 -> Lv. 76 so Lv. 60 full-Legendary heroes face real endgame combat in all 5 biomes
        const regularHeroicTable: Record<string, { lvl: number; hp: number; atk: number }> = {
          // Forest (Nv. 55-60)
          moss_wolf: { lvl: 55, hp: 8500, atk: 260 },
          thorn_wasp: { lvl: 57, hp: 11500, atk: 310 },
          stone_turtle: { lvl: 60, hp: 16500, atk: 380 },
          // Fire (Nv. 60-65)
          ash_salamander: { lvl: 60, hp: 14500, atk: 350 },
          ember_scorpion: { lvl: 62, hp: 18500, atk: 405 },
          magma_bull: { lvl: 65, hp: 24500, atk: 470 },
          // Water (Nv. 65-70)
          tide_frog: { lvl: 65, hp: 21000, atk: 440 },
          glow_ray: { lvl: 67, hp: 26500, atk: 500 },
          kelp_crab: { lvl: 70, hp: 34000, atk: 570 },
          // Ice (Nv. 68-73)
          frost_fox: { lvl: 68, hp: 28500, atk: 520 },
          glacial_owl: { lvl: 70, hp: 35000, atk: 585 },
          ice_mammoth: { lvl: 73, hp: 44000, atk: 660 },
          // Air (Nv. 72-76)
          wind_lynx: { lvl: 72, hp: 36000, atk: 610 },
          storm_falcon: { lvl: 74, hp: 44000, atk: 680 },
          cloud_griffin: { lvl: 76, hp: 56000, atk: 760 },
        };
        const cfg = regularHeroicTable[def.id] ?? {
          lvl: Math.max(55, def.level + 25),
          hp: Math.round(def.maxHp * 6 + 6500),
          atk: Math.round(def.atk * 3.5 + 200),
        };
        heroicLevel = cfg.lvl;
        maxHp = cfg.hp;
        riftAtkScale = cfg.atk / Math.max(1, def.atk);
      }
    }

    const safePos = this.isMonsterWalkable(x, y) ? { x, y } : this.findNearestWalkableTile(x, y);

    return {
      uid,
      defId,
      x: safePos.x,
      y: safePos.y,
      homeX: safePos.x,
      homeY: safePos.y,
      hp: maxHp,
      maxHp,
      alive: true,
      respawnTimer: 0,
      attackTimer: 0,
      hitFlash: 0,
      stunTimer: 0,
      slowTimer: 0,
      poisonTimer: 0,
      poisonTickTimer: 0,
      poisonDamage: 0,
      facing: 'sw',
      animTime: Math.random() * 5,
      isMoving: false,
      attackAnimTimer: 0,
      deathAnimTimer: 0,
      bossSpecialTimer: def.isBoss ? 4.5 : 0,
      isAwakened,
      heroicLevel,
      isPacified,
      riftLevel,
      riftAtkScale,
      wanderTargetX: safePos.x,
      wanderTargetY: safePos.y,
      wanderCooldown: 2 + Math.random() * 3,
    };
  }

  private spawnRiftFloor(floor: number, keepSurvivors = false): void {
    const pool: MonsterSpecies[] = [
      'musgolobo',
      'vesparco',
      'cascopedra',
      'cinzalamandra',
      'escorpibrasa',
      'ignitauro',
      'sapomares',
      'arraialuz',
      'caranguejalga',
      'rapogelo',
      'corujalgida',
      'mamutegelo',
      'linxvento',
      'falcaotrovao',
      'grifonuvem',
    ];
    const bosses: MonsterSpecies[] = [
      'boss_cervorion',
      'boss_pirofenix',
      'boss_leviacral',
      'boss_crioursa',
      'boss_zefirion',
    ];
    const survivors = keepSurvivors ? this.monsters.filter((m) => m.alive) : [];
    const maxTotalActive = 32;
    const desiredCount = 3 + Math.min(4, floor);
    const allowedNew = Math.max(1, Math.min(desiredCount, maxTotalActive - survivors.length));
    const spawned: MonsterEntity[] = [];

    for (let i = 0; i < allowedNew; i++) {
      // Spawn strictly in the north/mid arena ellipse (y: 5.0..11.6) — safely clear of the southern portal safe zone
      const ang = (i / allowedNew) * Math.PI * 2 + floor * 0.4;
      const rx = 4.6 + (i % 2) * 1.1;
      const ry = 2.8 + (i % 2) * 0.5;
      const sx = Math.max(4.5, Math.min(17.5, 11 + Math.cos(ang) * rx));
      let sy = Math.max(4.8, Math.min(11.6, 8.2 + Math.sin(ang) * ry));
      while (this.isInSafeZone(sx, sy) && sy > 4.5) {
        sy -= 0.8;
      }
      const sp = pool[(floor * 3 + i * 5) % pool.length];
      spawned.push(this.createMonsterFromSpawn(`rift_f${floor}_${this.uidCounter++}_${i}`, sp, sx, sy, floor));
    }
    if (floor % 3 === 0 && survivors.length + spawned.length < maxTotalActive + 1) {
      const bossSp = bosses[(Math.floor(floor / 3) - 1) % bosses.length];
      spawned.push(this.createMonsterFromSpawn(`rift_f${floor}_boss_${this.uidCounter++}`, bossSp, 11, 7.6, floor));
    }

    this.monsters = keepSurvivors ? [...survivors, ...spawned] : spawned;
    this.effects.push({
      x: 11,
      y: 8.4,
      radius: 4.5,
      color: this.riftMode === 'highlander' ? '#f97316' : '#c084fc',
      secondaryColor: '#fde047',
      age: 0,
      duration: 0.7,
      kind: 'nova',
    });
    this.riftFloorTimer = RIFT_FLOOR_DURATION_SECONDS;
    const minLvl = (floor - 1) * RIFT_LEVEL_STEP + 1;
    const maxLvl = floor * RIFT_LEVEL_STEP;
    const bossTag = floor % 3 === 0 ? ' · 👑 Chefe Elemental!' : '';
    if (keepSurvivors && survivors.length > 0) {
      this.showToast(
        `⚔️ HIGHLANDER — Andar ${floor} (Nv.${minLvl}–${maxLvl})! +${spawned.length} inimigos somados aos ${survivors.length} sobreviventes!${bossTag}`
      );
    } else {
      const modeTag = this.riftMode === 'highlander' ? '⚔️ Highlander' : '⏱️ 30s';
      this.showToast(`🌀 Fenda Infinita — Andar ${floor} (Nv.${minLvl}–${maxLvl} • ${modeTag})${bossTag}`);
    }
    this.notifyUi();
  }

  private exitRiftToPreviousMap(reason: 'death' | 'timeout', fallenFloor: number): void {
    const returnMap = getMapById('air_santuario');
    const stats = computePlayerStats(this.player);
    this.map = returnMap;
    this.player.x = 23.2;
    this.player.y = 14.5;
    this.player.hp = stats.maxHp;
    this.player.mp = stats.maxMp;
    this.player.deadTimer = 0;
    this.player.hitFlash = 0;
    this.player.attackAnimTimer = 0;
    this.player.isMoving = false;
    this.player.moveTarget = null;
    this.selectedTarget = null;
    this.hoveredTarget = null;
    this.autoChaseMonster = false;
    this.pendingSkill = null;
    this.openModal = 'none';
    this.riftFloor = 0;
    this.riftFloorTimer = 0;
    this.riftNextFloorTimer = 0;

    this.resetWorldEntities();
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.spawnBurst(this.player.x, this.player.y, '#c084fc', 24);
    sound.playMagic();
    this.saveGame(false);
    const modeRecord = this.riftMode === 'highlander' ? this.bestHighlanderFloor : this.bestRiftFloor;
    const modeName = this.riftMode === 'highlander' ? 'Highlander' : 'Cronometrado';
    this.showToast(
      reason === 'timeout'
        ? `⏱️ Tempo esgotado no Andar ${fallenFloor}! Expulso da Fenda (${modeName} • Recorde: ${modeRecord}).`
        : `💀 Você caiu no Andar ${fallenFloor} da Fenda (${modeName})! Retornando ao Santuário (Recorde: ${modeRecord}).`
    );
    this.notifyUi();
  }

  public challengePacifiedFinalBoss(): void {
    if (!this.awakenedMode) {
      sound.playError();
      this.showToast('Ative o 🔥 Modo Heroico no Lobby para desafiar Nulívoro novamente!');
      return;
    }
    const boss = this.monsters.find((m) => m.alive && MONSTERS[m.defId]?.isFinalBoss && m.isPacified);
    if (!boss) return;
    boss.isPacified = false;
    boss.hp = boss.maxHp;
    boss.bossEnraged = false;
    boss.bossSpecialTimer = 4.5;
    this.spawnBurst(boss.x, boss.y, '#f97316', 32);
    this.effects.push({
      x: boss.x,
      y: boss.y,
      radius: 2.8,
      color: '#f97316',
      secondaryColor: '#fde047',
      age: 0,
      duration: 0.75,
      kind: 'nova',
    });
    sound.playMagic();
    this.showToast('🔥 Nulívoro Heroico (Nv. 100) despertou para a revanche!');
    this.notifyUi();
  }

  public toggleAwakenedMode(): void {
    if (!this.defeatedFinalBoss) {
      sound.playError();
      this.showToast('Derrote Nulívoro (Chefe Final) no Normal para desbloquear o Modo Heroico!');
      return;
    }
    this.awakenedMode = !this.awakenedMode;
    this.resetWorldEntities();
    this.saveGame(false);
    sound.playLevelUp();
    this.showToast(
      this.awakenedMode
        ? '🔥 MODO HEROICO ATIVADO! Todos os monstros ficaram muito mais fortes (+10 Nv.) com drops melhorados!'
        : 'Modo Normal restaurado (Nulívoro retorna ao estado Superado).'
    );
    this.notifyUi();
  }

  public startLoop(): void {
    this.stopBackdrop();
    if (this.running) return;
    this.running = true;
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      try {
        this.update(dt);
        this.render();
      } catch (err) {
        console.error('[GameLoop] Error in frame tick:', err);
      }
      if (this.running) {
        this.gameRafId = requestAnimationFrame(tick);
      }
    };
    this.gameRafId = requestAnimationFrame(tick);
  }

  public stopLoop(): void {
    this.running = false;
    cancelAnimationFrame(this.gameRafId);
    this.gameRafId = 0;
    this.keysDown.clear();
  }

  public startScenicBackdrop(mapId?: string): void {
    this.stopLoop();
    const targetMap = mapId ? getMapById(mapId) : FOREST_MAP;
    this.backdropMap = targetMap;
    if (this.backdropRunning) return;
    this.backdropRunning = true;
    this.lastFrameTime = performance.now();

    const dummyPlayer: PlayerState = {
      name: '',
      gender: 'male',
      classId: 'warrior',
      level: 1,
      xp: 0,
      xpToNext: 90,
      gold: 0,
      x: -999,
      y: -999,
      hp: 100,
      mp: 100,
      facing: 'se',
      animTime: 0,
      isMoving: false,
      moveTarget: null,
      basicAttackTimer: 0,
      skillCooldowns: {},
      hitFlash: 0,
      attackAnimTimer: 0,
      attackAnimDuration: 0.44,
      attackAnimKind: 'attack1',
      attackComboIndex: 0,
      deadTimer: 0,
      buffs: {
        shieldTimer: 0,
        shieldDefBonus: 0,
        stealthTimer: 0,
        hasteTimer: 0,
        regenTimer: 0,
        regenTickTimer: 0,
      },
      inventory: [],
      bagCapacity: BASE_BAG_SLOTS,
      equipment: {
        helm: null,
        armor: null,
        boots: null,
        weapon: null,
        cloak: null,
        accessory: null,
      },
      attributes: { ...EMPTY_ATTRIBUTES },
      unspentAttributePoints: 0,
      respecCount: 0,
    };

    const tick = (now: number) => {
      if (!this.backdropRunning) return;
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      this.time += dt;

      const dpr = window.devicePixelRatio || 1;
      const rect = this.canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }

      const bMap = this.backdropMap;
      const baseCamX = bMap.biome === 'rift' ? 11.0 : bMap.campCenterX + 2.4;
      const baseCamY = bMap.biome === 'rift' ? 11.5 : bMap.campCenterY;
      const camX = baseCamX + Math.sin(this.time * 0.14) * 1.4;
      const camY = baseCamY + Math.cos(this.time * 0.11) * 1.1;

      this.ctx.save();
      this.ctx.scale(dpr, dpr);
      renderGameFrame(this.ctx, rect.width, rect.height, {
        map: bMap,
        player: dummyPlayer,
        monsters: [],
        chests: bMap.chests.map((c) => ({ ...c, opened: false })),
        drops: [],
        projectiles: [],
        effects: [],
        particles: [],
        floatingTexts: [],
        quests: [],
        camX,
        camY,
        time: this.time,
        selectedTarget: null,
        hoveredTarget: null,
        hoverWorld: null,
      });
      this.ctx.restore();
      this.backdropRafId = requestAnimationFrame(tick);
    };
    this.backdropRafId = requestAnimationFrame(tick);
  }

  public stopBackdrop(): void {
    this.backdropRunning = false;
    cancelAnimationFrame(this.backdropRafId);
    this.backdropRafId = 0;
  }

  public handleKeyDown(e: KeyboardEvent): void {
    if (!this.running) return;
    const key = e.key;
    const lower = key.toLowerCase();

    if (key === 'Escape') {
      e.preventDefault();
      if (this.openModal !== 'none') {
        this.closeModal();
        return;
      }
      this.openModal = 'pause';
      sound.playClick();
      this.notifyUi();
      return;
    }

    if (lower === 'i') {
      e.preventDefault();
      this.toggleModal('inventory');
      return;
    }

    if (lower === 'c') {
      e.preventDefault();
      this.toggleModal('character');
      return;
    }

    if (lower === 'l') {
      e.preventDefault();
      this.toggleModal('quests');
      return;
    }

    if (lower === 'b') {
      e.preventDefault();
      this.toggleModal('bestiary');
      return;
    }

    if (this.openModal !== 'none' || this.player.deadTimer > 0) return;

    if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') {
      e.preventDefault();
      this.keysDown.add(key);
      this.player.moveTarget = null;
      this.autoChaseMonster = false;
      this.pendingSkill = null;
      return;
    }

    // Skill hotkeys: W / A / S / D and 1 / 2 / 3 / 4
    const skillMap: Record<string, SkillKey> = {
      w: 'W',
      a: 'A',
      s: 'S',
      d: 'D',
      '1': 'W',
      '2': 'A',
      '3': 'S',
      '4': 'D',
    };

    const mappedSkill = skillMap[lower];
    if (mappedSkill) {
      e.preventDefault();
      this.castSkillByKey(mappedSkill);
      return;
    }

    // Quick potions: Q / 5 (HP), E / 6 (MP)
    if (lower === 'q' || key === '5') {
      e.preventDefault();
      this.useQuickPotion('hp');
      return;
    }
    if (lower === 'e' || key === '6') {
      e.preventDefault();
      this.useQuickPotion('mp');
      return;
    }

    // Camera zoom hotkeys: + / = (zoom in), - / _ (zoom out), 0 (reset)
    if (key === '+' || key === '=') {
      e.preventDefault();
      this.adjustZoom(0.2);
      return;
    }
    if (key === '-' || key === '_') {
      e.preventDefault();
      this.adjustZoom(-0.2);
      return;
    }
    if (key === '0') {
      e.preventDefault();
      this.setZoom(1.0);
      return;
    }

    // Spacebar: cycle nearest living monster or floor drop (auto-target & loot)
    if (e.code === 'Space' || key === ' ') {
      e.preventDefault();
      this.handleSpaceAction();
    }
  }

  public handleKeyUp(e: KeyboardEvent): void {
    this.keysDown.delete(e.key);
  }

  public handlePointerMove(clientX: number, clientY: number): void {
    if (!this.running || this.openModal !== 'none') return;
    const rect = this.canvas.getBoundingClientRect();
    const rawX = clientX - rect.left;
    const rawY = clientY - rect.top;
    const pt = this.unzoomScreenPoint(rawX, rawY, rect.width, rect.height);
    this.hoverWorld = screenToWorld(pt.x, pt.y, this.camX, this.camY, rect.width, rect.height);
    this.hoveredTarget = this.pickEntityAtScreen(pt.x, pt.y, rect.width, rect.height);
    this.canvas.style.cursor = this.hoveredTarget ? 'pointer' : 'crosshair';
  }

  public handlePointerClick(clientX: number, clientY: number): void {
    if (!this.running || this.openModal !== 'none' || this.player.deadTimer > 0) return;
    const rect = this.canvas.getBoundingClientRect();
    const rawX = clientX - rect.left;
    const rawY = clientY - rect.top;
    const pt = this.unzoomScreenPoint(rawX, rawY, rect.width, rect.height);

    const picked = this.pickEntityAtScreen(pt.x, pt.y, rect.width, rect.height);
    if (picked) {
      this.selectedTarget = picked;
      sound.playClick();
      this.handleImmediateTargetAction(picked);
      this.notifyUi();
      return;
    }

    // Ground click-to-move
    const world = screenToWorld(pt.x, pt.y, this.camX, this.camY, rect.width, rect.height);
    const tx = Math.floor(world.x);
    const ty = Math.floor(world.y);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return;

    if (this.map.tiles[ty][tx] === 'portal') {
      const portal = this.findNearestPortalTo(world.x, world.y);
      if (portal) {
        const ref: TargetRef = { kind: 'portal', id: portal.id };
        this.selectedTarget = ref;
        sound.playClick();
        this.handleImmediateTargetAction(ref);
        this.notifyUi();
        return;
      }
      this.showToast('Portal Elemental selado!');
      sound.playMagic();
      return;
    }

    if (!this.isWalkable(world.x, world.y)) {
      sound.playError();
      return;
    }

    this.selectedTarget = null;
    this.autoChaseMonster = false;
    this.pendingSkill = null;
    this.player.moveTarget = { x: world.x, y: world.y };
    this.effects.push({
      x: world.x,
      y: world.y,
      radius: 0.5,
      color: '#4ade80',
      secondaryColor: '#bbf7d0',
      age: 0,
      duration: 0.45,
      kind: 'click_marker',
    });
    this.notifyUi();
  }

  private handleImmediateTargetAction(target: TargetRef): void {
    this.pendingSkill = null;

    if (target.kind === 'npc') {
      this.autoChaseMonster = false;
      const npc = this.map.npcs.find((n) => n.id === target.id);
      if (!npc) return;
      if (distance(this.player.x, this.player.y, npc.x, npc.y) <= 2.55) {
        this.selectedTarget = null;
        this.openNpcDialog(npc.id);
        return;
      }
      this.player.moveTarget = { x: npc.x, y: npc.y };
      return;
    }

    if (target.kind === 'chest') {
      this.autoChaseMonster = false;
      const chest = this.chests.find((c) => c.id === target.id);
      if (!chest || chest.opened) {
        this.selectedTarget = null;
        return;
      }
      if (distance(this.player.x, this.player.y, chest.x, chest.y) <= 2.0) {
        this.selectedTarget = null;
        this.interactChest(chest);
        return;
      }
      this.player.moveTarget = { x: chest.x, y: chest.y };
      return;
    }

    if (target.kind === 'drop') {
      this.autoChaseMonster = false;
      const drop = this.drops.find((d) => d.uid === target.id);
      if (!drop) return;
      if (distance(this.player.x, this.player.y, drop.x, drop.y) <= 1.8) {
        this.selectedTarget = null;
        this.collectDrop(drop);
        return;
      }
      this.player.moveTarget = { x: drop.x, y: drop.y };
      return;
    }

    if (target.kind === 'portal') {
      this.autoChaseMonster = false;
      const portal = this.map.portals.find((p) => p.id === target.id);
      if (!portal) return;
      if (distance(this.player.x, this.player.y, portal.x, portal.y) <= 2.5) {
        this.selectedTarget = null;
        this.openPortalDialog(portal.id);
        return;
      }
      this.player.moveTarget = { x: portal.x, y: portal.y };
      return;
    }

    if (target.kind === 'monster') {
      const monster = this.monsters.find((m) => m.uid === target.id && m.alive);
      if (!monster) return;
      if (monster.isPacified) {
        this.selectedTarget = null;
        this.autoChaseMonster = false;
        sound.playMagic();
        this.showToast(
          this.awakenedMode
            ? `✨ ${MONSTERS[monster.defId].name} Heroico já foi superado! Clique em "🔥 Desafiar Novamente" no topo para a revanche.`
            : `✨ ${MONSTERS[monster.defId].name} já foi superado! Volte ao Lobby e ative o "🔥 Modo Heroico" para a revanche.`
        );
        return;
      }
      this.autoChaseMonster = true;
      this.markSpeciesSeen(monster.defId);
      const stats = computePlayerStats(this.player);
      if (distance(this.player.x, this.player.y, monster.x, monster.y) > stats.attackRange) {
        this.player.moveTarget = { x: monster.x, y: monster.y };
      }
    }
  }

  private pickEntityAtScreen(sx: number, sy: number, viewW: number, viewH: number): TargetRef | null {
    let best: { ref: TargetRef; dist: number } | null = null;

    const consider = (ref: TargetRef, wx: number, wy: number, yOffset: number, radius: number): void => {
      const pos = worldToScreen(wx, wy, this.camX, this.camY, viewW, viewH);
      const d = Math.hypot(sx - pos.x, sy - (pos.y - yOffset));
      if (d > radius) return;
      if (!best || d < best.dist) {
        best = { ref, dist: d };
      }
    };

    for (const drop of this.drops) {
      consider({ kind: 'drop', id: drop.uid }, drop.x, drop.y, 10, 24);
    }
    for (const chest of this.chests) {
      if (chest.opened) continue;
      consider({ kind: 'chest', id: chest.id }, chest.x, chest.y, 12, 26);
    }
    for (const portal of this.map.portals) {
      consider({ kind: 'portal', id: portal.id }, portal.x, portal.y, 24, 34);
    }
    for (const npc of this.map.npcs) {
      consider({ kind: 'npc', id: npc.id }, npc.x, npc.y, 24, 36);
    }
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const scale = MONSTERS[m.defId].scale;
      consider({ kind: 'monster', id: m.uid }, m.x, m.y, 18 * scale, 28 * scale);
    }

    return best ? (best as { ref: TargetRef; dist: number }).ref : null;
  }

  private update(dt: number): void {
    this.time += dt;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
        this.notifyUi();
      }
    }

    if (this.openModal !== 'none') {
      this.keysDown.clear();
      return;
    }

    // Track active playtime silently (pauses whenever any modal/pause screen is open)
    this.playTimeSeconds += dt;
    if (this.finalBossDuelActive && this.awakenedMode) {
      this.awakenedDuelSeconds += dt;
    }

    if (this.player.deadTimer > 0) {
      this.player.deadTimer = Math.max(0, this.player.deadTimer - dt);
      this.player.isMoving = false;
      this.player.moveTarget = null;
      this.keysDown.clear();
      this.updateMonsters(dt);
      this.updateProjectiles(dt);
      this.updateDrops(dt);
      this.updateVisuals(dt);
      if (this.player.deadTimer <= 0) {
        const stats = computePlayerStats(this.player);
        this.player.x = this.map.spawnX;
        this.player.y = this.map.spawnY;
        this.player.hp = stats.maxHp;
        this.player.mp = stats.maxMp;
        this.player.hitFlash = 0;
        this.player.attackAnimTimer = 0;
        if (this.map.biome === 'rift') {
          this.exitRiftToPreviousMap('death', Math.max(1, this.riftFloor));
        } else {
          this.resetAllMonstersAfterPlayerDeath(true);
          this.spawnBurst(this.player.x, this.player.y, '#4ade80', 18);
          this.showToast('Você reviveu no acampamento com HP e MP restaurados.');
          this.notifyUi();
        }
      }
      const lerpDead = Math.min(1, dt * 7);
      this.camX += (this.player.x - this.camX) * lerpDead;
      this.camY += (this.player.y - this.camY) * lerpDead;
      this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 10);
      this.uiNotifyTimer += dt;
      if (this.uiNotifyTimer >= 0.1) {
        this.uiNotifyTimer = 0;
        this.notifyUi();
      }
      return;
    }

    this.updateTimersAndRegen(dt);
    this.updatePlayerMovement(dt);
    this.updateTargetInteraction();
    this.updateMonsters(dt);
    this.updateBossTelegraphs(dt);
    this.updateProjectiles(dt);
    this.updateDrops(dt);
    this.updateVisuals(dt);

    // Smooth camera follow & smooth zoom interpolation
    const lerp = Math.min(1, dt * 7);
    this.camX += (this.player.x - this.camX) * lerp;
    this.camY += (this.player.y - this.camY) * lerp;
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 10);

    // Periodic autosave every 30s
    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 30) {
      this.autoSaveTimer = 0;
      this.saveGame(false);
    }

    // Sync HUD at ~10Hz for smooth cooldown/bar updates without heavy DOM churn
    this.uiNotifyTimer += dt;
    if (this.uiNotifyTimer >= 0.1) {
      this.uiNotifyTimer = 0;
      this.notifyUi();
    }
  }

  private updateTimersAndRegen(dt: number): void {
    const stats = computePlayerStats(this.player);

    if (this.player.basicAttackTimer > 0) this.player.basicAttackTimer = Math.max(0, this.player.basicAttackTimer - dt);
    if (this.player.hitFlash > 0) this.player.hitFlash = Math.max(0, this.player.hitFlash - dt);
    if (this.player.attackAnimTimer > 0) this.player.attackAnimTimer = Math.max(0, this.player.attackAnimTimer - dt);

    for (const skillId of Object.keys(this.player.skillCooldowns)) {
      const rem = this.player.skillCooldowns[skillId] - dt;
      if (rem <= 0) {
        delete this.player.skillCooldowns[skillId];
      } else {
        this.player.skillCooldowns[skillId] = rem;
      }
    }

    const b = this.player.buffs;
    if (b.shieldTimer > 0) b.shieldTimer = Math.max(0, b.shieldTimer - dt);
    if (b.stealthTimer > 0) b.stealthTimer = Math.max(0, b.stealthTimer - dt);
    if (b.hasteTimer > 0) b.hasteTimer = Math.max(0, b.hasteTimer - dt);

    if (b.regenTimer > 0) {
      b.regenTimer = Math.max(0, b.regenTimer - dt);
      b.regenTickTimer += dt;
      if (b.regenTickTimer >= 1) {
        b.regenTickTimer = 0;
        const amount = Math.round(stats.maxHp * 0.08 + stats.matk * 0.4);
        this.healPlayer(amount);
      }
    }

    // Passive MP & HP regen (Spirit attribute + camp hearth bonus)
    const nearCamp = distance(this.player.x, this.player.y, this.map.campCenterX, this.map.campCenterY) < 4.2;
    const mpRegenRate = (nearCamp ? 6.5 : 2.6) + stats.mpRegenBonus;
    const hpRegenRate = (nearCamp ? 9 : 0) + stats.hpRegenBonus;
    this.player.mp = Math.min(stats.maxMp, this.player.mp + mpRegenRate * dt);
    if (hpRegenRate > 0 && this.player.hp < stats.maxHp) {
      this.player.hp = Math.min(stats.maxHp, this.player.hp + hpRegenRate * dt);
    }
    if (this.player.hp > stats.maxHp) this.player.hp = stats.maxHp;
    if (this.player.mp > stats.maxMp) this.player.mp = stats.maxMp;

    // Exclusive fire biome hazard: scorching magma cracks gently burn if standing outside safe zones
    const standingTile = this.map.tiles[Math.floor(this.player.y)]?.[Math.floor(this.player.x)];
    if (standingTile === 'scorched_crack' && !this.isInSafeZone(this.player.x, this.player.y) && this.player.deadTimer <= 0) {
      this.scorchedTickTimer += dt;
      if (this.scorchedTickTimer >= 1.2) {
        this.scorchedTickTimer = 0;
        const burnDmg = Math.max(2, Math.round(stats.maxHp * 0.015));
        this.player.hp = Math.max(1, this.player.hp - burnDmg);
        this.addFloatingText(this.player.x, this.player.y, `-${burnDmg} 🔥`, '#fb923c', 0.85);
      }
    } else {
      this.scorchedTickTimer = 0;
    }
  }

  private getTerrainSpeedMultiplier(): number {
    const tile = this.map.tiles[Math.floor(this.player.y)]?.[Math.floor(this.player.x)];
    if (tile === 'shallow_water') return 0.78;
    if (tile === 'ice_sheet') return 1.18;
    if (tile === 'wind_stream') return 1.24;
    return 1.0;
  }

  private updatePlayerMovement(dt: number): void {
    const stats = computePlayerStats(this.player);
    const effectiveSpeed = stats.speed * this.getTerrainSpeedMultiplier();
    let moveDx = 0;
    let moveDy = 0;

    // Arrow keys aligned with isometric screen directions
    if (this.keysDown.has('ArrowUp')) {
      moveDx -= 1;
      moveDy -= 1;
    }
    if (this.keysDown.has('ArrowDown')) {
      moveDx += 1;
      moveDy += 1;
    }
    if (this.keysDown.has('ArrowLeft')) {
      moveDx -= 1;
      moveDy += 1;
    }
    if (this.keysDown.has('ArrowRight')) {
      moveDx += 1;
      moveDy -= 1;
    }

    if (moveDx !== 0 || moveDy !== 0) {
      const len = Math.hypot(moveDx, moveDy);
      const step = effectiveSpeed * dt;
      this.tryMovePlayer((moveDx / len) * step, (moveDy / len) * step);
      this.player.facing = getFacing(moveDx, moveDy, this.player.facing);
      this.player.isMoving = true;
      this.player.animTime += dt;
      return;
    }

    if (!this.player.moveTarget) {
      this.player.isMoving = false;
      return;
    }

    const dx = this.player.moveTarget.x - this.player.x;
    const dy = this.player.moveTarget.y - this.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.14) {
      this.player.moveTarget = null;
      this.player.isMoving = false;
      return;
    }

    const step = Math.min(dist, effectiveSpeed * dt);
    const moved = this.tryMovePlayer((dx / dist) * step, (dy / dist) * step);
    this.player.facing = getFacing(dx, dy, this.player.facing);
    this.player.isMoving = moved;
    if (moved) {
      this.player.animTime += dt;
      return;
    }
    this.player.moveTarget = null;
  }

  private tryMovePlayer(dx: number, dy: number): boolean {
    const nx = this.player.x + dx;
    const ny = this.player.y + dy;
    if (this.isWalkable(nx, ny)) {
      this.player.x = nx;
      this.player.y = ny;
      return true;
    }
    if (this.isWalkable(nx, this.player.y)) {
      this.player.x = nx;
      return true;
    }
    if (this.isWalkable(this.player.x, ny)) {
      this.player.y = ny;
      return true;
    }
    return false;
  }

  private isInPortalSafeZone(x: number, y: number): boolean {
    for (const portal of this.map.portals) {
      if (distance(x, y, portal.x, portal.y) <= PORTAL_SAFE_RADIUS) return true;
    }
    return false;
  }

  private isInSafeZone(x: number, y: number): boolean {
    if (distance(x, y, this.map.campCenterX, this.map.campCenterY) < CAMP_SAFE_RADIUS) return true;
    return this.isInPortalSafeZone(x, y);
  }

  private isWalkable(x: number, y: number): boolean {
    if (x < 1.8 || y < 1.8 || x >= this.map.width - 1.8 || y >= this.map.height - 1.8) return false;
    const tile = this.map.tiles[Math.floor(y)]?.[Math.floor(x)];
    if (
      !tile ||
      tile === 'water' ||
      tile === 'lava' ||
      tile === 'deep_abyss' ||
      tile === 'frozen_chasm' ||
      tile === 'sky_void' ||
      tile === 'rift_void'
    ) {
      return false;
    }

    for (const prop of this.map.props) {
      if (!prop.blocksMovement) continue;
      if (distance(x, y, prop.x, prop.y) < 0.62) return false;
    }
    return true;
  }

  private isMonsterWalkable(x: number, y: number): boolean {
    if (!this.isWalkable(x, y)) return false;
    const pad = 0.28;
    return (
      this.isWalkable(x + pad, y) &&
      this.isWalkable(x - pad, y) &&
      this.isWalkable(x, y + pad) &&
      this.isWalkable(x, y - pad)
    );
  }

  private findNearestWalkableTile(x: number, y: number): { x: number; y: number } {
    if (this.isMonsterWalkable(x, y)) return { x, y };
    for (let radius = 0.6; radius <= 6.0; radius += 0.6) {
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const cx = x + Math.cos(ang) * radius;
        const cy = y + Math.sin(ang) * radius;
        if (this.isMonsterWalkable(cx, cy)) return { x: cx, y: cy };
      }
    }
    return { x: this.map.spawnX, y: this.map.spawnY };
  }

  private tryMoveMonster(
    m: MonsterEntity,
    stepX: number,
    stepY: number,
    allowSafeZone = false
  ): boolean {
    const canOccupy = (tx: number, ty: number): boolean =>
      this.isMonsterWalkable(tx, ty) && (allowSafeZone || !this.isInSafeZone(tx, ty));

    const nx = m.x + stepX;
    const ny = m.y + stepY;
    if (canOccupy(nx, ny)) {
      m.x = nx;
      m.y = ny;
      return true;
    }
    if (Math.abs(stepX) > 0.0001 && canOccupy(nx, m.y)) {
      m.x = nx;
      return true;
    }
    if (Math.abs(stepY) > 0.0001 && canOccupy(m.x, ny)) {
      m.y = ny;
      return true;
    }
    return false;
  }

  private updateTargetInteraction(): void {
    const target = this.selectedTarget;
    if (!target) return;

    if (target.kind === 'npc') {
      const npc = this.map.npcs.find((n) => n.id === target.id);
      if (!npc) return;
      if (distance(this.player.x, this.player.y, npc.x, npc.y) <= 2.55) {
        this.player.moveTarget = null;
        this.selectedTarget = null;
        this.openNpcDialog(npc.id);
      }
      return;
    }

    if (target.kind === 'chest') {
      const chest = this.chests.find((c) => c.id === target.id);
      if (!chest || chest.opened) {
        this.selectedTarget = null;
        return;
      }
      if (distance(this.player.x, this.player.y, chest.x, chest.y) <= 1.95) {
        this.player.moveTarget = null;
        this.interactChest(chest);
        this.selectedTarget = null;
      }
      return;
    }

    if (target.kind === 'portal') {
      const portal = this.map.portals.find((p) => p.id === target.id);
      if (!portal) {
        this.selectedTarget = null;
        return;
      }
      if (distance(this.player.x, this.player.y, portal.x, portal.y) <= 2.45) {
        this.player.moveTarget = null;
        this.selectedTarget = null;
        this.openPortalDialog(portal.id);
      }
      return;
    }

    if (target.kind === 'drop') {
      const drop = this.drops.find((d) => d.uid === target.id);
      if (!drop) {
        this.selectedTarget = null;
        return;
      }
      if (distance(this.player.x, this.player.y, drop.x, drop.y) <= 1.75) {
        this.player.moveTarget = null;
        this.collectDrop(drop);
        this.selectedTarget = null;
      }
      return;
    }

    // Selected monster: continuously follow while engaged and auto-attack in range
    const monster = this.monsters.find((m) => m.uid === target.id);
    if (!monster || !monster.alive) {
      this.selectedTarget = null;
      this.autoChaseMonster = false;
      this.pendingSkill = null;
      return;
    }

    const stats = computePlayerStats(this.player);
    let dist = distance(this.player.x, this.player.y, monster.x, monster.y);

    if (this.pendingSkill && this.keysDown.size === 0 && dist <= this.pendingSkill.range + 0.4) {
      const queued = this.pendingSkill;
      this.pendingSkill = null;
      this.castSkill(queued);
      if (!monster.alive) return;
      dist = distance(this.player.x, this.player.y, monster.x, monster.y);
    }

    if (dist > stats.attackRange) {
      if (this.autoChaseMonster && this.keysDown.size === 0) {
        this.player.moveTarget = { x: monster.x, y: monster.y };
      }
      return;
    }

    if (this.player.moveTarget) {
      this.player.moveTarget = null;
    }

    if (this.player.basicAttackTimer <= 0) {
      this.performBasicAttack(monster);
    }
  }

  private performBasicAttack(monster: MonsterEntity): void {
    const cls = CLASSES[this.player.classId];
    const stats = computePlayerStats(this.player);
    const comboCycle: Array<'attack1' | 'attack2' | 'attack3'> = ['attack1', 'attack2', 'attack3'];
    const animKind = comboCycle[this.player.attackComboIndex % comboCycle.length];
    this.player.attackComboIndex = (this.player.attackComboIndex + 1) % comboCycle.length;
    const animDur = animKind === 'attack3' ? 0.56 : 0.44;
    this.player.basicAttackTimer = stats.attackCooldown;
    this.player.attackAnimKind = animKind;
    this.player.attackAnimDuration = animDur;
    this.player.attackAnimTimer = animDur;
    this.player.facing = getFacing(monster.x - this.player.x, monster.y - this.player.y, this.player.facing);

    const isMagic = cls.basicAttackType === 'magic_bolt';
    const basePower = isMagic ? stats.matk : stats.atk;
    const guaranteedCrit = this.player.buffs.stealthTimer > 0;
    const isCrit = guaranteedCrit || Math.random() < stats.critChance;
    if (guaranteedCrit) this.player.buffs.stealthTimer = 0;

    const rawDamage = Math.round(basePower * (0.9 + Math.random() * 0.2) * (isCrit ? 1.65 : 1));

    if (cls.basicAttackType === 'melee') {
      sound.playAttack();
      this.effects.push({
        x: monster.x,
        y: monster.y,
        radius: 0.7,
        color: cls.accentColor,
        secondaryColor: '#ffffff',
        age: 0,
        duration: 0.22,
        kind: 'slash',
      });
      this.damageMonster(monster, rawDamage, isCrit);
      return;
    }

    if (cls.basicAttackType === 'arrow') {
      sound.playArrow();
    } else {
      sound.playMagic();
    }

    this.projectiles.push({
      id: `proj_${this.uidCounter++}`,
      fromPlayer: true,
      x: this.player.x,
      y: this.player.y,
      targetX: monster.x,
      targetY: monster.y,
      targetUid: monster.uid,
      speed: 12.5,
      damage: rawDamage,
      isCrit,
      color: cls.primaryColor,
      secondaryColor: cls.accentColor,
      style: cls.basicAttackType === 'arrow' ? 'arrow' : this.player.classId === 'healer' ? 'holy' : 'bolt',
    });
  }

  public castSkillByKey(key: SkillKey): void {
    const cls = CLASSES[this.player.classId];
    const skill = cls.skills.find((s) => s.key === key);
    if (!skill) return;
    this.castSkill(skill);
  }

  public castSkill(skill: SkillDef): void {
    if (this.openModal !== 'none' || this.player.deadTimer > 0) return;

    const cd = this.player.skillCooldowns[skill.id] ?? 0;
    if (cd > 0) {
      sound.playError();
      this.addFloatingText(this.player.x, this.player.y, `Recarga ${cd.toFixed(1)}s`, '#94a3b8', 0.9);
      return;
    }

    const stats = computePlayerStats(this.player);
    const effectiveManaCost = Math.max(1, Math.round(skill.manaCost * stats.manaCostMult));
    const effectiveCooldown = Math.max(0.5, Number((skill.cooldown * stats.cooldownMult).toFixed(2)));

    if (this.player.mp < effectiveManaCost) {
      sound.playError();
      this.addFloatingText(this.player.x, this.player.y, 'Mana insuficiente!', '#60a5fa', 0.95);
      return;
    }

    let targetMonster: MonsterEntity | null = null;
    if (skill.requiresTarget) {
      targetMonster = this.resolveSkillTarget(skill.range);
      if (!targetMonster) {
        sound.playError();
        this.addFloatingText(this.player.x, this.player.y, 'Selecione um monstro!', '#fca5a5', 0.95);
        return;
      }
      this.markSpeciesSeen(targetMonster.defId);
      this.selectedTarget = { kind: 'monster', id: targetMonster.uid };
      this.autoChaseMonster = true;

      const dist = distance(this.player.x, this.player.y, targetMonster.x, targetMonster.y);
      if (dist > skill.range + 0.4) {
        this.pendingSkill = skill;
        this.player.moveTarget = { x: targetMonster.x, y: targetMonster.y };
        this.addFloatingText(this.player.x, this.player.y, 'Aproximando do alvo...', '#fde047', 0.85);
        this.notifyUi();
        return;
      }
      this.pendingSkill = null;
      this.player.facing = getFacing(targetMonster.x - this.player.x, targetMonster.y - this.player.y, this.player.facing);
    }

    this.player.mp -= effectiveManaCost;
    this.player.skillCooldowns[skill.id] = effectiveCooldown;
    if (skill.effectType === 'buff_shield') {
      this.player.attackAnimKind = 'block';
      this.player.attackAnimDuration = 0.65;
      this.player.attackAnimTimer = 0.65;
    } else if (skill.effectType === 'aoe_self' || skill.effectType === 'dash_strike') {
      this.player.attackAnimKind = 'attack3';
      this.player.attackAnimDuration = 0.58;
      this.player.attackAnimTimer = 0.58;
    } else if (skill.damageType !== 'support') {
      this.player.attackAnimKind = 'attack2';
      this.player.attackAnimDuration = 0.48;
      this.player.attackAnimTimer = 0.48;
    }
    this.executeSkillEffect(skill, targetMonster);

    // Keep melee and short-range classes closing in after casting a skill
    if (targetMonster && targetMonster.alive && this.autoChaseMonster) {
      const postDist = distance(this.player.x, this.player.y, targetMonster.x, targetMonster.y);
      if (postDist > stats.attackRange) {
        this.player.moveTarget = { x: targetMonster.x, y: targetMonster.y };
      }
    }

    this.notifyUi();
  }

  private resolveSkillTarget(range: number): MonsterEntity | null {
    if (this.selectedTarget?.kind === 'monster') {
      const m = this.monsters.find((mon) => mon.uid === this.selectedTarget?.id && mon.alive && !mon.isPacified);
      if (m) return m;
    }
    // Auto-acquire closest living monster within generous engagement radius
    let closest: MonsterEntity | null = null;
    let minD = Math.max(range + 2.5, 6.5);
    for (const m of this.monsters) {
      if (!m.alive || m.isPacified) continue;
      const d = distance(this.player.x, this.player.y, m.x, m.y);
      if (d < minD) {
        minD = d;
        closest = m;
      }
    }
    return closest;
  }

  private findLandingSpotNear(tx: number, ty: number, angle: number, preferBehind: boolean): { x: number; y: number } | null {
    const offsets = preferBehind
      ? [
          { a: angle, r: 0.85 },
          { a: angle + Math.PI, r: 0.85 },
          { a: angle + Math.PI / 2, r: 0.85 },
          { a: angle - Math.PI / 2, r: 0.85 },
        ]
      : [
          { a: angle + Math.PI, r: 0.9 },
          { a: angle, r: 0.9 },
          { a: angle + Math.PI / 2, r: 0.9 },
          { a: angle - Math.PI / 2, r: 0.9 },
        ];
    for (const opt of offsets) {
      const cx = tx + Math.cos(opt.a) * opt.r;
      const cy = ty + Math.sin(opt.a) * opt.r;
      if (this.isWalkable(cx, cy)) return { x: cx, y: cy };
    }
    return null;
  }

  private executeSkillEffect(skill: SkillDef, target: MonsterEntity | null): void {
    const stats = computePlayerStats(this.player);
    const powerBase = skill.damageType === 'magic' ? stats.matk : stats.atk;
    const guaranteedCrit = this.player.buffs.stealthTimer > 0 && skill.damageType !== 'support';
    const critChance = stats.critChance + (skill.bonusCrit ?? 0);
    const isCrit = guaranteedCrit || Math.random() < critChance;
    if (guaranteedCrit) this.player.buffs.stealthTimer = 0;

    const calcDamage = (extraMult = 1): number =>
      Math.round(powerBase * skill.powerMultiplier * extraMult * (0.94 + Math.random() * 0.14) * (isCrit ? 1.65 : 1));

    if (skill.effectType === 'melee_strike' && target) {
      sound.playAttack();
      const belowExec = skill.executeThreshold && target.hp / target.maxHp <= skill.executeThreshold;
      const dmg = calcDamage(belowExec ? 1.7 : 1);
      this.effects.push({
        x: target.x,
        y: target.y,
        radius: 0.9,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        age: 0,
        duration: 0.3,
        kind: 'slash',
      });
      this.spawnBurst(target.x, target.y, skill.color, 10);
      this.damageMonster(target, dmg, isCrit);
      return;
    }

    if (skill.effectType === 'aoe_self') {
      sound.playMagic();
      const radius = skill.aoeRadius ?? 2.4;
      this.effects.push({
        x: this.player.x,
        y: this.player.y,
        radius,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        age: 0,
        duration: 0.45,
        kind: 'nova',
      });
      this.spawnBurst(this.player.x, this.player.y, skill.color, 16);
      let closestHit: MonsterEntity | null = null;
      let closestHitDist = Infinity;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        const d = distance(this.player.x, this.player.y, m.x, m.y);
        if (d <= radius) {
          this.damageMonster(m, calcDamage(), isCrit);
          if (skill.id === 'mage_frostnova') {
            m.slowTimer = 4.0;
          }
          if (m.alive && d < closestHitDist) {
            closestHitDist = d;
            closestHit = m;
          }
        }
      }
      if (!this.selectedTarget && closestHit) {
        this.selectedTarget = { kind: 'monster', id: closestHit.uid };
        this.autoChaseMonster = true;
      }
      return;
    }

    if (skill.effectType === 'dash_strike' && target) {
      sound.playAttack();
      const angle = Math.atan2(target.y - this.player.y, target.x - this.player.x);
      const landing = this.findLandingSpotNear(target.x, target.y, angle, false);
      if (landing) {
        this.player.x = landing.x;
        this.player.y = landing.y;
      }
      this.effects.push({
        x: target.x,
        y: target.y,
        radius: 1.5,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        age: 0,
        duration: 0.4,
        kind: 'ring',
      });
      target.stunTimer = 2.0;
      this.spawnBurst(target.x, target.y, skill.color, 14);
      this.damageMonster(target, calcDamage(), isCrit);
      return;
    }

    if (skill.effectType === 'blink_strike' && target) {
      sound.playMagic();
      this.spawnBurst(this.player.x, this.player.y, skill.color, 10);
      const angle = Math.atan2(target.y - this.player.y, target.x - this.player.x);
      const landing = this.findLandingSpotNear(target.x, target.y, angle, true);
      if (landing) {
        this.player.x = landing.x;
        this.player.y = landing.y;
      }
      this.spawnBurst(this.player.x, this.player.y, skill.secondaryColor, 12);
      this.damageMonster(target, calcDamage(), isCrit);
      return;
    }

    if (skill.effectType === 'projectile' && target) {
      sound.playMagic();
      this.projectiles.push({
        id: `proj_${this.uidCounter++}`,
        fromPlayer: true,
        x: this.player.x,
        y: this.player.y,
        targetX: target.x,
        targetY: target.y,
        targetUid: target.uid,
        speed: 14,
        damage: calcDamage(),
        isCrit,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        style: skill.damageType === 'physical' ? 'arrow' : 'bolt',
      });
      return;
    }

    if (skill.effectType === 'poison_shot' && target) {
      sound.playArrow();
      this.projectiles.push({
        id: `proj_${this.uidCounter++}`,
        fromPlayer: true,
        x: this.player.x,
        y: this.player.y,
        targetX: target.x,
        targetY: target.y,
        targetUid: target.uid,
        speed: 13.5,
        damage: calcDamage(),
        isCrit,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        applyPoison: true,
        style: 'arrow',
      });
      return;
    }

    if (skill.effectType === 'aoe_target' && target) {
      sound.playMagic();
      this.projectiles.push({
        id: `proj_${this.uidCounter++}`,
        fromPlayer: true,
        x: this.player.x,
        y: this.player.y,
        targetX: target.x,
        targetY: target.y,
        targetUid: target.uid,
        speed: 11.5,
        damage: calcDamage(),
        isCrit,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        aoeRadius: skill.aoeRadius ?? 2.3,
        style: skill.damageType === 'magic' ? 'fireball' : 'arrow',
      });
      return;
    }

    if (skill.effectType === 'holy_pillar' && target) {
      sound.playMagic();
      const radius = skill.aoeRadius ?? 2.3;
      this.effects.push({
        x: target.x,
        y: target.y,
        radius,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        age: 0,
        duration: 0.55,
        kind: 'pillar',
      });
      this.effects.push({
        x: target.x,
        y: target.y,
        radius,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        age: 0,
        duration: 0.5,
        kind: 'ring',
      });
      let totalDmg = 0;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        if (distance(target.x, target.y, m.x, m.y) <= radius) {
          const d = calcDamage();
          totalDmg += d;
          this.damageMonster(m, d, isCrit);
        }
      }
      if (totalDmg > 0 && skill.lifestealRatio) {
        this.healPlayer(Math.round(totalDmg * skill.lifestealRatio));
      }
      return;
    }

    if (skill.effectType === 'buff_shield') {
      sound.playHeal();
      this.player.buffs.shieldTimer = skill.duration ?? 8;
      this.player.buffs.shieldDefBonus = skill.id === 'warrior_aegis' ? 10 : 9;
      if (skill.id === 'mage_manashield') {
        this.player.mp = Math.min(stats.maxMp, this.player.mp + 25);
        this.addFloatingText(this.player.x, this.player.y, '+25 MP', '#60a5fa', 1);
      }
      this.effects.push({
        x: this.player.x,
        y: this.player.y,
        radius: 1.2,
        color: skill.color,
        secondaryColor: skill.secondaryColor,
        age: 0,
        duration: 0.45,
        kind: 'heal',
      });
      this.addFloatingText(this.player.x, this.player.y, `${skill.name}!`, skill.color, 1);
      return;
    }

    if (skill.effectType === 'buff_stealth') {
      sound.playMagic();
      this.player.buffs.stealthTimer = skill.duration ?? 5;
      this.spawnBurst(this.player.x, this.player.y, '#94a3b8', 14);
      this.addFloatingText(this.player.x, this.player.y, 'Furtivo!', '#cbd5e1', 1);
      return;
    }

    if (skill.effectType === 'buff_haste_backstep') {
      sound.playMagic();
      this.player.buffs.hasteTimer = skill.duration ?? 4;
      const stepBack = 1.6;
      const backMap = { se: [-1, -1], sw: [1, -1], ne: [-1, 1], nw: [1, 1] };
      const [bx, by] = backMap[this.player.facing];
      const len = Math.hypot(bx, by);
      this.tryMovePlayer((bx / len) * stepBack, (by / len) * stepBack);
      this.spawnBurst(this.player.x, this.player.y, skill.color, 12);
      this.addFloatingText(this.player.x, this.player.y, 'Velocidade+!', skill.color, 1);
      return;
    }

    if (skill.effectType === 'heal_self') {
      sound.playHeal();
      const amount = Math.round(stats.matk * skill.powerMultiplier + stats.maxHp * 0.18);
      this.healPlayer(amount);
      return;
    }

    if (skill.effectType === 'buff_regen') {
      sound.playHeal();
      this.player.buffs.regenTimer = skill.duration ?? 8;
      this.player.buffs.regenTickTimer = 0;
      this.player.buffs.shieldTimer = Math.max(this.player.buffs.shieldTimer, skill.duration ?? 8);
      this.player.buffs.shieldDefBonus = Math.max(this.player.buffs.shieldDefBonus, 5);
      this.addFloatingText(this.player.x, this.player.y, 'Bênção Solar!', '#facc15', 1);
    }
  }

  private markSpeciesSeen(species: MonsterSpecies): void {
    const entry = this.bestiary[species];
    if (!entry || entry.seen) return;
    entry.seen = true;
    const def = MONSTERS[species];
    this.showToast(`📖 Bestiário: ${def.name} avistado! Pressione [B] para consultar.`);
    this.saveGame(false);
    this.notifyUi();
  }

  private isFinalBossUnlocked(): boolean {
    if (this.defeatedFinalBoss) return true;
    const airBossQuest = this.quests.find((q) => q.questId === 'quest_air_boss');
    return airBossQuest?.status === 'completed';
  }

  private spawnFinalBossIfUnlocked(): void {
    if (this.map.id !== 'air_santuario' || !this.isFinalBossUnlocked()) return;
    if (this.monsters.some((m) => m.defId === 'boss_nulivoro')) return;
    const sp = this.map.monsterSpawns.find((s) => s.defId === 'boss_nulivoro');
    if (!sp) return;
    const boss = this.createMonsterFromSpawn(sp.uid, sp.defId, sp.x, sp.y);
    this.monsters.push(boss);
    this.spawnBurst(boss.x, boss.y, '#c084fc', 36);
    this.effects.push({
      x: boss.x,
      y: boss.y,
      radius: 3.4,
      color: '#c084fc',
      secondaryColor: '#fef08a',
      age: 0,
      duration: 0.9,
      kind: 'nova',
    });
    sound.playLevelUp();
    this.showToast('🌀 O Altar da Fratura se rasgou! Nulívoro apareceu no sudeste do Santuário das Nuvens!');
  }

  private startFinalBossDuel(boss: MonsterEntity): void {
    if (this.finalBossDuelActive || this.map.biome === 'rift') return;
    this.finalBossDuelActive = true;
    this.awakenedDuelSeconds = 0;
    this.stashedMonstersDuringDuel = this.monsters.filter((m) => m.uid !== boss.uid && !m.isSummonedMinion);
    this.monsters = [boss];
    this.projectiles = this.projectiles.filter(
      (p) => p.fromPlayer || p.sourceSpecies === 'boss_nulivoro'
    );
    this.showToast('⚡ DUELO FINAL INICIADO! O mapa foi isolado — apenas você e Nulívoro!');
    this.notifyUi();
  }

  private endFinalBossDuel(resetBoss: boolean, reasonToast?: string): void {
    if (!this.finalBossDuelActive) return;
    this.finalBossDuelActive = false;

    const boss = this.monsters.find((m) => m.defId === 'boss_nulivoro');
    if (resetBoss && boss && boss.alive) {
      boss.hp = boss.maxHp;
      boss.bossEnraged = false;
      boss.bossSpecialTimer = 4.5;
      boss.poisonTimer = 0;
      boss.poisonTickTimer = 0;
      boss.poisonDamage = 0;
      boss.stunTimer = 0;
      boss.slowTimer = 0;
      boss.hitFlash = 0;
      boss.attackAnimTimer = 0;
      boss.x = boss.homeX;
      boss.y = boss.homeY;
      boss.wanderTargetX = boss.homeX;
      boss.wanderTargetY = boss.homeY;
      boss.isMoving = false;
      this.bossTelegraphs = [];
      this.projectiles = this.projectiles.filter((p) => p.fromPlayer);
    }

    // Restore all other map creatures cleanly at their home positions with full HP
    for (const stashed of this.stashedMonstersDuringDuel) {
      if (this.monsters.some((m) => m.uid === stashed.uid)) continue;
      if (stashed.alive) {
        stashed.hp = stashed.maxHp;
        stashed.x = stashed.homeX;
        stashed.y = stashed.homeY;
        stashed.wanderTargetX = stashed.homeX;
        stashed.wanderTargetY = stashed.homeY;
        stashed.poisonTimer = 0;
        stashed.stunTimer = 0;
        stashed.slowTimer = 0;
        stashed.bossEnraged = false;
      }
      this.monsters.push(stashed);
    }
    this.stashedMonstersDuringDuel = [];

    if (reasonToast) {
      this.showToast(reasonToast);
    }
    this.notifyUi();
  }

  private isFinalBossSealed(def: { isFinalBoss?: boolean }): boolean {
    return Boolean(def.isFinalBoss && (!this.isFinalBossUnlocked() || this.collectedCores.size < 5));
  }

  private damageMonster(monster: MonsterEntity, rawDamage: number, isCrit: boolean): void {
    if (!monster.alive || monster.isPacified) return;
    const def = MONSTERS[monster.defId];
    if (this.isFinalBossSealed(def)) {
      sound.playError();
      this.showToast(
        `🔒 Nulívoro está selado! Purifique os 5 Núcleos Elementais (${this.collectedCores.size}/5) para despertá-lo.`
      );
      this.selectedTarget = null;
      this.autoChaseMonster = false;
      return;
    }

    const mastery = getSpeciesMasteryBonuses(this.bestiary[monster.defId]?.kills ?? 0);
    const boostedRaw = Math.round(rawDamage * (1 + mastery.damageBonus));
    const bossHeroicDef: Record<string, number> = {
      boss_cervorion: 205,
      boss_pirofenix: 220,
      boss_leviacral: 235,
      boss_crioursa: 250,
      boss_zefirion: 265,
      boss_nulivoro: 295,
    };
    const regularHeroicDef: Record<string, number> = {
      moss_wolf: 85,
      thorn_wasp: 100,
      stone_turtle: 120,
      ash_salamander: 110,
      ember_scorpion: 125,
      magma_bull: 145,
      tide_frog: 135,
      glow_ray: 150,
      kelp_crab: 170,
      frost_fox: 155,
      glacial_owl: 175,
      ice_mammoth: 195,
      wind_lynx: 180,
      storm_falcon: 200,
      cloud_griffin: 225,
    };
    const effectiveDef = monster.riftLevel
      ? Math.round((4 + monster.riftLevel * 1.65) * (def.isBoss ? 1.3 : 1))
      : monster.isAwakened
        ? def.isBoss
          ? bossHeroicDef[def.id] ?? 220
          : regularHeroicDef[def.id] ?? Math.round(def.def * 2.4 + (monster.heroicLevel ?? 60) * 1.2)
        : def.def;
    const finalDamage = Math.max(1, boostedRaw - Math.round(effectiveDef * 0.65));
    monster.hp = Math.max(0, monster.hp - finalDamage);
    monster.hitFlash = 0.16;
    sound.playHit(isCrit);

    this.addFloatingText(
      monster.x,
      monster.y,
      isCrit ? `CRÍTICO! -${finalDamage}` : `-${finalDamage}`,
      isCrit ? '#fde047' : '#ffffff',
      isCrit ? 1.2 : 1.0
    );
    this.spawnBurst(monster.x, monster.y, isCrit ? '#fde047' : '#f87171', isCrit ? 10 : 5);

    if (def.isFinalBoss && !this.finalBossDuelActive) {
      this.startFinalBossDuel(monster);
    }

    // Phase 2 Enrage at <= 50% HP: +35% ATK, +20% Speed, faster specials + summons 2 biome minions (except Final Boss solo duel!)
    if (def.isBoss && !monster.bossEnraged && monster.hp > 0 && monster.hp <= monster.maxHp * 0.5) {
      monster.bossEnraged = true;
      monster.bossSpecialTimer = Math.min(monster.bossSpecialTimer ?? 2, 1.4);
      sound.playLevelUp();
      this.spawnBurst(monster.x, monster.y, '#ef4444', 28);
      this.effects.push({
        x: monster.x,
        y: monster.y,
        radius: 3.4,
        color: '#ef4444',
        secondaryColor: '#facc15',
        age: 0,
        duration: 0.75,
        kind: 'nova',
      });
      this.addFloatingText(monster.x, monster.y, '💢 FASE 2 — FÚRIA!', '#f87171', 1.35);
      if (def.isFinalBoss) {
        this.showToast(`💢 ${def.name} entrou em FÚRIA! (+35% Dano, rajadas de 8 Orbes e especiais acelerados!)`);
      } else {
        this.showToast(`💢 ${def.name} entrou em FÚRIA! (+35% Dano, ataques rápidos e reforços invocados!)`);
        this.summonBossMinions(monster);
      }
    }

    if (monster.hp <= 0) {
      this.handleMonsterDeath(monster);
    }
  }

  private summonBossMinions(boss: MonsterEntity): void {
    if (this.monsters.filter((m) => m.alive).length >= 14) return;
    const minionByBiome: Record<string, MonsterSpecies> = {
      forest: 'musgolobo',
      fire: 'cinzalamandra',
      water: 'sapomares',
      ice: 'rapogelo',
      air: 'linxvento',
      rift: 'linxvento',
    };
    const minionSpecies = minionByBiome[MONSTERS[boss.defId].biome] ?? 'musgolobo';
    for (const offset of [
      { dx: -1.6, dy: 0.8 },
      { dx: 1.6, dy: 0.8 },
    ]) {
      const mx = boss.x + offset.dx;
      const my = boss.y + offset.dy;
      if (!this.isWalkable(mx, my)) continue;
      const minion = this.createMonsterFromSpawn(
        `minion_${this.uidCounter++}`,
        minionSpecies,
        mx,
        my,
        this.map.biome === 'rift' ? this.riftFloor : 0
      );
      minion.isSummonedMinion = true;
      this.monsters.push(minion);
      this.spawnBurst(mx, my, '#f97316', 12);
    }
  }

  private findNearbyAutoRetarget(): MonsterEntity | null {
    if (this.player.deadTimer > 0) return null;
    const stats = computePlayerStats(this.player);
    const maxRadius = stats.attackRange >= 3 ? Math.min(6.2, stats.attackRange + 0.5) : 4.6;

    let closest: MonsterEntity | null = null;
    let minD = maxRadius;
    for (const m of this.monsters) {
      if (!m.alive || m.isPacified) continue;
      const d = distance(this.player.x, this.player.y, m.x, m.y);
      if (d <= minD) {
        minD = d;
        closest = m;
      }
    }
    return closest;
  }

  private handleMonsterDeath(monster: MonsterEntity): void {
    const def = MONSTERS[monster.defId];
    monster.alive = false;
    monster.respawnTimer = def.isFinalBoss ? 1.8 : def.respawnSeconds;
    monster.deathAnimTimer = 0.65;
    monster.attackAnimTimer = 0;
    monster.isMoving = false;
    monster.poisonTimer = 0;
    monster.stunTimer = 0;

    const wasSelected =
      this.selectedTarget?.kind === 'monster' && this.selectedTarget.id === monster.uid;
    if (wasSelected) {
      this.pendingSkill = null;
      const nextTarget = this.findNearbyAutoRetarget();
      if (nextTarget) {
        this.selectedTarget = { kind: 'monster', id: nextTarget.uid };
        this.autoChaseMonster = true;
        this.markSpeciesSeen(nextTarget.defId);
        const stats = computePlayerStats(this.player);
        if (
          this.keysDown.size === 0 &&
          distance(this.player.x, this.player.y, nextTarget.x, nextTarget.y) > stats.attackRange
        ) {
          this.player.moveTarget = { x: nextTarget.x, y: nextTarget.y };
        }
        this.effects.push({
          x: nextTarget.x,
          y: nextTarget.y,
          radius: 0.72,
          color: '#ef4444',
          secondaryColor: '#fde047',
          age: 0,
          duration: 0.28,
          kind: 'ring',
        });
      } else {
        this.selectedTarget = null;
        this.autoChaseMonster = false;
      }
    }

    this.spawnBurst(monster.x, monster.y, '#4ade80', 16);

    // Bestiary kill tracking & mastery bonuses
    const bEntry = this.bestiary[monster.defId];
    if (bEntry) {
      bEntry.seen = true;
      bEntry.kills += 1;
    }
    const mastery = getSpeciesMasteryBonuses(bEntry?.kills ?? 0);

    const totalXp = Math.round(def.xpReward * (1 + mastery.xpBonus));
    this.gainXp(totalXp);

    // Award newly reached Bestiary tier rewards (10 / 50 / 100 / 250 / 500)
    if (bEntry) {
      const reachedTier = getBestiaryTierLevel(bEntry.kills);
      if (reachedTier > bEntry.claimedTier) {
        for (const tierDef of BESTIARY_TIERS) {
          if (tierDef.tier <= bEntry.claimedTier || tierDef.tier > reachedTier) continue;
          bEntry.claimedTier = tierDef.tier;
          this.player.gold += tierDef.rewardGold;
          if (tierDef.rewardAttrPoints > 0) {
            this.player.unspentAttributePoints += tierDef.rewardAttrPoints;
          }
          this.gainXp(tierDef.rewardXp);
          sound.playLevelUp();
          this.spawnBurst(this.player.x, this.player.y, tierDef.color, 20);
          const ptText = tierDef.rewardAttrPoints > 0 ? ` +${tierDef.rewardAttrPoints} Pt Atributo` : '';
          this.showToast(
            `📖 Bestiário: ${def.name} Nv.${tierDef.tier} (${tierDef.name})! +${tierDef.rewardXp} XP · +${tierDef.rewardGold} Ouro${ptText}`
          );
        }
        this.saveGame(false);
      }
    }

    // Spawn floor gold drop (boosted by Bestiary mastery; Heroic +25% bonus applies strictly to Bosses)
    const baseGold = def.goldMin + Math.floor(Math.random() * (def.goldMax - def.goldMin + 1));
    const heroicGoldBonus = monster.isAwakened && def.isBoss ? 0.25 : 0;
    const goldAmt = Math.round(baseGold * (1 + mastery.goldBonus + heroicGoldBonus));
    this.spawnFloorDrop({
      x: monster.x + (Math.random() - 0.5) * 0.6,
      y: monster.y + (Math.random() - 0.5) * 0.6,
      gold: goldAmt,
      label: `${goldAmt} Ouro`,
      color: '#fbbf24',
      isInitial: false,
    });

    // Roll monster item drops onto the ground (Heroic drop bonus applies strictly to Bosses & Nulivoro)
    const riftDropBonus =
      this.map.biome === 'rift' ? Math.min(1.5, Math.max(0, this.riftFloor - 1) * 0.05) : 0;
    const heroicDropBonus = monster.isAwakened && def.isBoss ? 0.25 : 0;
    for (const entry of def.drops) {
      const effectiveChance = Math.min(
        0.95,
        entry.chance * (1 + mastery.dropChanceBonus + riftDropBonus + heroicDropBonus)
      );
      if (Math.random() <= effectiveChance) {
        const item = ITEMS[entry.itemId];
        if (!item) continue;
        this.spawnFloorDrop({
          x: monster.x + (Math.random() - 0.5) * 0.9,
          y: monster.y + (Math.random() - 0.5) * 0.9,
          itemId: item.id,
          label: item.name,
          color: item.color,
          isInitial: false,
        });
      }
    }

    // Guardian Boss -> Grant Elemental Core (1/5 -> 5/5)!
    if (def.grantsCore && !this.collectedCores.has(def.grantsCore)) {
      this.collectedCores.add(def.grantsCore);
      if (this.coreSplits[def.grantsCore] === undefined) {
        this.coreSplits[def.grantsCore] = Math.max(1, Math.round(this.playTimeSeconds));
      }
      const coreLabels: Record<ElementalCoreId, string> = {
        forest: '🌿 Núcleo da Floresta',
        fire: '🔥 Núcleo do Fogo',
        water: '💧 Núcleo da Água',
        ice: '❄️ Núcleo do Gelo',
        air: '🌪️ Núcleo do Ar',
      };
      sound.playLevelUp();
      this.spawnBurst(monster.x, monster.y, '#fef08a', 34);
      this.effects.push({
        x: monster.x,
        y: monster.y,
        radius: 3.0,
        color: '#facc15',
        secondaryColor: '#38bdf8',
        age: 0,
        duration: 0.9,
        kind: 'nova',
      });
      this.showToast(
        `💎 ${coreLabels[def.grantsCore]} purificado! (${this.collectedCores.size}/5 Núcleos Elementais)`
      );
      this.saveGame(false);
    }

    // Final Boss (Nulívoro) -> Award Champion/Heroic Achievement, record full campaign time & unlock Endgame/Rift!
    if (def.isFinalBoss) {
      const runMode: CampaignMode = monster.isAwakened ? 'awakened' : 'normal';
      const totalRunSeconds = Math.max(1, Math.round(this.playTimeSeconds));
      this.endFinalBossDuel(false);
      const firstClearInMode = !this.defeatedFinalBoss;
      this.defeatedFinalBoss = true;
      if (runMode === 'normal') {
        this.normalDefeatedFinalBoss = true;
        this.achievements.add('campaign_normal');
      } else {
        this.achievements.add('campaign_heroic');
      }
      sound.playLevelUp();
      this.spawnBurst(monster.x, monster.y, runMode === 'awakened' ? '#f97316' : '#c084fc', 42);
      if (runMode === 'awakened') {
        this.showToast(
          firstClearInMode
            ? '🏆 NULÍVORO HEROICO (Nv.100) DERROTADO! Conquista 🔥 Conquistador Heroico + Fenda no Heroico liberados!'
            : '🏆 Nulívoro Heroico vencido! Tempo registrado no Ranking Heroico!'
        );
      } else {
        this.showToast(
          '🏆 NULÍVORO DERROTADO! Conquista ★ Guardião de Aethelgard + Modo Heroico (no Lobby) & Fenda desbloqueados!'
        );
      }
      if (this.activeAccountId && this.activeCharacterId) {
        const recorded = recordAccountCampaignRun(this.activeAccountId, {
          characterId: this.activeCharacterId,
          characterName: this.player.name,
          classId: this.player.classId,
          gender: this.player.gender,
          level: this.player.level,
          mode: runMode,
          totalSeconds: totalRunSeconds,
          coreSplits: { ...this.coreSplits },
          questSplits: { ...this.questSplits },
          completedAt: new Date().toISOString(),
        });
        if (recorded) {
          this.victorySummary = recorded;
          this.openModal = 'victory';
        }
      }
      this.saveGame(false);
    }

    // Heroic Bosses (Nv.80) & Nulívoro (Nv.100) -> Exclusive biome-themed Heroic Epic & Legendary drops with WoW trade-offs!
    if (monster.isAwakened && def.isBoss) {
      const bossLoot = HEROIC_BOSS_LOOT[monster.defId];
      if (bossLoot) {
        const epicChance = def.isFinalBoss ? 0.55 : 0.42;
        const legChance = def.isFinalBoss ? 0.25 : 0.14;
        if (bossLoot.epicIds.length > 0 && Math.random() <= epicChance) {
          const eid = bossLoot.epicIds[Math.floor(Math.random() * bossLoot.epicIds.length)];
          const item = ITEMS[eid];
          if (item) {
            this.spawnFloorDrop({
              x: monster.x + 0.4,
              y: monster.y - 0.3,
              itemId: item.id,
              label: item.name,
              color: item.color,
              isInitial: false,
            });
          }
        }
        if (bossLoot.legendaryIds.length > 0 && Math.random() <= legChance) {
          const lid = bossLoot.legendaryIds[Math.floor(Math.random() * bossLoot.legendaryIds.length)];
          const item = ITEMS[lid];
          if (item) {
            this.spawnFloorDrop({
              x: monster.x - 0.4,
              y: monster.y + 0.3,
              itemId: item.id,
              label: item.name,
              color: item.color,
              isInitial: false,
            });
          }
        }
      }
    }

    // Infinite Rift wave completion check!
    if (this.map.biome === 'rift') {
      const aliveLeft = this.monsters.filter((m) => m.alive).length;
      if (aliveLeft === 0 && this.riftNextFloorTimer <= 0) {
        const cleared = this.riftFloor;
        if (this.riftMode === 'highlander') {
          if (cleared > this.bestHighlanderFloor) this.bestHighlanderFloor = cleared;
        } else if (cleared > this.bestRiftFloor) {
          this.bestRiftFloor = cleared;
        }
        this.awardRiftFloorDrops(cleared);
        this.riftNextFloorTimer = RIFT_INTERMISSION_SECONDS;
        this.showToast(`🌀 Andar ${cleared} concluído! Prepare-se para o Andar ${cleared + 1}...`);
        this.saveGame(false);
        this.notifyUi();
      }
    }

    for (const qp of this.quests) {
      if (qp.status !== 'active') continue;
      const qDef = getQuestDef(qp.questId, this.awakenedMode);
      if (!qDef || qDef.biome !== this.map.biome) continue;
      if (qDef.targetMonsterSpecies && qDef.targetMonsterSpecies !== monster.defId) continue;
      if (qp.monstersDefeated >= qDef.monstersRequired) continue;

      qp.monstersDefeated += 1;
      if (isQuestReadyToTurnIn(qDef, qp)) {
        const giver = this.map.npcs.find((n) => n.id === qDef.giverNpcId);
        this.showToast(`Missão "${qDef.title}" pronta! Entregue para ${giver?.name ?? 'o NPC'}.`);
      }
    }
    this.notifyUi();
  }

  private gainXp(amount: number): void {
    if (this.player.level >= MAX_PLAYER_LEVEL) {
      this.player.xp = this.player.xpToNext;
      return;
    }

    this.player.xp += amount;
    this.addFloatingText(this.player.x, this.player.y - 0.4, `+${amount} XP`, '#c084fc', 0.95);

    while (this.player.xp >= this.player.xpToNext && this.player.level < MAX_PLAYER_LEVEL) {
      this.player.xp -= this.player.xpToNext;
      this.player.level += 1;
      this.player.xpToNext = xpNeededForLevel(this.player.level);
      const ptsGained = attributePointsForLevel(this.player.level);
      this.player.unspentAttributePoints += ptsGained;
      const stats = computePlayerStats(this.player);
      this.player.hp = stats.maxHp;
      this.player.mp = stats.maxMp;
      sound.playLevelUp();
      this.spawnBurst(this.player.x, this.player.y, '#fde047', 24);
      this.effects.push({
        x: this.player.x,
        y: this.player.y,
        radius: 1.8,
        color: '#fde047',
        secondaryColor: '#ffffff',
        age: 0,
        duration: 0.7,
        kind: 'ring',
      });
      const isMilestone = ptsGained >= 10;
      const reachedCap = this.player.level >= MAX_PLAYER_LEVEL;
      if (reachedCap) {
        this.player.xp = this.player.xpToNext;
      }
      this.addFloatingText(
        this.player.x,
        this.player.y,
        reachedCap
          ? `NÍVEL MÁXIMO ${MAX_PLAYER_LEVEL}!`
          : isMilestone
            ? `MARCO NV.${this.player.level}! +${ptsGained} PTS`
            : `NÍVEL ${this.player.level}! +${ptsGained} PT`,
        '#fde047',
        isMilestone || reachedCap ? 1.45 : 1.3
      );
      this.showToast(
        reachedCap
          ? `Você atingiu o Nível Máximo (${MAX_PLAYER_LEVEL})! +${ptsGained} pontos de atributo!`
          : isMilestone
            ? `Marco de Nível ${this.player.level}! Você ganhou +${ptsGained} pontos de atributo! Abra a Ficha [C].`
            : `Nível ${this.player.level} alcançado! +${ptsGained} ponto de atributo disponível na Ficha [C].`
      );
      this.saveGame(false);
    }
  }

  private healPlayer(amount: number): void {
    const stats = computePlayerStats(this.player);
    const actual = Math.min(stats.maxHp - Math.round(this.player.hp), amount);
    this.player.hp = Math.min(stats.maxHp, this.player.hp + amount);
    this.effects.push({
      x: this.player.x,
      y: this.player.y,
      radius: 1.0,
      color: '#4ade80',
      secondaryColor: '#bbf7d0',
      age: 0,
      duration: 0.45,
      kind: 'heal',
    });
    this.addFloatingText(this.player.x, this.player.y, `+${Math.max(1, actual)} HP`, '#4ade80', 1.05);
  }

  private damagePlayer(
    rawDamage: number,
    sourceSpecies?: MonsterSpecies,
    attackerLevel?: number
  ): void {
    if (this.player.deadTimer > 0) return;
    const stats = computePlayerStats(this.player);
    const mastery = sourceSpecies
      ? getSpeciesMasteryBonuses(this.bestiary[sourceSpecies]?.kills ?? 0)
      : null;
    const reducedRaw = mastery ? rawDamage * (1 - mastery.damageReduction) : rawDamage;

    const effectiveLevel =
      attackerLevel ?? (sourceSpecies ? MONSTERS[sourceSpecies].level : this.player.level);
    // Percentage armor mitigation curve (prevents flat DEF subtraction from zeroing damage of higher-level enemies)
    const defCurve = 45 + effectiveLevel * 5.5;
    const armorMitigation = Math.min(0.68, Math.max(0, stats.def) / (Math.max(0, stats.def) + defCurve));

    // Level difference pressure: higher-level monsters hit harder; much lower-level monsters deal minimal chip damage
    const levelDiff = effectiveLevel - this.player.level;
    let levelMult = 1.0;
    if (levelDiff > 0) {
      levelMult = Math.min(1.65, 1 + levelDiff * 0.09);
    } else if (levelDiff < -2) {
      levelMult = Math.max(0.22, 1 + (levelDiff + 2) * 0.08);
    }

    const dmg = Math.max(1, Math.round(reducedRaw * (1 - armorMitigation) * levelMult));
    this.player.hp = Math.max(0, this.player.hp - dmg);
    this.player.hitFlash = 0.2;
    sound.playHit(false);
    this.addFloatingText(this.player.x, this.player.y, `-${dmg}`, '#f87171', 1.0);

    if (this.player.hp <= 0) {
      // Remain fallen on the ground for 3 seconds playing the death animation before respawning
      this.player.hp = 0;
      this.player.deadTimer = PLAYER_DEATH_RESPAWN_SECONDS;
      this.player.isMoving = false;
      this.player.moveTarget = null;
      this.selectedTarget = null;
      this.autoChaseMonster = false;
      this.pendingSkill = null;
      this.keysDown.clear();
      // Cancel all in-flight projectiles and AoE telegraphs, and reset all monsters & bosses
      this.projectiles = [];
      this.riftNextFloorTimer = 0;
      this.resetAllMonstersAfterPlayerDeath(false);
      this.addFloatingText(this.player.x, this.player.y, '💀 Derrotado!', '#f87171', 1.25);
      this.showToast('Você foi derrotado! Todos os inimigos recuperaram o HP. Revivendo em 3s...');
      this.notifyUi();
    }
  }

  private resetAllMonstersAfterPlayerDeath(returnHome: boolean): void {
    this.bossTelegraphs = [];
    if (this.finalBossDuelActive) {
      this.endFinalBossDuel(true);
    }
    // Despawn temporary boss minions so encounters restart cleanly
    this.monsters = this.monsters.filter((m) => !m.isSummonedMinion);

    for (const m of this.monsters) {
      if (!m.alive) continue;
      const def = MONSTERS[m.defId];
      const wasDamaged = m.hp < m.maxHp;
      m.hp = m.maxHp;
      m.hitFlash = 0;
      m.stunTimer = 0;
      m.slowTimer = 0;
      m.poisonTimer = 0;
      m.poisonTickTimer = 0;
      m.poisonDamage = 0;
      m.attackAnimTimer = 0;
      m.attackTimer = Math.max(m.attackTimer, 1.0);
      m.bossEnraged = false;
      m.bossSpecialTimer = 4.5;

      if (returnHome) {
        m.x = m.homeX;
        m.y = m.homeY;
        m.wanderTargetX = m.homeX;
        m.wanderTargetY = m.homeY;
        m.isMoving = false;
      }

      if (!returnHome && wasDamaged && def.isBoss) {
        this.addFloatingText(m.x, m.y, 'HP Restaurado!', '#fbbf24', 1.1);
      }
    }
  }

  private awardRiftFloorDrops(cleared: number): void {
    if (cleared <= this.lastRewardedRiftFloor) return;
    this.lastRewardedRiftFloor = cleared;

    const bonusGold = 1800 + cleared * 950;
    this.player.gold += bonusGold;
    this.addFloatingText(this.player.x, this.player.y, `+${bonusGold} Ouro (Andar ${cleared}!)`, '#fbbf24', 1.2);

    const floorStepIdx = Math.max(0, cleared - 1);
    const isBossFloor = cleared % 3 === 0;

    // Rare floor drop: 12% + 1.5%/floor (cap 50%), matched to the floor's level band
    const rareChance = Math.min(0.5, 0.12 + floorStepIdx * 0.015);
    if (Math.random() <= rareChance) {
      const targetMaxLvl = Math.min(50, cleared * RIFT_LEVEL_STEP);
      const targetMinLvl = Math.max(1, targetMaxLvl - 15);
      const allRares = Object.values(ITEMS).filter(
        (it) => it.rarity === 'rare' && it.category !== 'consumable'
      );
      const bandRares = allRares.filter((it) => {
        const req = it.requiredLevel ?? 1;
        return req >= targetMinLvl && req <= targetMaxLvl;
      });
      const rarePool = bandRares.length > 0 ? bandRares : allRares;
      const item = rarePool[Math.floor(Math.random() * rarePool.length)];
      if (item) {
        this.spawnFloorDrop({
          x: this.player.x,
          y: this.player.y - 0.75,
          itemId: item.id,
          label: item.name,
          color: item.color,
          isInitial: false,
        });
      }
    }

    const epicIds = [
      'epic_helm',
      'epic_armor',
      'epic_cloak',
      'epic_boots',
      'epic_accessory',
      'epic_warrior_blade',
      'epic_mage_staff',
      'epic_archer_bow',
      'epic_assassin_daggers',
      'epic_healer_scepter',
    ];
    const legIds = [
      'legendary_helm',
      'legendary_armor',
      'legendary_cloak',
      'legendary_boots',
      'legendary_accessory',
      'legendary_warrior_blade',
      'legendary_mage_staff',
      'legendary_archer_bow',
      'legendary_assassin_daggers',
      'legendary_healer_scepter',
    ];

    // Epic floor drop: 2% + 1.2%/floor (cap 35%, +6% on boss floors)
    const epicChance = Math.min(0.35, 0.02 + floorStepIdx * 0.012 + (isBossFloor ? 0.06 : 0));
    if (Math.random() <= epicChance) {
      const item = ITEMS[epicIds[Math.floor(Math.random() * epicIds.length)]];
      if (item) {
        this.spawnFloorDrop({
          x: this.player.x + 0.8,
          y: this.player.y,
          itemId: item.id,
          label: item.name,
          color: item.color,
          isInitial: false,
        });
      }
    }

    // Legendary floor drop: 0.5% + 0.5%/floor (cap 15%, +2% on boss floors) + 0.2% pity per dry floor
    const baseLegChance = Math.min(0.15, 0.005 + floorStepIdx * 0.005 + (isBossFloor ? 0.02 : 0));
    const totalLegChance = Math.min(1, baseLegChance + this.riftLegendaryPity * 0.002);
    if (Math.random() <= totalLegChance) {
      const item = ITEMS[legIds[Math.floor(Math.random() * legIds.length)]];
      if (item) {
        this.riftLegendaryPity = 0;
        this.spawnFloorDrop({
          x: this.player.x - 0.8,
          y: this.player.y,
          itemId: item.id,
          label: item.name,
          color: item.color,
          isInitial: false,
        });
      }
    } else {
      this.riftLegendaryPity += 1;
    }
  }

  private updateMonsters(dt: number): void {
    if (this.map.biome === 'rift') {
      if (this.riftNextFloorTimer > 0) {
        this.riftNextFloorTimer -= dt;
        if (this.riftNextFloorTimer <= 0) {
          this.riftFloor += 1;
          this.spawnRiftFloor(this.riftFloor);
        }
      } else if (this.player.deadTimer <= 0 && this.monsters.some((m) => m.alive)) {
        this.riftFloorTimer = Math.max(0, this.riftFloorTimer - dt);
        if (this.riftFloorTimer <= 0) {
          if (this.riftMode === 'highlander') {
            // Highlander Mode: time never eliminates — surviving monsters carry over and stack with the next floor's wave!
            const survivedFloor = this.riftFloor;
            if (survivedFloor > this.bestHighlanderFloor) {
              this.bestHighlanderFloor = survivedFloor;
            }
            this.awardRiftFloorDrops(survivedFloor);
            this.riftFloor += 1;
            this.spawnRiftFloor(this.riftFloor, true);
            this.saveGame(false);
            return;
          }
          this.exitRiftToPreviousMap('timeout', Math.max(1, this.riftFloor));
          return;
        }
      }
    }

    for (const m of this.monsters) {
      const def = MONSTERS[m.defId];

      if (!m.alive) {
        if ((m.deathAnimTimer ?? 0) > 0) {
          m.deathAnimTimer = Math.max(0, (m.deathAnimTimer ?? 0) - dt);
        }
        if (this.map.biome === 'rift' || m.isSummonedMinion) continue;
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          const fresh = this.createMonsterFromSpawn(m.uid, m.defId, m.homeX, m.homeY);
          Object.assign(m, fresh);
        }
        continue;
      }

      m.animTime += dt;
      m.isMoving = false;
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.attackTimer > 0) m.attackTimer = Math.max(0, m.attackTimer - dt);
      if ((m.attackAnimTimer ?? 0) > 0) {
        m.attackAnimTimer = Math.max(0, (m.attackAnimTimer ?? 0) - dt);
      }
      if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - dt);

      if (m.poisonTimer > 0) {
        m.poisonTimer = Math.max(0, m.poisonTimer - dt);
        m.poisonTickTimer += dt;
        if (m.poisonTickTimer >= 1) {
          m.poisonTickTimer = 0;
          this.damageMonster(m, m.poisonDamage, false);
          if (!m.alive) continue;
        }
      }

      if (m.isPacified) {
        m.isMoving = false;
        continue;
      }

      if (m.stunTimer > 0) {
        m.stunTimer = Math.max(0, m.stunTimer - dt);
        continue;
      }

      const distToPlayer = distance(m.x, m.y, this.player.x, this.player.y);
      if (distToPlayer <= 7.5 && !this.bestiary[m.defId]?.seen) {
        this.markSpeciesSeen(m.defId);
      }
      const distFromHome = distance(m.x, m.y, m.homeX, m.homeY);
      const playerInSafeZone = this.isInSafeZone(this.player.x, this.player.y);

      // Final Boss solo duel lifecycle: exit duel & restore map creatures if player retreats to safe zone or flees far away
      if (def.isFinalBoss && this.finalBossDuelActive) {
        if (playerInSafeZone || distToPlayer > 12.0 || distFromHome > 10.0) {
          this.endFinalBossDuel(
            true,
            '⚡ Você saiu da batalha final! Nulívoro recuperou o HP e o Santuário voltou ao normal.'
          );
          break;
        }
      }

      const canAggro =
        this.player.deadTimer <= 0 &&
        !playerInSafeZone &&
        this.player.buffs.stealthTimer <= 0 &&
        !this.isFinalBossSealed(def) &&
        distFromHome < 8.5;
      const heroicSpeedMult = m.isAwakened ? (def.isBoss ? 1.12 : 1.1) : 1;
      const speed = def.speed * heroicSpeedMult * (m.slowTimer > 0 ? 0.5 : 1) * (m.bossEnraged ? 1.2 : 1);

      if (def.isFinalBoss && canAggro && !this.finalBossDuelActive && (distToPlayer <= def.aggroRange || m.hp < m.maxHp)) {
        this.startFinalBossDuel(m);
      }

      // Boss Telegraphed AoE Special Attack cycle!
      if (def.isBoss && canAggro && (distToPlayer <= def.aggroRange + 2.5 || m.hp < m.maxHp)) {
        m.bossSpecialTimer = (m.bossSpecialTimer ?? 4.5) - dt;
        if (m.bossSpecialTimer <= 0) {
          m.bossSpecialTimer = m.bossEnraged
            ? m.isAwakened
              ? 2.5
              : 3.2
            : m.isAwakened
              ? 3.9
              : 4.8;
          this.triggerBossSpecialAttack(m);
        }
      }

      if (canAggro && (distToPlayer <= def.aggroRange || m.hp < m.maxHp)) {
        if (distToPlayer <= def.attackRange) {
          m.facing = getFacing(this.player.x - m.x, this.player.y - m.y, m.facing);
          if (m.attackTimer <= 0) {
            this.monsterAttack(m);
            if (this.player.deadTimer > 0) break;
          }
          continue;
        }

        const dx = this.player.x - m.x;
        const dy = this.player.y - m.y;
        const stepX = (dx / distToPlayer) * speed * dt;
        const stepY = (dy / distToPlayer) * speed * dt;
        if (this.tryMoveMonster(m, stepX, stepY, false)) {
          m.isMoving = true;
          m.facing = getFacing(dx, dy, m.facing);
        }
        continue;
      }

      // When player is dead, monsters immediately disengage and step away from the body
      if (this.player.deadTimer > 0) {
        m.attackTimer = Math.max(m.attackTimer, 0.8);
        if (distToPlayer < 2.8) {
          const awayDx = m.x - this.player.x;
          const awayDy = m.y - this.player.y;
          const awayLen = Math.hypot(awayDx, awayDy) || 1;
          const stepX = (awayDx / awayLen) * (speed * 0.7) * dt;
          const stepY = (awayDy / awayLen) * (speed * 0.7) * dt;
          if (this.tryMoveMonster(m, stepX, stepY, true)) {
            m.isMoving = true;
            m.facing = getFacing(awayDx, awayDy, m.facing);
          }
          continue;
        }
      }

      // Return home or gentle idle wander (strictly respecting walkable land — never crossing water/void)
      if (distFromHome > 3.5) {
        const dx = m.homeX - m.x;
        const dy = m.homeY - m.y;
        const stepX = (dx / distFromHome) * speed * dt;
        const stepY = (dy / distFromHome) * speed * dt;
        if (this.tryMoveMonster(m, stepX, stepY, true)) {
          m.isMoving = true;
          m.facing = getFacing(dx, dy, m.facing);
        } else if (distFromHome > 6.5 && distToPlayer > 7.5 && this.isMonsterWalkable(m.homeX, m.homeY)) {
          // If blocked behind a river/chasm while player is far away, safely reset to home tile
          m.x = m.homeX;
          m.y = m.homeY;
        }
        continue;
      }

      m.wanderCooldown -= dt;
      if (m.wanderCooldown <= 0) {
        m.wanderCooldown = 3 + Math.random() * 4;
        const angle = Math.random() * Math.PI * 2;
        const r = 0.8 + Math.random() * 1.4;
        const candX = m.homeX + Math.cos(angle) * r;
        const candY = m.homeY + Math.sin(angle) * r;
        if (this.isMonsterWalkable(candX, candY) && !this.isInSafeZone(candX, candY)) {
          m.wanderTargetX = candX;
          m.wanderTargetY = candY;
        } else {
          m.wanderTargetX = m.homeX;
          m.wanderTargetY = m.homeY;
        }
      }

      const wdx = m.wanderTargetX - m.x;
      const wdy = m.wanderTargetY - m.y;
      const wd = Math.hypot(wdx, wdy);
      if (wd > 0.2) {
        const stepX = (wdx / wd) * (speed * 0.45) * dt;
        const stepY = (wdy / wd) * (speed * 0.45) * dt;
        if (this.tryMoveMonster(m, stepX, stepY, false)) {
          m.isMoving = true;
          m.facing = getFacing(wdx, wdy, m.facing);
        } else {
          m.wanderTargetX = m.x;
          m.wanderTargetY = m.y;
        }
      }
    }
  }

  private triggerBossSpecialAttack(boss: MonsterEntity): void {
    const def = MONSTERS[boss.defId];
    boss.attackAnimTimer = 0.55;
    const enrageMult = boss.bossEnraged ? 1.35 : 1.0;
    const baseAtk = def.atk * (boss.riftAtkScale ?? 1) * enrageMult;
    const specialDmg = Math.round(baseAtk * 2.15);

    const addZone = (
      x: number,
      y: number,
      radius: number,
      duration: number,
      color: string,
      secondaryColor: string,
      label: string,
      effectStatus?: 'slow' | 'stun'
    ): void => {
      const clampedX = Math.max(2.5, Math.min(this.map.width - 2.5, x));
      const clampedY = Math.max(2.5, Math.min(this.map.height - 2.5, y));
      this.bossTelegraphs.push({
        id: `tg_${this.uidCounter++}`,
        x: clampedX,
        y: clampedY,
        radius,
        age: 0,
        duration,
        damage: specialDmg,
        color,
        secondaryColor,
        label,
        effectStatus,
        sourceSpecies: boss.defId,
      });
    };

    if (boss.defId === 'boss_cervorion') {
      this.addFloatingText(boss.x, boss.y, '🌿 Explosão de Raízes!', '#86efac', 1.15);
      addZone(this.player.x, this.player.y, 2.2, 1.45, '#22c55e', '#fef08a', 'Raízes', 'slow');
      addZone(boss.x, boss.y, 2.7, 1.55, '#16a34a', '#86efac', 'Raízes', 'slow');
    } else if (boss.defId === 'boss_pirofenix') {
      this.addFloatingText(boss.x, boss.y, '☄️ Chuva de Meteoros!', '#fb923c', 1.15);
      addZone(this.player.x, this.player.y, 2.1, 1.35, '#f97316', '#fde047', 'Meteoro');
      addZone(this.player.x + 2.0, this.player.y - 1.4, 2.0, 1.55, '#ea580c', '#fde047', 'Meteoro');
      addZone(this.player.x - 1.8, this.player.y + 1.5, 2.0, 1.7, '#dc2626', '#fb923c', 'Meteoro');
    } else if (boss.defId === 'boss_leviacral') {
      this.addFloatingText(boss.x, boss.y, '🌊 Maremoto Abissal!', '#38bdf8', 1.15);
      addZone(boss.x, boss.y, 3.3, 1.5, '#06b6d4', '#a5f3fc', 'Maremoto', 'slow');
      addZone(this.player.x, this.player.y, 2.1, 1.35, '#0284c7', '#67e8f9', 'Gêiser', 'slow');
    } else if (boss.defId === 'boss_crioursa') {
      this.addFloatingText(boss.x, boss.y, '❄️ Avalanche Glacial!', '#bae6fd', 1.15);
      addZone(boss.x, boss.y, 3.4, 1.55, '#38bdf8', '#ffffff', 'Avalanche', 'stun');
      addZone(this.player.x, this.player.y, 2.2, 1.45, '#0ea5e9', '#e0f2fe', 'Estilhaço', 'stun');
    } else if (boss.defId === 'boss_zefirion') {
      this.addFloatingText(boss.x, boss.y, '⚡ Tempestade de Relâmpagos!', '#fde047', 1.15);
      for (let i = 0; i < (boss.bossEnraged ? 4 : 3); i++) {
        const ang = (i / 3) * Math.PI * 2 + Math.random() * 0.5;
        const r = i === 0 ? 0 : 2.1;
        addZone(
          this.player.x + Math.cos(ang) * r,
          this.player.y + Math.sin(ang) * r,
          2.0,
          1.25 + i * 0.18,
          '#eab308',
          '#e9d5ff',
          'Trovão'
        );
      }
    } else {
      // NULÍVORO (Final Boss): Prismatic Fracture Collapse (4 elemental AoE zones + 6-way orb burst!)
      this.addFloatingText(boss.x, boss.y, '🌀 Colapso da Fratura!', '#e9d5ff', 1.25);
      const colors = ['#4ade80', '#f97316', '#22d3ee', '#fde047'];
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + this.time;
        const tx = i === 0 ? this.player.x : this.player.x + Math.cos(ang) * 2.4;
        const ty = i === 0 ? this.player.y : this.player.y + Math.sin(ang) * 2.4;
        addZone(tx, ty, 2.2, 1.35 + i * 0.14, colors[i], '#c084fc', 'Fratura');
      }
      const orbCount = boss.bossEnraged ? 8 : 6;
      for (let i = 0; i < orbCount; i++) {
        const ang = (i / orbCount) * Math.PI * 2;
        this.projectiles.push({
          id: `bproj_${this.uidCounter++}`,
          fromPlayer: false,
          x: boss.x,
          y: boss.y,
          targetX: boss.x + Math.cos(ang) * 9,
          targetY: boss.y + Math.sin(ang) * 9,
          speed: 7.4,
          damage: Math.round(baseAtk * 1.1),
          isCrit: false,
          color: '#c084fc',
          secondaryColor: '#fef08a',
          sourceSpecies: boss.defId,
          style: 'bolt',
        });
      }
    }
  }

  private updateBossTelegraphs(dt: number): void {
    if (this.bossTelegraphs.length === 0) return;
    if (this.player.deadTimer > 0) {
      this.bossTelegraphs = [];
      return;
    }

    for (let i = this.bossTelegraphs.length - 1; i >= 0; i--) {
      if (this.player.deadTimer > 0) {
        this.bossTelegraphs = [];
        return;
      }
      const tg = this.bossTelegraphs[i];
      if (!tg) continue;
      tg.age += dt;
      if (tg.age < tg.duration) continue;

      // Detonate telegraphed AoE!
      this.bossTelegraphs.splice(i, 1);
      this.effects.push({
        x: tg.x,
        y: tg.y,
        radius: tg.radius,
        color: tg.color,
        secondaryColor: tg.secondaryColor,
        age: 0,
        duration: 0.45,
        kind: 'nova',
      });
      this.spawnBurst(tg.x, tg.y, tg.color, 20);
      sound.playHit(true);

      const d = distance(this.player.x, this.player.y, tg.x, tg.y);
      if (d <= tg.radius && !this.isInSafeZone(this.player.x, this.player.y)) {
        this.damagePlayer(tg.damage, tg.sourceSpecies);
        if (this.player.deadTimer > 0) {
          this.bossTelegraphs = [];
          return;
        }
        if (tg.effectStatus === 'stun') {
          this.player.moveTarget = null;
          this.addFloatingText(this.player.x, this.player.y, '❄️ CONGELADO!', '#bae6fd', 1.1);
        } else if (tg.effectStatus === 'slow') {
          this.addFloatingText(this.player.x, this.player.y, '⚠️ IMPACTO!', '#fb923c', 1.05);
        }
      } else if (d <= tg.radius + 2.2) {
        this.addFloatingText(this.player.x, this.player.y, 'ESQUIVOU!', '#4ade80', 0.95);
      }
    }
  }

  private monsterAttack(m: MonsterEntity): void {
    if (this.player.deadTimer > 0 || this.isInSafeZone(this.player.x, this.player.y)) return;
    const def = MONSTERS[m.defId];
    m.attackTimer = def.attackCooldown * (m.bossEnraged ? 0.82 : 1.0);
    m.attackAnimTimer = 0.42;
    const scaledAtk = def.atk * (m.riftAtkScale ?? 1) * (m.bossEnraged ? 1.35 : 1.0);
    const dmg = Math.round(scaledAtk * (0.9 + Math.random() * 0.22));

    if (def.attackStyle === 'ranged') {
      const isFire = def.biome === 'fire';
      this.projectiles.push({
        id: `mproj_${this.uidCounter++}`,
        fromPlayer: false,
        x: m.x,
        y: m.y,
        targetX: this.player.x,
        targetY: this.player.y,
        speed: isFire ? 9.5 : 8.5,
        damage: dmg,
        isCrit: false,
        color: isFire ? '#f97316' : '#a3e635',
        secondaryColor: isFire ? '#fde047' : '#d946ef',
        sourceSpecies: m.defId,
        style: isFire ? 'fireball' : 'spore',
      });
      return;
    }

    if (def.attackStyle === 'heavy_aoe') {
      const isFire = def.biome === 'fire';
      this.effects.push({
        x: m.x,
        y: m.y,
        radius: isFire ? 2.25 : 2.0,
        color: isFire ? '#ef4444' : '#f59e0b',
        secondaryColor: isFire ? '#fde047' : '#fde68a',
        age: 0,
        duration: 0.45,
        kind: 'ring',
      });
      if (distance(m.x, m.y, this.player.x, this.player.y) <= (isFire ? 2.35 : 2.15)) {
        const atkLvl = m.riftLevel ?? m.heroicLevel ?? def.level;
        this.damagePlayer(dmg, m.defId, atkLvl);
      }
      return;
    }

    const atkLvl = m.riftLevel ?? m.heroicLevel ?? def.level;
    this.damagePlayer(dmg, m.defId, atkLvl);
  }

  private updateProjectiles(dt: number): void {
    const next: Projectile[] = [];

    for (const p of this.projectiles) {
      if (p.fromPlayer && p.targetUid) {
        const target = this.monsters.find((m) => m.uid === p.targetUid && m.alive);
        if (target) {
          p.targetX = target.x;
          p.targetY = target.y;
        }
      } else if (!p.fromPlayer) {
        if (this.player.deadTimer > 0) continue;
        p.targetX = this.player.x;
        p.targetY = this.player.y;
      }

      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * dt;

      if (dist <= step + 0.2) {
        this.resolveProjectileImpact(p);
        if (this.player.deadTimer > 0) {
          this.projectiles = [];
          return;
        }
        continue;
      }

      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
      next.push(p);
    }

    this.projectiles = next;
  }

  private resolveProjectileImpact(p: Projectile): void {
    this.spawnBurst(p.targetX, p.targetY, p.color, p.aoeRadius ? 14 : 6);

    if (!p.fromPlayer) {
      if (this.isInSafeZone(this.player.x, this.player.y)) return;
      if (distance(p.targetX, p.targetY, this.player.x, this.player.y) <= 1.2) {
        this.damagePlayer(p.damage, p.sourceSpecies);
      }
      return;
    }

    if (p.aoeRadius) {
      this.effects.push({
        x: p.targetX,
        y: p.targetY,
        radius: p.aoeRadius,
        color: p.color,
        secondaryColor: p.secondaryColor,
        age: 0,
        duration: 0.45,
        kind: 'ring',
      });
      for (const m of this.monsters) {
        if (!m.alive) continue;
        if (distance(p.targetX, p.targetY, m.x, m.y) <= p.aoeRadius) {
          this.damageMonster(m, p.damage, p.isCrit);
        }
      }
      return;
    }

    const target = this.monsters.find((m) => m.uid === p.targetUid && m.alive);
    if (!target) return;
    this.damageMonster(target, p.damage, p.isCrit);
    if (p.applyPoison && target.alive) {
      target.poisonTimer = 6.0;
      target.poisonTickTimer = 0;
      target.poisonDamage = Math.max(4, Math.round(p.damage * 0.32));
      this.addFloatingText(target.x, target.y, 'Envenenado!', '#4ade80', 0.9);
    }
  }

  private spawnFloorDrop(
    drop: Omit<FloorDrop, 'uid' | 'bobOffset' | 'age' | 'maxAge'>,
    noDespawn = false
  ): void {
    const itemRarity = drop.itemId ? ITEMS[drop.itemId]?.rarity : undefined;
    const isRareOrHigher =
      itemRarity !== undefined && itemRarity !== 'common' && itemRarity !== 'uncommon';
    const maxAge =
      drop.isInitial || noDespawn
        ? undefined
        : isRareOrHigher
          ? RARE_DROP_DESPAWN_SECONDS
          : DROP_DESPAWN_SECONDS;

    this.drops.push({
      ...drop,
      uid: `drop_${this.uidCounter++}`,
      bobOffset: Math.random() * 5,
      age: 0,
      maxAge,
    });

    // Keep floor uncluttered: evict oldest expirable drop first (preferring non-rare drops)
    const expirableDrops = this.drops.filter((d) => d.maxAge !== undefined);
    if (expirableDrops.length <= MAX_DYNAMIC_FLOOR_DROPS) return;

    const standardDrops = expirableDrops.filter((d) => (d.maxAge ?? 0) <= DROP_DESPAWN_SECONDS);
    const pool = standardDrops.length > 0 ? standardDrops : expirableDrops;
    let oldest = pool[0];
    for (const d of pool) {
      if ((d.age ?? 0) > (oldest.age ?? 0)) oldest = d;
    }
    this.removeDropByUid(oldest.uid);
  }

  private removeDropByUid(uid: string): void {
    this.drops = this.drops.filter((d) => d.uid !== uid);
    if (this.selectedTarget?.kind === 'drop' && this.selectedTarget.id === uid) {
      this.selectedTarget = null;
      this.player.moveTarget = null;
    }
    if (this.hoveredTarget?.kind === 'drop' && this.hoveredTarget.id === uid) {
      this.hoveredTarget = null;
    }
  }

  private updateDrops(dt: number): void {
    const expiredUids: string[] = [];
    for (const drop of this.drops) {
      if (drop.isInitial || drop.maxAge === undefined) continue;
      drop.age = (drop.age ?? 0) + dt;
      if (drop.age >= drop.maxAge) {
        expiredUids.push(drop.uid);
      }
    }
    for (const uid of expiredUids) {
      this.removeDropByUid(uid);
    }
  }

  private updateVisuals(dt: number): void {
    this.effects = this.effects.filter((fx) => {
      fx.age += dt;
      return fx.age < fx.duration;
    });

    this.particles = this.particles.filter((p) => {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      p.vz -= 45 * dt;
      return p.age < p.maxAge;
    });

    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.age += dt;
      return ft.age < ft.maxAge;
    });
  }

  private interactChest(chest: ChestEntity): void {
    if (chest.opened) {
      this.showToast(`${chest.name} já foi saqueado.`);
      return;
    }

    chest.opened = true;
    this.openedChestIds.add(chest.id);
    sound.playChest();
    this.player.gold += chest.gold;
    this.spawnBurst(chest.x, chest.y, '#fbbf24', 18);
    this.addFloatingText(chest.x, chest.y, `+${chest.gold} Ouro!`, '#fbbf24', 1.15);

    const uncommonByClass: Record<ClassId, string> = {
      warrior: 'emerald_blade',
      mage: 'viridian_staff',
      archer: 'thorn_bow',
      assassin: 'venom_daggers',
      healer: 'bloom_scepter',
    };

    const names: string[] = [`${chest.gold} Ouro`];
    let droppedExcess = false;
    for (const rawItemId of chest.itemIds) {
      const itemId = rawItemId === 'emerald_blade' ? uncommonByClass[this.player.classId] : rawItemId;
      const item = ITEMS[itemId];
      if (!item) continue;
      if (this.addItemToInventory(itemId, 1)) {
        names.push(item.name);
        continue;
      }
      // Drop overflow reward on the ground (protected — never despawns)
      droppedExcess = true;
      this.spawnFloorDrop(
        {
          x: chest.x + (Math.random() - 0.5) * 0.8,
          y: chest.y + (Math.random() - 0.5) * 0.8,
          itemId: item.id,
          label: item.name,
          color: item.color,
          isInitial: false,
        },
        true
      );
    }

    const openedInCurrentBiome = this.chests.filter((c) => c.opened).length;
    for (const qp of this.quests) {
      const qDef = getQuestDef(qp.questId, this.awakenedMode);
      if (!qDef || qDef.biome !== this.map.biome || qDef.chestsRequired <= 0) continue;
      qp.chestsOpened = Math.min(qDef.chestsRequired, openedInCurrentBiome);
      if (isQuestReadyToTurnIn(qDef, qp)) {
        const giver = this.map.npcs.find((n) => n.id === qDef.giverNpcId);
        this.showToast(`Missão "${qDef.title}" pronta! Entregue para ${giver?.name ?? 'o NPC'}.`);
      }
    }

    this.showToast(
      droppedExcess
        ? `Baú aberto: ${names.join(', ')}! Itens excedentes ficaram no chão (mochila cheia).`
        : `Você abriu ${chest.name}: ${names.join(', ')}!`
    );
    this.saveGame(false);
    this.notifyUi();
  }

  public handleSpaceAction(): void {
    // Inside the Infinite Rift, Space vacuums ALL floor drops at once prioritized by highest rarity (Legendary > Epic > Rare > ...)
    if (this.map.biome === 'rift' && this.drops.length > 0) {
      this.vacuumRiftDropsByRarity();
      return;
    }

    type SpaceCandidate = {
      key: string;
      ref: TargetRef;
      dist: number;
      x: number;
      y: number;
    };

    const candidates: SpaceCandidate[] = [];

    for (const m of this.monsters) {
      if (!m.alive || m.isPacified) continue;
      const d = distance(this.player.x, this.player.y, m.x, m.y);
      if (d <= SPACE_INTERACT_RADIUS) {
        candidates.push({
          key: `monster:${m.uid}`,
          ref: { kind: 'monster', id: m.uid },
          dist: d,
          x: m.x,
          y: m.y,
        });
      }
    }

    for (const drop of this.drops) {
      const d = distance(this.player.x, this.player.y, drop.x, drop.y);
      if (d <= SPACE_INTERACT_RADIUS) {
        candidates.push({
          key: `drop:${drop.uid}`,
          ref: { kind: 'drop', id: drop.uid },
          dist: d,
          x: drop.x,
          y: drop.y,
        });
      }
    }

    if (candidates.length === 0) {
      this.addFloatingText(this.player.x, this.player.y, 'Nenhum alvo ou item por perto', '#94a3b8', 0.85);
      return;
    }

    candidates.sort((a, b) => a.dist - b.dist);

    if (this.time - this.lastSpaceCycleTime > SPACE_CYCLE_RESET_SEC) {
      this.spaceCycleVisited.clear();
    }

    const currentKey =
      this.selectedTarget && (this.selectedTarget.kind === 'monster' || this.selectedTarget.kind === 'drop')
        ? `${this.selectedTarget.kind}:${this.selectedTarget.id}`
        : null;

    if (currentKey && candidates.length > 1) {
      this.spaceCycleVisited.add(currentKey);
    }

    let chosen = candidates.find((c) => !this.spaceCycleVisited.has(c.key));
    if (!chosen) {
      this.spaceCycleVisited.clear();
      if (currentKey && candidates.length > 1) {
        this.spaceCycleVisited.add(currentKey);
      }
      chosen = candidates.find((c) => !this.spaceCycleVisited.has(c.key)) ?? candidates[0];
    }

    this.lastSpaceCycleTime = this.time;
    this.spaceCycleVisited.add(chosen.key);

    if (chosen.ref.kind === 'drop') {
      const drop = this.drops.find((d) => d.uid === chosen.ref.id);
      if (!drop) return;

      if (chosen.dist <= 2.6) {
        this.collectDrop(drop);
        if (this.selectedTarget?.kind === 'drop' && this.selectedTarget.id === drop.uid) {
          this.selectedTarget = null;
        }
        this.notifyUi();
        return;
      }

      this.selectedTarget = chosen.ref;
      this.autoChaseMonster = false;
      this.pendingSkill = null;
      this.player.moveTarget = { x: drop.x, y: drop.y };
      sound.playClick();
      this.notifyUi();
      return;
    }

    const monster = this.monsters.find((m) => m.uid === chosen.ref.id && m.alive);
    if (!monster) return;

    this.selectedTarget = chosen.ref;
    this.autoChaseMonster = true;
    this.pendingSkill = null;
    this.markSpeciesSeen(monster.defId);
    sound.playClick();

    const stats = computePlayerStats(this.player);
    if (chosen.dist > stats.attackRange) {
      this.player.moveTarget = { x: monster.x, y: monster.y };
    }

    this.effects.push({
      x: monster.x,
      y: monster.y,
      radius: 0.72,
      color: '#fde047',
      secondaryColor: '#f87171',
      age: 0,
      duration: 0.28,
      kind: 'ring',
    });
    this.notifyUi();
  }

  private vacuumRiftDropsByRarity(): void {
    const rarityPriority: Record<ItemRarity, number> = {
      legendary: 6,
      epic: 5,
      rare: 4,
      uncommon: 3,
      common: 2,
    };
    const dropPriority = (d: FloorDrop): number => {
      if (d.itemId && ITEMS[d.itemId]) {
        return rarityPriority[ITEMS[d.itemId].rarity] ?? 1;
      }
      return 1; // Gold
    };

    const sorted = [...this.drops].sort((a, b) => {
      const diff = dropPriority(b) - dropPriority(a);
      if (diff !== 0) return diff;
      return (
        distance(this.player.x, this.player.y, a.x, a.y) -
        distance(this.player.x, this.player.y, b.x, b.y)
      );
    });

    const collectedUids = new Set<string>();
    let totalGold = 0;
    let itemsCollected = 0;
    let skippedByFullBag = 0;

    for (const drop of sorted) {
      if (drop.gold) {
        this.player.gold += drop.gold;
        totalGold += drop.gold;
        collectedUids.add(drop.uid);
        this.spawnBurst(drop.x, drop.y, drop.color, 6);
        continue;
      }
      if (!drop.itemId) continue;
      if (!this.canAddItemToInventory(drop.itemId, 1)) {
        skippedByFullBag += 1;
        continue;
      }
      const item = ITEMS[drop.itemId];
      if (!item) continue;
      this.addItemToInventory(item.id, 1);
      itemsCollected += 1;
      collectedUids.add(drop.uid);
      this.spawnBurst(drop.x, drop.y, drop.color, 8);
      if (item.rarity === 'legendary' || item.rarity === 'epic') {
        this.addFloatingText(this.player.x, this.player.y, `+ ${item.name}`, item.color, 1.15);
      }
    }

    if (collectedUids.size === 0) {
      sound.playError();
      this.addFloatingText(this.player.x, this.player.y, 'Mochila cheia!', '#f87171', 1.05);
      this.showToast(
        `Mochila cheia (${this.player.inventory.length}/${this.player.bagCapacity})! Venda itens para liberar espaço.`
      );
      return;
    }

    this.drops = this.drops.filter((d) => !collectedUids.has(d.uid));
    if (this.selectedTarget?.kind === 'drop' && collectedUids.has(this.selectedTarget.id)) {
      this.selectedTarget = null;
    }

    sound.playLoot();
    const parts: string[] = [];
    if (itemsCollected > 0) parts.push(`${itemsCollected} ite${itemsCollected === 1 ? 'm' : 'ns'}`);
    if (totalGold > 0) parts.push(`${totalGold} Ouro`);
    this.addFloatingText(this.player.x, this.player.y, `🎒 +${parts.join(' · ')}`, '#fde047', 1.1);
    if (skippedByFullBag > 0) {
      this.showToast(
        `🎒 Coletados ${parts.join(' e ')} (maiores raridades priorizadas — ${skippedByFullBag} ficou no chão por mochila cheia).`
      );
    }
    this.saveGame(false);
    this.notifyUi();
  }

  private collectDrop(drop: FloorDrop): void {
    if (drop.itemId && !this.canAddItemToInventory(drop.itemId)) {
      sound.playError();
      this.addFloatingText(this.player.x, this.player.y, 'Mochila cheia!', '#f87171', 1.0);
      this.showToast(
        `Mochila cheia (${this.player.inventory.length}/${this.player.bagCapacity})! Venda itens ou expanda sua mochila.`
      );
      return;
    }

    this.drops = this.drops.filter((d) => d.uid !== drop.uid);
    if (drop.isInitial) {
      this.collectedInitialDropIds.add(drop.uid);
    }

    sound.playLoot();
    this.spawnBurst(drop.x, drop.y, drop.color, 8);

    if (drop.gold) {
      this.player.gold += drop.gold;
      this.addFloatingText(this.player.x, this.player.y, `+${drop.gold} Ouro`, '#fbbf24', 1.05);
    }
    if (drop.itemId) {
      const item = ITEMS[drop.itemId];
      if (item) {
        this.addItemToInventory(item.id, 1);
        this.addFloatingText(this.player.x, this.player.y, `+ ${item.name}`, item.color, 1.05);
      }
    }

    this.saveGame(false);
    this.notifyUi();
  }

  public canAddItemToInventory(itemId: string, quantity = 1): boolean {
    const item = ITEMS[itemId];
    if (!item || quantity <= 0) return false;

    const freeSlots = Math.max(0, this.player.bagCapacity - this.player.inventory.length);
    if (!item.stackable) {
      return freeSlots >= quantity;
    }

    const existingSpace = this.player.inventory
      .filter((s) => s.itemId === itemId)
      .reduce((acc, s) => acc + Math.max(0, MAX_ITEM_STACK - s.quantity), 0);

    return existingSpace + freeSlots * MAX_ITEM_STACK >= quantity;
  }

  public addItemToInventory(itemId: string, quantity: number): boolean {
    const item = ITEMS[itemId];
    if (!item || quantity <= 0) return false;
    if (!this.canAddItemToInventory(itemId, quantity)) return false;

    if (!item.stackable) {
      for (let i = 0; i < quantity; i++) {
        this.player.inventory.push({ itemId, quantity: 1 });
      }
      return true;
    }

    let remaining = quantity;
    for (const slot of this.player.inventory) {
      if (slot.itemId !== itemId || slot.quantity >= MAX_ITEM_STACK) continue;
      const space = MAX_ITEM_STACK - slot.quantity;
      const toAdd = Math.min(space, remaining);
      slot.quantity += toAdd;
      remaining -= toAdd;
      if (remaining <= 0) return true;
    }

    while (remaining > 0) {
      const chunk = Math.min(MAX_ITEM_STACK, remaining);
      this.player.inventory.push({ itemId, quantity: chunk });
      remaining -= chunk;
    }
    return true;
  }

  public expandBag(): void {
    const cost = getNextBagExpansionCost(this.player.bagCapacity);
    if (cost === null) {
      sound.playError();
      this.showToast('Sua mochila já está na capacidade máxima!');
      return;
    }
    if (this.player.gold < cost) {
      sound.playError();
      this.showToast(`Ouro insuficiente! Expandir +${BAG_EXPANSION_STEP} slots custa ${cost} Ouro.`);
      return;
    }

    this.player.gold -= cost;
    this.player.bagCapacity += BAG_EXPANSION_STEP;
    sound.playChest();
    this.showToast(`Mochila expandida para ${this.player.bagCapacity} slots (-${cost} Ouro)!`);
    this.saveGame(false);
    this.notifyUi();
  }

  public getAvailableQuickPotionIds(kind: 'hp' | 'mp'): string[] {
    // Ordered strongest -> weakest so default selection always prefers the best usable potion
    const ordered =
      kind === 'hp'
        ? ['potion_hp_supreme', 'potion_hp_large', 'potion_hp_small']
        : ['potion_mp_large', 'potion_mp_small'];
    return ordered.filter((id) => {
      const req = ITEMS[id]?.requiredLevel ?? 1;
      if (this.player.level < req) return false;
      return this.player.inventory.some((s) => s.itemId === id && s.quantity > 0);
    });
  }

  public getResolvedQuickPotionId(kind: 'hp' | 'mp'): string | null {
    const available = this.getAvailableQuickPotionIds(kind);
    if (available.length === 0) return null;
    const preferred = kind === 'hp' ? this.player.quickHpPotionId : this.player.quickMpPotionId;
    if (preferred && available.includes(preferred)) return preferred;
    return available[0];
  }

  public setQuickPotion(kind: 'hp' | 'mp', itemId: string): void {
    const item = ITEMS[itemId];
    if (!item || item.category !== 'consumable') return;
    if (kind === 'hp' && !item.stats.healHp) return;
    if (kind === 'mp' && !item.stats.restoreMp) return;
    if (item.requiredLevel && this.player.level < item.requiredLevel) {
      sound.playError();
      this.showToast(`Requer Nível ${item.requiredLevel} para equipar ${item.name} no atalho.`);
      return;
    }

    if (kind === 'hp') {
      this.player.quickHpPotionId = itemId;
    } else {
      this.player.quickMpPotionId = itemId;
    }
    sound.playClick();
    this.showToast(`⚡ Atalho [${kind === 'hp' ? 'Q' : 'E'}] alterado para ${item.name}!`);
    this.saveGame(false);
    this.notifyUi();
  }

  public cycleQuickPotion(kind: 'hp' | 'mp'): void {
    const available = this.getAvailableQuickPotionIds(kind);
    if (available.length === 0) {
      sound.playError();
      this.showToast(kind === 'hp' ? 'Nenhuma poção de Vida usável na mochila.' : 'Nenhuma poção de Mana usável na mochila.');
      return;
    }
    if (available.length === 1) {
      const only = ITEMS[available[0]];
      if (kind === 'hp') {
        this.player.quickHpPotionId = available[0];
      } else {
        this.player.quickMpPotionId = available[0];
      }
      sound.playClick();
      this.showToast(`Você só possui ${only?.name ?? 'essa poção'} usável na mochila.`);
      this.notifyUi();
      return;
    }
    const current = this.getResolvedQuickPotionId(kind);
    const idx = current ? available.indexOf(current) : -1;
    const nextId = available[(idx + 1) % available.length];
    this.setQuickPotion(kind, nextId);
  }

  public useQuickPotion(kind: 'hp' | 'mp'): void {
    if (this.player.deadTimer > 0) return;
    const chosenId = this.getResolvedQuickPotionId(kind);
    if (!chosenId) {
      sound.playError();
      this.addFloatingText(
        this.player.x,
        this.player.y,
        kind === 'hp' ? 'Sem poção de HP!' : 'Sem poção de MP!',
        '#f87171',
        0.95
      );
      return;
    }
    this.useInventoryItem(chosenId);
  }

  public useInventoryItem(itemId: string): void {
    const item = ITEMS[itemId];
    if (!item) return;

    if (item.allowedClasses && !item.allowedClasses.includes(this.player.classId)) {
      sound.playError();
      const allowedNames = item.allowedClasses.map((id) => CLASSES[id].name).join(' / ');
      this.showToast(`Apenas ${allowedNames} pode equipar ${item.name}!`);
      return;
    }

    if (item.requiredLevel && this.player.level < item.requiredLevel) {
      sound.playError();
      this.showToast(`Requer Nível ${item.requiredLevel} para usar ${item.name}.`);
      return;
    }

    if (item.category === 'consumable') {
      // Consume from the last stack first so partial stacks drain and free bag slots cleanly
      let idx = -1;
      for (let i = this.player.inventory.length - 1; i >= 0; i--) {
        if (this.player.inventory[i].itemId === itemId && this.player.inventory[i].quantity > 0) {
          idx = i;
          break;
        }
      }
      if (idx === -1) return;

      const stats = computePlayerStats(this.player);
      if (item.stats.healHp) {
        sound.playHeal();
        this.healPlayer(item.stats.healHp);
      }
      if (item.stats.restoreMp) {
        sound.playHeal();
        this.player.mp = Math.min(stats.maxMp, this.player.mp + item.stats.restoreMp);
        this.addFloatingText(this.player.x, this.player.y, `+${item.stats.restoreMp} MP`, '#60a5fa', 1.05);
      }

      this.player.inventory[idx].quantity -= 1;
      if (this.player.inventory[idx].quantity <= 0) {
        this.player.inventory.splice(idx, 1);
      }
      this.player.inventory = normalizeInventoryStacks(this.player.inventory);
      this.notifyUi();
      return;
    }

    // Equip weapon / armor / accessory
    const slotKey = item.category as keyof EquipmentState;
    const invIdx = this.player.inventory.findIndex((s) => s.itemId === itemId);
    if (invIdx === -1) return;

    const previousId = this.player.equipment[slotKey];
    this.player.equipment[slotKey] = itemId;
    this.player.inventory.splice(invIdx, 1);
    if (previousId) {
      this.player.inventory.push({ itemId: previousId, quantity: 1 });
    }

    this.syncCurrentVitalsToMax();
    sound.playClick();
    this.showToast(`Equipado: ${item.name}`);
    this.saveGame(false);
    this.notifyUi();
  }

  public unequipSlot(slot: keyof EquipmentState): void {
    const itemId = this.player.equipment[slot];
    if (!itemId) return;
    if (this.player.inventory.length >= this.player.bagCapacity) {
      sound.playError();
      this.showToast('Mochila cheia! Libere 1 espaço ou expanda a mochila para desequipar.');
      return;
    }
    this.player.equipment[slot] = null;
    this.player.inventory.push({ itemId, quantity: 1 });
    this.syncCurrentVitalsToMax();
    sound.playClick();
    this.saveGame(false);
    this.notifyUi();
  }

  private scoreEquipmentForClass(item: ItemDef): number {
    const classWeights: Record<
      ClassId,
      { atk: number; matk: number; def: number; maxHp: number; maxMp: number; crit: number; speed: number }
    > = {
      warrior: { atk: 4.2, matk: 0.4, def: 4.4, maxHp: 0.72, maxMp: 0.08, crit: 200, speed: 22 },
      mage: { atk: 0.4, matk: 6.2, def: 1.1, maxHp: 0.24, maxMp: 0.48, crit: 340, speed: 24 },
      archer: { atk: 6.0, matk: 0.4, def: 1.1, maxHp: 0.24, maxMp: 0.1, crit: 360, speed: 52 },
      assassin: { atk: 6.2, matk: 0.4, def: 1.0, maxHp: 0.22, maxMp: 0.08, crit: 400, speed: 56 },
      healer: { atk: 0.4, matk: 5.8, def: 2.6, maxHp: 0.45, maxMp: 0.55, crit: 220, speed: 18 },
    };
    const w = classWeights[this.player.classId];
    const st = item.stats;
    const rarityRank: Record<ItemDef['rarity'], number> = {
      common: 1,
      uncommon: 2,
      rare: 3,
      epic: 4,
      legendary: 5,
    };

    const statScore =
      (st.atk ?? 0) * w.atk +
      (st.matk ?? 0) * w.matk +
      (st.def ?? 0) * w.def +
      (st.maxHp ?? 0) * w.maxHp +
      (st.maxMp ?? 0) * w.maxMp +
      (st.critChance ?? 0) * w.crit +
      (st.speed ?? 0) * w.speed;

    const tieBreaker =
      (item.itemLevel ?? item.requiredLevel ?? 1) * 0.01 +
      (rarityRank[item.rarity] ?? 1) * 0.001 +
      item.value * 0.000001;

    return statScore + tieBreaker;
  }

  public getBestEquipmentUpgrades(): Array<{
    slot: keyof EquipmentState;
    invIdx: number;
    item: ItemDef;
  }> {
    const slots: Array<keyof EquipmentState> = [
      'weapon',
      'helm',
      'armor',
      'boots',
      'cloak',
      'accessory',
    ];
    const upgrades: Array<{ slot: keyof EquipmentState; invIdx: number; item: ItemDef }> = [];

    for (const slot of slots) {
      const currentId = this.player.equipment[slot];
      const currentItem = currentId ? ITEMS[currentId] : undefined;
      let bestScore = currentItem ? this.scoreEquipmentForClass(currentItem) : -1;
      let bestIdx = -1;
      let bestItem: ItemDef | null = null;

      for (let i = 0; i < this.player.inventory.length; i++) {
        const entry = this.player.inventory[i];
        const candidate = ITEMS[entry.itemId];
        if (!candidate || candidate.category !== slot) continue;
        if (candidate.requiredLevel && this.player.level < candidate.requiredLevel) continue;
        if (candidate.allowedClasses && !candidate.allowedClasses.includes(this.player.classId)) continue;

        const score = this.scoreEquipmentForClass(candidate);
        if (score > bestScore + 0.0000001) {
          bestScore = score;
          bestIdx = i;
          bestItem = candidate;
        }
      }

      if (bestIdx !== -1 && bestItem) {
        upgrades.push({ slot, invIdx: bestIdx, item: bestItem });
      }
    }

    return upgrades;
  }

  public equipBestItems(): number {
    const upgrades = this.getBestEquipmentUpgrades();
    if (upgrades.length === 0) {
      sound.playClick();
      this.showToast('Você já está com os melhores equipamentos disponíveis para o seu nível.');
      return 0;
    }

    // Equip each slot upgrade cleanly (1-for-1 swap works even with a full bag)
    let equippedCount = 0;
    for (const up of upgrades) {
      const idx = this.player.inventory.findIndex((s) => s.itemId === up.item.id);
      if (idx === -1) continue;

      const previousId = this.player.equipment[up.slot];
      this.player.equipment[up.slot] = up.item.id;
      this.player.inventory.splice(idx, 1);
      if (previousId) {
        this.player.inventory.push({ itemId: previousId, quantity: 1 });
      }
      equippedCount++;
    }

    if (equippedCount === 0) return 0;

    this.syncCurrentVitalsToMax();
    sound.playLoot();
    const label =
      equippedCount === 1
        ? `⚡ Equipado melhor item: ${upgrades[0].item.name}!`
        : `⚡ ${equippedCount} melhores equipamentos equipados!`;
    this.showToast(label);
    this.saveGame(false);
    this.notifyUi();
    return equippedCount;
  }

  private syncCurrentVitalsToMax(): void {
    const stats = computePlayerStats(this.player);
    if (this.player.hp > stats.maxHp) this.player.hp = stats.maxHp;
    if (this.player.mp > stats.maxMp) this.player.mp = stats.maxMp;
  }

  public getEffectiveBuyPrice(item: ItemDef): number {
    return this.awakenedMode ? Math.round(item.value * 1.6) : item.value;
  }

  public getEffectiveSellUnitPrice(item: ItemDef): number {
    const mult = this.awakenedMode ? 0.35 : 0.5;
    return Math.max(5, Math.floor(item.value * mult));
  }

  public getEffectivePortalUnlockGold(portal: PortalDef): number {
    if (portal.unlockGold <= 0) return 0;
    return this.awakenedMode ? Math.round(portal.unlockGold * 1.5) : portal.unlockGold;
  }

  public buyShopItem(itemId: string, quantity = 1): void {
    const item = ITEMS[itemId];
    if (!item) return;
    const qty = item.stackable ? Math.max(1, Math.floor(quantity)) : 1;
    const totalCost = this.getEffectiveBuyPrice(item) * qty;

    if (!this.canAddItemToInventory(item.id, qty)) {
      sound.playError();
      this.showToast('Mochila cheia! Venda itens ou expanda sua mochila antes de comprar.');
      return;
    }
    if (this.player.gold < totalCost) {
      sound.playError();
      this.showToast(`Ouro insuficiente! ${qty > 1 ? `${qty}× ${item.name}` : item.name} custa ${totalCost} ouro.`);
      return;
    }
    this.player.gold -= totalCost;
    this.addItemToInventory(item.id, qty);
    sound.playLoot();
    this.showToast(`Comprou ${qty > 1 ? `${qty}× ` : ''}${item.name} por ${totalCost} ouro.`);
    this.saveGame(false);
    this.notifyUi();
  }

  public sellInventoryItem(itemId: string): void {
    const idx = this.player.inventory.findIndex((s) => s.itemId === itemId);
    if (idx === -1) return;
    this.sellInventorySlot(idx, false);
  }

  public sellInventorySlot(slotIndex: number, sellAll = false): void {
    const entry = this.player.inventory[slotIndex];
    if (!entry) return;
    const item = ITEMS[entry.itemId];
    if (!item) return;

    const qtyToSell = sellAll ? entry.quantity : 1;
    const unitPrice = this.getEffectiveSellUnitPrice(item);
    const totalGold = unitPrice * qtyToSell;

    this.player.gold += totalGold;
    entry.quantity -= qtyToSell;
    if (entry.quantity <= 0) {
      this.player.inventory.splice(slotIndex, 1);
    }
    sound.playLoot();
    this.showToast(
      `Vendeu ${item.name}${qtyToSell > 1 ? ` ×${qtyToSell}` : ''} por +${totalGold} ouro.`
    );
    this.saveGame(false);
    this.notifyUi();
  }

  public getBulkSellPreview(rarity: ItemRarity): { count: number; totalGold: number } {
    let count = 0;
    let totalGold = 0;

    for (const entry of this.player.inventory) {
      const item = ITEMS[entry.itemId];
      if (!item || item.category === 'consumable' || item.rarity !== rarity) continue;
      const unitPrice = this.getEffectiveSellUnitPrice(item);
      count += entry.quantity;
      totalGold += unitPrice * entry.quantity;
    }

    return { count, totalGold };
  }

  public sellAllByRarity(rarity: ItemRarity): void {
    const preview = this.getBulkSellPreview(rarity);
    if (preview.count <= 0) {
      sound.playError();
      return;
    }

    this.player.inventory = this.player.inventory.filter((entry) => {
      const item = ITEMS[entry.itemId];
      if (!item) return false;
      if (item.category === 'consumable') return true;
      return item.rarity !== rarity;
    });

    this.player.gold += preview.totalGold;
    sound.playLoot();

    const rarityPlural: Record<ItemRarity, string> = {
      common: 'Comuns',
      uncommon: 'Incomuns',
      rare: 'Raros',
      epic: 'Épicos',
      legendary: 'Lendários',
    };
    this.showToast(
      `Vendeu ${preview.count} equipamento${preview.count > 1 ? 's' : ''} (${rarityPlural[rarity]}) por +${preview.totalGold} Ouro!`
    );
    this.saveGame(false);
    this.notifyUi();
  }

  public acceptQuest(questId: string): void {
    const qp = this.quests.find((q) => q.questId === questId);
    const def = getQuestDef(questId, this.awakenedMode);
    if (!qp || !def || qp.status !== 'available') return;

    qp.status = 'active';
    const openedByBiome = countOpenedChestsByBiome(this.openedChestIds);
    qp.chestsOpened = Math.min(def.chestsRequired, openedByBiome[def.biome] ?? 0);
    sound.playClick();
    this.showToast(`Missão aceita: ${def.title}!`);
    this.saveGame(false);
    this.notifyUi();
  }

  public abandonQuest(questId: string): void {
    const qp = this.quests.find((q) => q.questId === questId);
    const def = getQuestDef(questId, this.awakenedMode);
    if (!qp || !def || qp.status !== 'active') return;

    const openedByBiome = countOpenedChestsByBiome(this.openedChestIds);
    qp.status = 'available';
    qp.monstersDefeated = 0;
    qp.chestsOpened = Math.min(def.chestsRequired, openedByBiome[def.biome] ?? 0);
    sound.playClick();
    this.showToast(`🗑️ Missão abandonada: ${def.title} (disponível novamente no NPC).`);
    this.saveGame(false);
    this.notifyUi();
  }

  public completeQuest(questId: string): void {
    const qp = this.quests.find((q) => q.questId === questId);
    const def = getQuestDef(questId, this.awakenedMode);
    if (!qp || !def || !isQuestReadyToTurnIn(def, qp)) return;

    qp.status = 'completed';
    if (this.questSplits[questId] === undefined) {
      this.questSplits[questId] = Math.max(1, Math.round(this.playTimeSeconds));
    }
    this.player.gold += def.rewardGold;

    let rewardText = `${def.rewardXp} XP e ${def.rewardGold} Ouro`;
    let droppedOverflow = false;
    if (def.rewardItemId) {
      const rewardItem = ITEMS[def.rewardItemId];
      const qty = def.rewardItemQty ?? 1;
      if (rewardItem) {
        const added = this.addItemToInventory(rewardItem.id, qty);
        if (added) {
          rewardText += ` + ${rewardItem.name}${qty > 1 ? ` ×${qty}` : ''}`;
        } else {
          droppedOverflow = true;
          for (let i = 0; i < qty; i++) {
            this.spawnFloorDrop(
              {
                x: this.player.x + (Math.random() - 0.5) * 0.7,
                y: this.player.y + (Math.random() - 0.5) * 0.7,
                itemId: rewardItem.id,
                label: rewardItem.name,
                color: rewardItem.color,
                isInitial: false,
              },
              true
            );
          }
        }
      }
    }

    this.gainXp(def.rewardXp);
    sound.playLevelUp();
    this.showToast(
      droppedOverflow
        ? `Missão "${def.title}" concluída! Mochila cheia — item de recompensa caiu no chão!`
        : `Missão "${def.title}" concluída! Recompensa: ${rewardText}!`
    );
    if (questId === 'quest_air_boss') {
      this.spawnFinalBossIfUnlocked();
    }
    this.saveGame(false);
    this.notifyUi();
  }

  public spendAttributePoint(key: AttributeKey, amount = 1): void {
    const delta = { ...EMPTY_ATTRIBUTES, [key]: amount };
    this.commitAttributePoints(delta);
  }

  public commitAttributePoints(delta: Record<AttributeKey, number>): void {
    const totalRequested =
      Math.max(0, delta.strength) +
      Math.max(0, delta.agility) +
      Math.max(0, delta.intellect) +
      Math.max(0, delta.stamina) +
      Math.max(0, delta.spirit);

    if (totalRequested <= 0 || totalRequested > this.player.unspentAttributePoints) {
      sound.playError();
      return;
    }

    const beforeStats = computePlayerStats(this.player);
    this.player.attributes.strength += Math.max(0, delta.strength);
    this.player.attributes.agility += Math.max(0, delta.agility);
    this.player.attributes.intellect += Math.max(0, delta.intellect);
    this.player.attributes.stamina += Math.max(0, delta.stamina);
    this.player.attributes.spirit += Math.max(0, delta.spirit);
    this.player.unspentAttributePoints -= totalRequested;
    const afterStats = computePlayerStats(this.player);

    // Grant newly gained Max HP/MP delta immediately
    if (afterStats.maxHp > beforeStats.maxHp) {
      this.player.hp = Math.min(afterStats.maxHp, this.player.hp + (afterStats.maxHp - beforeStats.maxHp));
    }
    if (afterStats.maxMp > beforeStats.maxMp) {
      this.player.mp = Math.min(afterStats.maxMp, this.player.mp + (afterStats.maxMp - beforeStats.maxMp));
    }

    sound.playLevelUp();
    this.showToast(`${totalRequested} ponto${totalRequested > 1 ? 's' : ''} de atributo confirmado${totalRequested > 1 ? 's' : ''}!`);
    this.saveGame(false);
    this.notifyUi();
  }

  public respecAttributes(): void {
    const spent = totalSpentAttributePoints(this.player.attributes);
    if (spent <= 0) {
      sound.playError();
      this.showToast('Você ainda não distribuiu nenhum ponto de atributo.');
      return;
    }

    const cost = computeRespecCost(this.player.level, this.player.respecCount);
    if (this.player.gold < cost) {
      sound.playError();
      this.showToast(`Ouro insuficiente! O reset custa ${cost} Ouro.`);
      return;
    }

    this.player.gold -= cost;
    this.player.attributes = { ...EMPTY_ATTRIBUTES };
    this.player.unspentAttributePoints += spent;
    this.player.respecCount += 1;

    const newStats = computePlayerStats(this.player);
    this.player.hp = Math.min(this.player.hp, newStats.maxHp);
    this.player.mp = Math.min(this.player.mp, newStats.maxMp);

    sound.playMagic();
    this.showToast(`Atributos resetados! ${spent} pontos devolvidos por ${cost} Ouro.`);
    this.saveGame(false);
    this.notifyUi();
  }

  public openNpcDialog(npcId: string): void {
    this.activeNpcId = npcId;
    this.activePortalId = null;
    this.openModal = 'npc';
    sound.playClick();
    this.notifyUi();
  }

  public openPortalDialog(portalId: string): void {
    const portal = this.map.portals.find((p) => p.id === portalId);
    if (!portal) return;

    // Instant travel on already-unlocked portals (except Rift entry which picks Timed vs Highlander mode)
    const canInstantTravel =
      portal.targetMapId !== 'rift_fenda' &&
      !portal.lockedByRoadmap &&
      this.isPortalUnlocked(portal) &&
      this.player.level >= portal.minLevel &&
      (!portal.requireDefeatedFinalBoss || this.defeatedFinalBoss);
    if (canInstantTravel) {
      this.travelThroughPortal(portal.id);
      return;
    }

    this.activePortalId = portalId;
    this.activeNpcId = null;
    this.openModal = 'portal';
    sound.playMagic();
    this.notifyUi();
  }

  private findNearestPortalTo(x: number, y: number): PortalDef | null {
    let best: PortalDef | null = null;
    let bestDist = Infinity;
    for (const p of this.map.portals) {
      const d = distance(x, y, p.x, p.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  public isPortalUnlocked(portal: PortalDef): boolean {
    if (portal.lockedByRoadmap) return false;
    if (portal.unlockGold <= 0 && !portal.requireMainQuestsBiome) return true;
    return this.unlockedPortalIds.has(portal.id);
  }

  public getPortalMainQuestStatus(portal: PortalDef): {
    required: number;
    completed: number;
    missingTitles: string[];
    met: boolean;
  } {
    if (!portal.requireMainQuestsBiome) {
      return { required: 0, completed: 0, missingTitles: [], met: true };
    }
    const mainDefs = getMainQuestsForBiome(portal.requireMainQuestsBiome, this.awakenedMode);
    const missingTitles: string[] = [];
    let completed = 0;

    for (const def of mainDefs) {
      const progress = this.quests.find((q) => q.questId === def.id);
      if (progress?.status === 'completed') {
        completed += 1;
      } else {
        missingTitles.push(def.title);
      }
    }

    return {
      required: mainDefs.length,
      completed,
      missingTitles,
      met: missingTitles.length === 0,
    };
  }

  public travelThroughPortal(portalId: string, riftMode?: RiftMode): boolean {
    const portal = this.map.portals.find((p) => p.id === portalId);
    if (!portal) return false;

    if (portal.lockedByRoadmap) {
      sound.playError();
      this.showToast(`${portal.name} ainda está selado — próximo bioma em breve!`);
      return false;
    }

    if (portal.requireDefeatedFinalBoss && !this.defeatedFinalBoss) {
      sound.playError();
      this.showToast('Derrote Nulívoro no Altar da Fratura para abrir a Fenda Infinita!');
      return false;
    }

    if (this.player.level < portal.minLevel) {
      sound.playError();
      this.showToast(`Você precisa ser Nível ${portal.minLevel} para atravessar este portal!`);
      return false;
    }

    const alreadyUnlocked = this.isPortalUnlocked(portal);
    if (!alreadyUnlocked) {
      if (portal.requireCore && !this.collectedCores.has(portal.requireCore)) {
        sound.playError();
        this.showToast('Derrote o Chefe Guardião deste bioma para purificar o Núcleo Elemental antes de avançar!');
        return false;
      }
      const questStatus = this.getPortalMainQuestStatus(portal);
      if (!questStatus.met) {
        sound.playError();
        this.showToast(`Conclua as missões principais antes de atravessar: ${questStatus.missingTitles.join(', ')}.`);
        return false;
      }
      const unlockCost = this.getEffectivePortalUnlockGold(portal);
      if (this.player.gold < unlockCost) {
        sound.playError();
        this.showToast(`Ouro insuficiente! Necessário 🪙 ${unlockCost} Ouro para liberar esta área.`);
        return false;
      }
      this.player.gold -= unlockCost;
      this.unlockedPortalIds.add(portal.id);
    }

    const destMap = getMapById(portal.targetMapId);
    if (destMap.biome === 'rift') {
      this.riftMode = riftMode ?? 'timed';
      this.riftFloor = 1;
    }
    this.map = destMap;
    this.player.x = portal.targetX;
    this.player.y = portal.targetY;
    this.player.moveTarget = null;
    this.selectedTarget = null;
    this.hoveredTarget = null;
    this.openModal = 'none';
    this.activeNpcId = null;
    this.activePortalId = null;

    this.syncCurrentVitalsToMax();
    this.resetWorldEntities();
    this.camX = this.player.x;
    this.camY = this.player.y;

    sound.playLevelUp();
    this.spawnBurst(this.player.x, this.player.y, portal.accentColor, 26);
    this.effects.push({
      x: this.player.x,
      y: this.player.y,
      radius: 2.0,
      color: portal.accentColor,
      secondaryColor: '#fef08a',
      age: 0,
      duration: 0.65,
      kind: 'nova',
    });

    this.saveGame(false);
    const unlockNote = !alreadyUnlocked && portal.unlockGold > 0 ? ' (Área liberada permanentemente!)' : '';
    this.showToast(`🌀 Bem-vindo à ${destMap.name}!${unlockNote}`);
    this.notifyUi();
    return true;
  }

  public toggleModal(modal: 'inventory' | 'character' | 'quests' | 'bestiary' | 'pause'): void {
    sound.playClick();
    if (this.openModal === modal) {
      this.openModal = 'none';
    } else {
      this.openModal = modal;
    }
    this.notifyUi();
  }

  public closeModal(): void {
    this.openModal = 'none';
    this.activeNpcId = null;
    this.activePortalId = null;
    this.victorySummary = null;
    if (this.selectedTarget?.kind === 'npc' || this.selectedTarget?.kind === 'portal') {
      this.selectedTarget = null;
    }
    this.notifyUi();
  }

  public toggleMute(): void {
    sound.muted = !sound.muted;
    this.notifyUi();
  }

  public saveGame(showFeedback = true): void {
    if (!this.player || !this.activeAccountId || !this.activeCharacterId) return;

    const activeCampaign: HeroicCampaignProgress = {
      mapId: this.map.id,
      x: this.player.x,
      y: this.player.y,
      quests: this.quests.map((q) => ({ ...q })),
      unlockedPortalIds: Array.from(this.unlockedPortalIds),
      collectedCores: Array.from(this.collectedCores),
      openedChestIds: Array.from(this.openedChestIds),
      collectedInitialDropIds: Array.from(this.collectedInitialDropIds),
      defeatedFinalBoss: this.defeatedFinalBoss,
      playTimeSeconds: Math.round(this.playTimeSeconds),
      coreSplits: { ...this.coreSplits },
      questSplits: { ...this.questSplits },
    };

    const normalToWrite: HeroicCampaignProgress =
      this.awakenedMode && this.normalCampaignCache ? this.normalCampaignCache : activeCampaign;
    const heroicToWrite: HeroicCampaignProgress | undefined = this.awakenedMode
      ? activeCampaign
      : this.heroicCampaignCache ?? undefined;

    const data: SaveData = {
      version: 2,
      savedAt: new Date().toISOString(),
      mapId: normalToWrite.mapId,
      player: {
        name: this.player.name,
        gender: this.player.gender,
        classId: this.player.classId,
        level: this.player.level,
        xp: this.player.xp,
        xpToNext: this.player.xpToNext,
        gold: this.player.gold,
        x: normalToWrite.x,
        y: normalToWrite.y,
        hp: this.player.hp,
        mp: this.player.mp,
        inventory: this.player.inventory,
        bagCapacity: this.player.bagCapacity,
        equipment: this.player.equipment,
        attributes: { ...this.player.attributes },
        unspentAttributePoints: this.player.unspentAttributePoints,
        respecCount: this.player.respecCount,
        quickHpPotionId: this.player.quickHpPotionId ?? null,
        quickMpPotionId: this.player.quickMpPotionId ?? null,
      },
      openedChestIds: normalToWrite.openedChestIds,
      collectedInitialDropIds: normalToWrite.collectedInitialDropIds,
      unlockedPortalIds: normalToWrite.unlockedPortalIds,
      collectedCores: normalToWrite.collectedCores,
      defeatedFinalBoss: this.normalDefeatedFinalBoss || normalToWrite.defeatedFinalBoss,
      awakenedMode: this.awakenedMode,
      heroicProgress: heroicToWrite,
      achievements: Array.from(this.achievements),
      bestRiftFloor: this.bestRiftFloor,
      bestHighlanderFloor: this.bestHighlanderFloor,
      riftLegendaryPity: this.riftLegendaryPity,
      playTimeSeconds: normalToWrite.playTimeSeconds,
      coreSplits: normalToWrite.coreSplits,
      questSplits: normalToWrite.questSplits,
      quests: normalToWrite.quests,
      bestiary: Object.fromEntries(
        ALL_MONSTER_SPECIES.map((sp) => [sp, { ...this.bestiary[sp] }])
      ) as BestiaryState,
      appliedBonuses: Array.from(this.appliedBonuses),
    };

    const saved = saveCharacterForAccount(
      this.activeAccountId,
      this.activeCharacterId,
      data,
      showFeedback
    );
    const ok = saved !== null;
    if (showFeedback) {
      const acc = getAccountById(this.activeAccountId);
      const savedLabel = acc?.isCloud ? '☁️ Personagem salvo na nuvem!' : '💾 Personagem salvo localmente!';
      this.showToast(ok ? savedLabel : 'Erro ao salvar progresso.');
    }
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 4.2;
    this.notifyUi();
  }

  private addFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.floatingTexts.push({ x, y, text, color, age: 0, maxAge: 1.05, scale });
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 1 + Math.random() * 2.6;
      this.particles.push({
        x,
        y,
        z: 10 + Math.random() * 14,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        vz: 14 + Math.random() * 22,
        size: 3 + Math.floor(Math.random() * 3),
        color,
        age: 0,
        maxAge: 0.35 + Math.random() * 0.35,
      });
    }
  }

  private render(): void {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    const targetW = Math.max(1, Math.floor(rect.width * dpr));
    const targetH = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    this.ctx.save();
    this.ctx.scale(dpr, dpr);
    renderGameFrame(this.ctx, rect.width, rect.height, {
      map: this.map,
      player: this.player,
      monsters: this.monsters,
      chests: this.chests,
      drops: this.drops,
      projectiles: this.projectiles,
      bossTelegraphs: this.bossTelegraphs,
      effects: this.effects,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      quests: this.quests,
      camX: this.camX,
      camY: this.camY,
      zoom: this.zoom,
      time: this.time,
      selectedTarget: this.selectedTarget,
      hoveredTarget: this.hoveredTarget,
      hoverWorld: this.hoverWorld,
      awakenedMode: this.awakenedMode,
      riftCountdown:
        this.map.biome === 'rift' && this.riftNextFloorTimer > 0
          ? {
              seconds: this.riftNextFloorTimer,
              nextFloor: this.riftFloor + 1,
              nextMinLvl: this.riftFloor * RIFT_LEVEL_STEP + 1,
              nextMaxLvl: (this.riftFloor + 1) * RIFT_LEVEL_STEP,
            }
          : null,
    });
    this.ctx.restore();
  }

  public getSnapshot(): GameSnapshot {
    const selectedMonster =
      this.selectedTarget?.kind === 'monster'
        ? this.monsters.find((m) => m.uid === this.selectedTarget?.id && m.alive) ?? null
        : null;
    const selectedNpc =
      this.selectedTarget?.kind === 'npc'
        ? this.map.npcs.find((n) => n.id === this.selectedTarget?.id) ?? null
        : null;
    const selectedChest =
      this.selectedTarget?.kind === 'chest'
        ? this.chests.find((c) => c.id === this.selectedTarget?.id) ?? null
        : null;
    const selectedDrop =
      this.selectedTarget?.kind === 'drop'
        ? this.drops.find((d) => d.uid === this.selectedTarget?.id) ?? null
        : null;
    const selectedPortal =
      this.selectedTarget?.kind === 'portal'
        ? this.map.portals.find((p) => p.id === this.selectedTarget?.id) ?? null
        : null;
    const activeNpc = this.activeNpcId ? this.map.npcs.find((n) => n.id === this.activeNpcId) ?? null : null;
    const activePortal = this.activePortalId
      ? this.map.portals.find((p) => p.id === this.activePortalId) ?? null
      : null;

    const bossCandidate =
      (selectedMonster && MONSTERS[selectedMonster.defId]?.isBoss ? selectedMonster : null) ??
      this.monsters.find(
        (m) =>
          m.alive &&
          MONSTERS[m.defId]?.isBoss &&
          (m.hp < m.maxHp || distance(m.x, m.y, this.player.x, this.player.y) <= 8.5)
      ) ??
      null;
    const activeBoss = bossCandidate
      ? {
          name: MONSTERS[bossCandidate.defId].name,
          title: MONSTERS[bossCandidate.defId].title,
          level:
            bossCandidate.heroicLevel ??
            bossCandidate.riftLevel ??
            MONSTERS[bossCandidate.defId].level,
          hp: bossCandidate.hp,
          maxHp: bossCandidate.maxHp,
          awakened: Boolean(bossCandidate.isAwakened),
          enraged: Boolean(bossCandidate.bossEnraged),
          sealed: this.isFinalBossSealed(MONSTERS[bossCandidate.defId]),
          pacified: Boolean(bossCandidate.isPacified),
          isFinal: Boolean(MONSTERS[bossCandidate.defId].isFinalBoss),
        }
      : null;

    return {
      map: this.map,
      player: this.player,
      stats: computePlayerStats(this.player),
      selectedTarget: this.selectedTarget,
      selectedMonster,
      selectedNpc,
      selectedChest,
      selectedDrop,
      selectedPortal,
      quests: this.quests,
      bestiary: this.bestiary,
      activeNpc,
      activePortal,
      unlockedPortalIds: Array.from(this.unlockedPortalIds),
      collectedCores: Array.from(this.collectedCores),
      defeatedFinalBoss: this.defeatedFinalBoss,
      awakenedMode: this.awakenedMode,
      achievements: Array.from(this.achievements),
      bestRiftFloor: this.bestRiftFloor,
      bestHighlanderFloor: this.bestHighlanderFloor,
      riftLegendaryPity: this.riftLegendaryPity,
      riftMode: this.riftMode,
      riftFloor: this.riftFloor,
      riftFloorTimer: this.riftFloorTimer,
      riftWaveRemaining: this.map.biome === 'rift' ? this.monsters.filter((m) => m.alive).length : 0,
      activeBoss,
      openModal: this.openModal,
      victorySummary: this.victorySummary,
      toast: this.toastMessage,
      muted: sound.muted,
      zoom: this.targetZoom,
    };
  }

  public notifyUi(): void {
    if (!this.player) return;
    this.onUiUpdate(this.getSnapshot());
  }
}

function migrateBestiaryFromSave(save: SaveData): BestiaryState {
  const base = createInitialBestiary();
  if (!save.bestiary) return base;
  for (const species of ALL_MONSTER_SPECIES) {
    const saved = save.bestiary[species];
    if (!saved) continue;
    base[species] = {
      seen: Boolean(saved.seen || saved.kills > 0),
      kills: Math.max(0, saved.kills ?? 0),
      claimedTier: Math.max(0, saved.claimedTier ?? getBestiaryTierLevel(saved.kills ?? 0)),
    };
  }
  return base;
}

function countOpenedChestsByBiome(openedIds: Set<string>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const map of ALL_MAPS) {
    let c = 0;
    for (const chest of map.chests) {
      if (openedIds.has(chest.id)) c += 1;
    }
    counts[map.biome] = (counts[map.biome] ?? 0) + c;
  }
  return counts;
}

function migrateQuestsFromSave(save: SaveData, openedByBiome: Record<string, number>): QuestProgress[] {
  const existingMap = new Map<string, QuestProgress>();

  if (Array.isArray(save.quests) && save.quests.length > 0) {
    for (const q of save.quests) {
      existingMap.set(q.questId, { ...q });
    }
  } else if (save.quest) {
    const legacy = save.quest;
    existingMap.set('quest_forest_purify', {
      questId: 'quest_forest_purify',
      status: legacy.completed ? 'completed' : legacy.accepted ? 'active' : 'available',
      monstersDefeated: legacy.monstersDefeated ?? 0,
      chestsOpened: legacy.chestsOpened ?? 0,
    });
  }

  return QUESTS.map((def) => {
    const biomeChests = openedByBiome[def.biome] ?? 0;
    const saved = existingMap.get(def.id);
    if (saved) {
      return {
        ...saved,
        chestsOpened: Math.min(def.chestsRequired, Math.max(saved.chestsOpened, biomeChests)),
      };
    }
    return {
      questId: def.id,
      status: 'available',
      monstersDefeated: 0,
      chestsOpened: Math.min(def.chestsRequired, biomeChests),
    };
  });
}

function normalizeInventoryStacks(slots: PlayerState['inventory']): PlayerState['inventory'] {
  const normalized: PlayerState['inventory'] = [];

  for (const slot of slots) {
    const item = ITEMS[slot.itemId];
    if (!item || slot.quantity <= 0) continue;

    if (!item.stackable) {
      for (let i = 0; i < slot.quantity; i++) {
        normalized.push({ itemId: slot.itemId, quantity: 1 });
      }
      continue;
    }

    let rem = slot.quantity;
    for (const existing of normalized) {
      if (rem <= 0) break;
      if (existing.itemId !== slot.itemId || existing.quantity >= MAX_ITEM_STACK) continue;
      const room = MAX_ITEM_STACK - existing.quantity;
      const add = Math.min(room, rem);
      existing.quantity += add;
      rem -= add;
    }
    while (rem > 0) {
      const chunk = Math.min(MAX_ITEM_STACK, rem);
      normalized.push({ itemId: slot.itemId, quantity: chunk });
      rem -= chunk;
    }
  }

  return normalized;
}
