import type { BiomeType, QuestDef, QuestProgress } from '../types/game';

export const QUESTS: QuestDef[] = [
  {
    id: 'quest_forest_purify',
    title: 'Purificação do Bosque',
    description:
      'Atravesse a ponte ao leste, derrote 5 criaturas da floresta (Musgolobo, Vesparco ou Casco-Pedra) e abra 1 baú antigo.',
    giverNpcId: 'npc_eldrin',
    biome: 'forest',
    kind: 'main',
    monstersRequired: 5,
    chestsRequired: 1,
    rewardXp: 120,
    rewardGold: 120,
    rewardItemId: 'spore_ring',
    rewardItemQty: 1,
  },
  {
    id: 'quest_forest_colossus',
    title: 'A Queda do Colosso',
    description:
      'Os Casco-Pedras estão fazendo as ruínas tremerem. Derrote 3 Casco-Pedras nas profundezas do Bosque de Viridiana.',
    giverNpcId: 'npc_eldrin',
    biome: 'forest',
    kind: 'main',
    targetMonsterSpecies: 'cascopedra',
    monstersRequired: 3,
    chestsRequired: 0,
    rewardXp: 260,
    rewardGold: 250,
    rewardItemId: 'potion_hp_large',
    rewardItemQty: 2,
  },
  {
    id: 'quest_merchant_spores',
    title: 'Encomenda de Esporos',
    description:
      'Lyra precisa de pólen raro dos Vesparcos e relíquias antigas. Derrote 4 Vesparcos e abra os 2 baús do bosque.',
    giverNpcId: 'npc_lyra',
    biome: 'forest',
    kind: 'side',
    targetMonsterSpecies: 'vesparco',
    monstersRequired: 4,
    chestsRequired: 2,
    rewardXp: 220,
    rewardGold: 200,
    rewardItemId: 'potion_mp_small',
    rewardItemQty: 5,
  },
  {
    id: 'quest_fire_crater',
    title: 'Batismo nas Cinzas',
    description:
      'Atravesse a ponte de basalto na Cratera Cinzenta, derrote 6 criaturas de fogo e abra 1 baú vulcânico.',
    giverNpcId: 'npc_vulcano',
    biome: 'fire',
    kind: 'main',
    monstersRequired: 6,
    chestsRequired: 1,
    rewardXp: 650,
    rewardGold: 600,
    rewardItemId: 'potion_hp_supreme',
    rewardItemQty: 3,
  },
  {
    id: 'quest_fire_titan',
    title: 'Domando o Ignitauro',
    description:
      'Os Ignitauros ameaçam romper os pilares da forja antiga. Derrote 3 Ignitauros nas profundezas da Cratera Cinzenta.',
    giverNpcId: 'npc_vulcano',
    biome: 'fire',
    kind: 'main',
    targetMonsterSpecies: 'ignitauro',
    monstersRequired: 3,
    chestsRequired: 0,
    rewardXp: 1100,
    rewardGold: 1200,
    rewardItemId: 'g_t20_accessory_rare',
    rewardItemQty: 1,
  },
  {
    id: 'quest_fire_scorpions',
    title: 'Ferrões de Magma',
    description:
      'Kaelith busca glândulas flamejantes de Escorpibrasas e relíquias vulcânicas. Derrote 5 Escorpibrasas e abra os 2 baús da Cratera.',
    giverNpcId: 'npc_kaelith',
    biome: 'fire',
    kind: 'side',
    targetMonsterSpecies: 'escorpibrasa',
    monstersRequired: 5,
    chestsRequired: 2,
    rewardXp: 850,
    rewardGold: 900,
    rewardItemId: 'potion_mp_large',
    rewardItemQty: 5,
  },
  // --- GUARDIAN BOSS QUESTS (FOREST & FIRE) ---
  {
    id: 'quest_forest_boss',
    title: 'O Núcleo da Floresta',
    description:
      'Cervórion, o Cervo Ancião, foi corrompido pelo fragmento do Cristal nas ruínas ao norte. Derrote-o para purificar o Núcleo da Floresta (1/5).',
    giverNpcId: 'npc_eldrin',
    biome: 'forest',
    kind: 'main',
    targetMonsterSpecies: 'boss_cervorion',
    monstersRequired: 1,
    chestsRequired: 0,
    rewardXp: 520,
    rewardGold: 500,
    rewardItemId: 'amber_crown',
    rewardItemQty: 1,
  },
  {
    id: 'quest_fire_boss',
    title: 'O Núcleo do Fogo',
    description:
      'Pirofênix incendeia o altar vulcânico ao norte da Cratera Cinzenta. Vença a Guardiã do Fogo para recuperar o Núcleo do Fogo (2/5).',
    giverNpcId: 'npc_vulcano',
    biome: 'fire',
    kind: 'main',
    targetMonsterSpecies: 'boss_pirofenix',
    monstersRequired: 1,
    chestsRequired: 0,
    rewardXp: 1900,
    rewardGold: 1800,
    rewardItemId: 'g_t20_armor_rare',
    rewardItemQty: 1,
  },
  // --- BIOME 3: WATER (LAGOA ABISSAL) ---
  {
    id: 'quest_water_tides',
    title: 'Marés Turbulentas',
    description:
      'A energia do Núcleo da Água agitou a Lagoa Abissal. Derrote 6 criaturas aquáticas e abra 1 baú submerso.',
    giverNpcId: 'npc_marina',
    biome: 'water',
    kind: 'main',
    monstersRequired: 6,
    chestsRequired: 1,
    rewardXp: 2400,
    rewardGold: 2200,
    rewardItemId: 'potion_hp_supreme',
    rewardItemQty: 5,
  },
  {
    id: 'quest_water_boss',
    title: 'O Núcleo da Água',
    description:
      'Leviacral, o Polvo Abissal, aprisiona o fragmento do Cristal no santuário de coral ao norte. Derrote-o para purificar o Núcleo da Água (3/5).',
    giverNpcId: 'npc_marina',
    biome: 'water',
    kind: 'main',
    targetMonsterSpecies: 'boss_leviacral',
    monstersRequired: 1,
    chestsRequired: 0,
    rewardXp: 4800,
    rewardGold: 4200,
    rewardItemId: 'g_t30_accessory_rare',
    rewardItemQty: 1,
  },
  {
    id: 'quest_water_corals',
    title: 'Pérolas Bioluminescentes',
    description:
      'Corália precisa de essências das Arraialuzes e relíquias dos recifes. Derrote 5 Arraialuzes e abra os 2 baús da Lagoa.',
    giverNpcId: 'npc_coralia',
    biome: 'water',
    kind: 'side',
    targetMonsterSpecies: 'arraialuz',
    monstersRequired: 5,
    chestsRequired: 2,
    rewardXp: 3200,
    rewardGold: 2900,
    rewardItemId: 'potion_mp_large',
    rewardItemQty: 8,
  },
  // --- BIOME 4: ICE (PICO GLACIAL) ---
  {
    id: 'quest_ice_blizzard',
    title: 'Coração da Nevasca',
    description:
      'O Pico Glacial congelou com a fúria do fragmento cristalino. Derrote 6 criaturas de gelo e abra 1 baú glacial.',
    giverNpcId: 'npc_bjorn',
    biome: 'ice',
    kind: 'main',
    monstersRequired: 6,
    chestsRequired: 1,
    rewardXp: 6800,
    rewardGold: 5600,
    rewardItemId: 'potion_hp_supreme',
    rewardItemQty: 6,
  },
  {
    id: 'quest_ice_boss',
    title: 'O Núcleo do Gelo',
    description:
      'Crioursa, a Matriarca Polar, guarda o fragmento congelado nas ruínas ao norte. Vença-a para recuperar o Núcleo do Gelo (4/5).',
    giverNpcId: 'npc_bjorn',
    biome: 'ice',
    kind: 'main',
    targetMonsterSpecies: 'boss_crioursa',
    monstersRequired: 1,
    chestsRequired: 0,
    rewardXp: 11500,
    rewardGold: 8500,
    rewardItemId: 'g_t40_helm_rare',
    rewardItemQty: 1,
  },
  {
    id: 'quest_ice_feathers',
    title: 'Penas de Geada',
    description:
      'Freya busca plumas glaciais de Corujálgidas e tesouros gelados. Derrote 5 Corujálgidas e abra os 2 baús do Pico Glacial.',
    giverNpcId: 'npc_freya',
    biome: 'ice',
    kind: 'side',
    targetMonsterSpecies: 'corujalgida',
    monstersRequired: 5,
    chestsRequired: 2,
    rewardXp: 8200,
    rewardGold: 6400,
    rewardItemId: 'potion_mp_large',
    rewardItemQty: 10,
  },
  // --- BIOME 5: AIR (SANTUÁRIO DAS NUVENS) + FINAL BOSS ---
  {
    id: 'quest_air_tempest',
    title: 'Tempestade nas Alturas',
    description:
      'Os ventos do Santuário das Nuvens estão fora de controle. Derrote 6 criaturas celestes e abra 1 baú etéreo.',
    giverNpcId: 'npc_serafina',
    biome: 'air',
    kind: 'main',
    monstersRequired: 6,
    chestsRequired: 1,
    rewardXp: 14500,
    rewardGold: 11000,
    rewardItemId: 'potion_hp_supreme',
    rewardItemQty: 8,
  },
  {
    id: 'quest_air_boss',
    title: 'O Núcleo do Ar',
    description:
      'Zefírion, o Condorei Celeste, retém o quinto fragmento do Cristal. Derrote-o para completar os 5 Núcleos Elementais (5/5).',
    giverNpcId: 'npc_serafina',
    biome: 'air',
    kind: 'main',
    targetMonsterSpecies: 'boss_zefirion',
    monstersRequired: 1,
    chestsRequired: 0,
    rewardXp: 22000,
    rewardGold: 16000,
    rewardItemId: 'epic_accessory',
    rewardItemQty: 1,
  },
  {
    id: 'quest_final_nulivoro',
    title: 'A Restauração do Grande Cristal',
    description:
      'Com os 5 Núcleos reunidos, confronte Nulívoro — o Eco da Fratura — no Altar da Fratura para salvar Aethelgard e desbloquear o Modo Heroico e a Fenda Infinita!',
    giverNpcId: 'npc_serafina',
    biome: 'air',
    kind: 'main',
    targetMonsterSpecies: 'boss_nulivoro',
    monstersRequired: 1,
    chestsRequired: 0,
    rewardXp: 40000,
    rewardGold: 30000,
    rewardItemId: 'legendary_helm',
    rewardItemQty: 1,
  },
  {
    id: 'quest_air_sparks',
    title: 'Plumas do Trovão',
    description:
      'Aether coleciona centelhas de Falcãotrovões e tesouros das nuvens. Derrote 5 Falcãotrovões e abra os 2 baús celestes.',
    giverNpcId: 'npc_aether',
    biome: 'air',
    kind: 'side',
    targetMonsterSpecies: 'falcaotrovao',
    monstersRequired: 5,
    chestsRequired: 2,
    rewardXp: 17000,
    rewardGold: 13000,
    rewardItemId: 'epic_boots',
    rewardItemQty: 1,
  },
];

export function getQuestDef(questId: string, isHeroic = false): QuestDef | undefined {
  const base = QUESTS.find((q) => q.id === questId);
  if (!base || !isHeroic) return base;

  const isBossQuest = Boolean(base.targetMonsterSpecies?.startsWith('boss_'));
  const isFinalQuest = base.id === 'quest_final_nulivoro';
  const heroicMonsters = isBossQuest
    ? base.monstersRequired
    : Math.max(base.monstersRequired + 4, Math.round(base.monstersRequired * 2));
  const heroicChests = isFinalQuest
    ? 0
    : Math.min(2, Math.max(base.chestsRequired, isBossQuest ? 1 : base.chestsRequired > 0 ? 2 : 1));

  const extraDesc = isFinalQuest
    ? ' [Modo Heroico] Enfrente Nulívoro (Nv. 100) no Altar da Fratura para conquistar o título Heroico e liberar a Fenda Infinita no Heroico!'
    : isBossQuest
      ? ` [Modo Heroico] Derrote o Chefe Heroico (Nv. 80) e saqueie ${heroicChests} baú do bioma para provar sua maestria.`
      : ` [Modo Heroico] Objetivo ampliado: abata ${heroicMonsters} inimigos e abra ${heroicChests} baú${heroicChests > 1 ? 's' : ''} no bioma.`;

  return {
    ...base,
    title: `[Heroico] ${base.title}`,
    description: `${base.description}${extraDesc}`,
    monstersRequired: heroicMonsters,
    chestsRequired: heroicChests,
    rewardXp: Math.round(base.rewardXp * 1.6),
    rewardGold: Math.round(base.rewardGold * 1.75),
  };
}

export function getMainQuestsForBiome(biome: BiomeType, isHeroic = false): QuestDef[] {
  return QUESTS.filter((q) => q.biome === biome && q.kind === 'main').map(
    (q) => getQuestDef(q.id, isHeroic) ?? q
  );
}

export function isQuestReadyToTurnIn(def: QuestDef, progress: QuestProgress): boolean {
  if (progress.status !== 'active') return false;
  return (
    progress.monstersDefeated >= def.monstersRequired &&
    progress.chestsOpened >= def.chestsRequired
  );
}

export function createInitialQuests(openedChestCount = 0): QuestProgress[] {
  return QUESTS.map((q) => ({
    questId: q.id,
    status: 'available',
    monstersDefeated: 0,
    chestsOpened: Math.min(q.chestsRequired, openedChestCount),
  }));
}
