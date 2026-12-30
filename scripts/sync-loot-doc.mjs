import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

function loadTsModule(relPath) {
  const fullPath = path.join(projectRoot, relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: fullPath,
  });

  const moduleObj = { exports: {} };
  const sandbox = {
    module: moduleObj,
    exports: moduleObj.exports,
    require: () => ({}),
  };
  vm.runInNewContext(transpiled.outputText, sandbox, { filename: fullPath });
  return moduleObj.exports;
}

function extractRaritiesFromTypes() {
  const typesPath = path.join(projectRoot, 'src/types/game.ts');
  const content = fs.readFileSync(typesPath, 'utf8');
  const match = content.match(/export\s+type\s+ItemRarity\s*=\s*([^;]+);/);
  if (!match) return ['common', 'uncommon', 'rare'];
  return Array.from(match[1].matchAll(/'([^']+)'/g), (m) => m[1]);
}

const RARITY_META = {
  common: { label: 'Comum', color: 'Cinza (`#94a3b8`)' },
  uncommon: { label: 'Incomum', color: 'Verde (`#4ade80`)' },
  rare: { label: 'Raro', color: 'Azul (`#38bdf8`)' },
  epic: { label: 'Épico', color: 'Roxo (`#c084fc`)' },
  legendary: { label: 'Lendário', color: 'Laranja (`#f97316`)' },
  mythic: { label: 'Mítico', color: 'Dourado/Carmesim (`#f43f5e`)' },
};

const CATEGORY_LABELS = {
  consumable: 'Consumível',
  weapon: 'Arma',
  armor: 'Peitoral',
  helm: 'Cabeça',
  boots: 'Botas',
  cloak: 'Capa',
  accessory: 'Acessório',
};

const CLASS_LABELS = {
  warrior: 'Guerreiro',
  mage: 'Mago',
  archer: 'Arqueiro',
  assassin: 'Assassino',
  healer: 'Curandeiro',
};

const BIOME_LABELS = {
  forest: 'Floresta',
  fire: 'Fogo',
  water: 'Água',
  ice: 'Gelo',
  air: 'Ar',
  rift: 'Fenda Infinita',
};

function formatPercent(chance) {
  const pct = Math.round(chance * 1000) / 10;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

function formatStats(stats) {
  const parts = [];
  const pushSigned = (val, label, fmt) => {
    if (!val) return;
    const absText = fmt ? fmt(Math.abs(val)) : String(Math.abs(val));
    parts.push(`${val > 0 ? '+' : '-'}${absText} ${label}`);
  };
  pushSigned(stats.atk, 'ATK');
  pushSigned(stats.matk, 'MATK');
  pushSigned(stats.def, 'DEF');
  pushSigned(stats.maxHp, 'HP');
  pushSigned(stats.maxMp, 'MP');
  pushSigned(stats.critChance, 'CRIT', (abs) => `${Math.round(abs * 100)}%`);
  pushSigned(stats.speed, 'VEL');
  if (stats.healHp) parts.push(`Cura ${stats.healHp} HP`);
  if (stats.restoreMp) parts.push(`+${stats.restoreMp} MP (uso)`);
  return parts.length > 0 ? parts.join(', ') : '—';
}

function combinedAtLeastOneChance(entries) {
  if (entries.length === 0) return 0;
  const probNone = entries.reduce((acc, e) => acc * Math.max(0, 1 - e.chance), 1);
  return 1 - probNone;
}

export function syncLootDoc() {
  const rarities = extractRaritiesFromTypes();
  const { ITEMS, ITEM_LEVEL_TIERS, HEROIC_BOSS_LOOT } = loadTsModule('src/data/items.ts');
  const { MONSTERS } = loadTsModule('src/data/monsters.ts');
  const { ALL_MAPS } = loadTsModule('src/data/maps.ts');

  const allItems = Object.values(ITEMS);
  const allMonsters = Object.values(MONSTERS);
  const maps = ALL_MAPS;

  // Build reverse index of where each item can be obtained
  const itemSources = new Map();
  const addSource = (itemId, label) => {
    const list = itemSources.get(itemId) ?? [];
    if (!list.includes(label)) list.push(label);
    itemSources.set(itemId, list);
  };

  for (const monster of allMonsters) {
    for (const drop of monster.drops) {
      addSource(drop.itemId, `${monster.name} (${formatPercent(drop.chance)})`);
    }
    const heroicPool = HEROIC_BOSS_LOOT?.[monster.id];
    if (heroicPool) {
      const hLvl = monster.isFinalBoss ? 100 : 80;
      const epicPct = monster.isFinalBoss ? '55%' : '42%';
      const legPct = monster.isFinalBoss ? '25%' : '14%';
      for (const id of heroicPool.epicIds ?? []) {
        addSource(id, `🔥 ${monster.name} Heroico Nv.${hLvl} (${epicPct} Épico)`);
      }
      for (const id of heroicPool.legendaryIds ?? []) {
        addSource(id, `🔥 ${monster.name} Heroico Nv.${hLvl} (${legPct} Lendário)`);
      }
    }
  }
  for (const map of maps) {
    for (const chest of map.chests) {
      for (const itemId of chest.itemIds) {
        addSource(itemId, `Baú: ${chest.name}`);
      }
    }
    for (const drop of map.initialDrops) {
      if (drop.itemId) addSource(drop.itemId, `Chão (${map.name})`);
    }
    for (const npc of map.npcs) {
      if (npc.shopLevelRange) {
        const [minLvl, maxLvl] = npc.shopLevelRange;
        for (const it of allItems) {
          const req = it.requiredLevel ?? 1;
          const inShop = it.category === 'consumable' ? req <= maxLvl : req >= minLvl && req <= maxLvl;
          if (inShop) addSource(it.id, `Loja: ${npc.name}`);
        }
        continue;
      }
      for (const itemId of npc.shopItemIds ?? []) {
        addSource(itemId, `Loja: ${npc.name}`);
      }
    }
  }

  const lines = [];
  lines.push('# Documentação de Raridades, Drops e Aparição de Itens');
  lines.push('');
  lines.push('> **Documento sincronizado automaticamente** a partir dos dados reais do jogo (`src/types/game.ts`, `src/data/items.ts`, `src/data/monsters.ts` e `src/data/maps.ts`).');
  lines.push('> Toda alteração em raridades, taxas de drop, monstros, baús ou loja regenera este arquivo automaticamente pelo Vite ou via `npm run docs:loot`.');
  lines.push('');

  // Section 1: Rarities
  lines.push('## 1. Raridades Liberadas');
  lines.push('');
  lines.push('| Raridade (ID) | Nome | Cor | Itens Cadastrados | Status |');
  lines.push('|---|---|---|---|---|');
  for (const r of rarities) {
    const meta = RARITY_META[r] ?? { label: r, color: 'Customizada' };
    const count = allItems.filter((it) => it.rarity === r).length;
    lines.push(`| \`${r}\` | **${meta.label}** | ${meta.color} | ${count} | Liberada |`);
  }
  for (const planned of ['epic', 'legendary']) {
    if (rarities.includes(planned)) continue;
    const meta = RARITY_META[planned];
    lines.push(`| \`${planned}\` | ${meta.label} | ${meta.color} | 0 | Planejada (não liberada) |`);
  }
  lines.push('');

  // Section 2: Drop Mechanics
  lines.push('## 2. Mecânica Atual de Sorteio de Drops');
  lines.push('');
  lines.push('- **Ouro**: **100%** garantido em toda morte de monstro (valor aleatório entre `goldMin` e `goldMax`) e **sem limite** de acúmulo.');
  lines.push('- **Empilhamento e Mochila**: itens acumuláveis (ex.: poções) empilham até **`999×` por slot**; equipamentos ocupam **1 slot por unidade**. Mochila inicia com **40 slots gratuitos** e pode ser expandida com ouro (+10 slots por nível, até 100 slots).');
  lines.push('- **Itens de Monstros**: cada entrada na tabela de drops do monstro é sorteada **de forma independente** (`Math.random() <= chance`). Um mesmo abate pode gerar 0, 1 ou múltiplos drops no chão.');
  lines.push('- **Coleta e Despawn no Chão**: drops de monstros (ouro, Comuns e Incomuns) ficam no chão por **`45 segundos`**, enquanto itens **Raros e acima** ficam por **`90 segundos` (1m30s)** — os mais antigos somem primeiro e piscam nos últimos `10s` como aviso (trava de até `45` drops expiradores simultâneos, priorizando limpar não-raros primeiro). **Drops de baús, recompensas de missões e drops fixos iniciais do mapa nunca expiram.** Podem ser recolhidos clicando neles ou pressionando **`Espaço`**.');
  lines.push('- **Nível mínimo (`requiredLevel`)**: equipamentos só podem ser vestidos quando o herói atinge o nível exigido.');
  lines.push('');

  // Section 3: Monster Drop Tables
  lines.push('## 3. Taxas de Drop por Monstro');
  lines.push('');
  for (const monster of allMonsters) {
    const equipDrops = monster.drops.filter((d) => ITEMS[d.itemId]?.category !== 'consumable');
    const anyItemChance = combinedAtLeastOneChance(monster.drops);
    const anyEquipChance = combinedAtLeastOneChance(equipDrops);
    const biomeName = BIOME_LABELS[monster.biome] ?? monster.biome;

    lines.push(`### ${monster.name} — *${monster.title}*`);
    lines.push(
      `- **Bioma:** ${biomeName} | **Nível:** ${monster.level} | **Respawn:** ${monster.respawnSeconds}s | **XP:** ${monster.xpReward} | **Ouro:** ${monster.goldMin}–${monster.goldMax}`
    );
    lines.push(
      `- **Chance combinada (≥ 1 item):** **${formatPercent(anyItemChance)}** | **Chance combinada (≥ 1 equipamento):** **${formatPercent(anyEquipChance)}**`
    );
    lines.push('');
    lines.push('| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |');
    lines.push('|---|---|---|---:|---:|---:|');
    for (const drop of monster.drops) {
      const item = ITEMS[drop.itemId];
      if (!item) continue;
      const rLabel = RARITY_META[item.rarity]?.label ?? item.rarity;
      const catLabel = CATEGORY_LABELS[item.category] ?? item.category;
      lines.push(
        `| ${item.icon} ${item.name} | ${catLabel} | ${rLabel} | ${item.itemLevel ?? '—'} | Nv.${item.requiredLevel ?? 1} | **${formatPercent(drop.chance)}** |`
      );
    }
    lines.push('');
  }

  // Section 4: Fixed Map Sources (Chests, Floor Drops, Shops)
  lines.push('## 4. Fontes Fixas no Mapa (Baús, Chão e Loja)');
  lines.push('');
  for (const map of maps) {
    lines.push(`### Mapa: ${map.name} (${BIOME_LABELS[map.biome] ?? map.biome})`);
    lines.push('');
    lines.push('**Baús (100% garantidos — 1× por save):**');
    lines.push('');
    lines.push('| Baú | Tipo | Ouro | Itens Garantidos |');
    lines.push('|---|---|---:|---|');
    for (const chest of map.chests) {
      const itemNames = chest.itemIds
        .map((id) => {
          const it = ITEMS[id];
          if (!it) return id;
          return `${it.icon} ${it.name} *(${RARITY_META[it.rarity]?.label ?? it.rarity})*`;
        })
        .join(', ');
      lines.push(`| ${chest.name} | \`${chest.tier}\` | ${chest.gold} | ${itemNames} |`);
    }
    lines.push('');

    lines.push('**Drops iniciais no chão (100% garantidos — 1× por save):**');
    lines.push('');
    for (const drop of map.initialDrops) {
      if (drop.itemId && ITEMS[drop.itemId]) {
        const it = ITEMS[drop.itemId];
        lines.push(`- ${it.icon} **${it.name}** *(${RARITY_META[it.rarity]?.label ?? it.rarity})* — posição \`(${drop.x}, ${drop.y})\``);
      } else if (drop.gold) {
        lines.push(`- 🪙 **${drop.label}** — posição \`(${drop.x}, ${drop.y})\``);
      }
    }
    lines.push('');

    const merchants = map.npcs.filter((n) => n.shopLevelRange || (n.shopItemIds?.length ?? 0) > 0);
    for (const merchant of merchants) {
      lines.push(`**Loja — ${merchant.name} (${merchant.title}):**`);
      lines.push('');
      if (merchant.shopLevelRange) {
        const [minLvl, maxLvl] = merchant.shopLevelRange;
        const biomeTiers = ITEM_LEVEL_TIERS.filter((t) => t >= minLvl && t <= maxLvl);
        lines.push(
          `Loja regional estilo WoW: vende **poções até Nv. ${maxLvl}** e equipamentos da faixa **Nv. ${minLvl}–${maxLvl}** em todas as raridades liberadas (com filtros por categoria, raridade e toggle \`Apenas usáveis\`). Itens acima de Nv. ${maxLvl} ficam reservados para os mercadores dos próximos biomas (Fogo, Água, Gelo e Ar):`
        );
        lines.push('');
        lines.push('| Faixa de Nível | Itens na Faixa | Faixa de Preço (Comum) | Faixa de Preço (Incomum) | Faixa de Preço (Raro) |');
        lines.push('|---|---:|---:|---:|---:|');
        for (const tier of biomeTiers) {
          const tierItems = allItems.filter((it) => it.category !== 'consumable' && it.requiredLevel === tier);
          const rangeFor = (r) => {
            const vals = tierItems.filter((it) => it.rarity === r).map((it) => it.value);
            if (vals.length === 0) return '—';
            const min = Math.min(...vals);
            const max = Math.max(...vals);
            return min === max ? `${min} Ouro` : `${min}–${max} Ouro`;
          };
          lines.push(`| **Nv. ${tier}** | ${tierItems.length} | ${rangeFor('common')} | ${rangeFor('uncommon')} | ${rangeFor('rare')} |`);
        }
        lines.push('');
        continue;
      }
      lines.push('| Item | Categoria | Raridade | Nv. Item | Req. Nível | Preço |');
      lines.push('|---|---|---|---:|---:|---:|');
      for (const id of merchant.shopItemIds ?? []) {
        const it = ITEMS[id];
        if (!it) continue;
        lines.push(
          `| ${it.icon} ${it.name} | ${CATEGORY_LABELS[it.category] ?? it.category} | ${RARITY_META[it.rarity]?.label ?? it.rarity} | ${it.itemLevel ?? '—'} | Nv.${it.requiredLevel ?? 1} | ${it.value} Ouro |`
        );
      }
      lines.push('');
    }
  }

  // Section 5: Complete Item Catalog
  lines.push('## 5. Catálogo Completo de Itens');
  lines.push('');
  lines.push('| Item | Categoria | Classe | Raridade | Nv. Item | Req. Nv. | Atributos | Valor | Onde Aparece |');
  lines.push('|---|---|---|---|---:|---:|---|---:|---|');
  for (const item of allItems) {
    const rLabel = RARITY_META[item.rarity]?.label ?? item.rarity;
    const catLabel = CATEGORY_LABELS[item.category] ?? item.category;
    const clsLabel = item.allowedClasses
      ? item.allowedClasses.map((c) => CLASS_LABELS[c] ?? c).join(', ')
      : 'Todas';
    const sources =
      itemSources.get(item.id)?.join(' · ') ??
      ((item.requiredLevel ?? 1) > 20 ? 'Catálogo futuro (Biomas Água/Gelo/Ar)' : 'Inicial de classe / Missão');
    lines.push(
      `| ${item.icon} ${item.name} | ${catLabel} | ${clsLabel} | ${rLabel} | ${item.itemLevel ?? '—'} | ${item.requiredLevel ?? 1} | ${formatStats(item.stats)} | ${item.value} | ${sources} |`
    );
  }
  lines.push('');

  const docsDir = path.join(projectRoot, 'docs');
  fs.mkdirSync(docsDir, { recursive: true });
  const outPath = path.join(docsDir, 'LOOT_E_RARIDADES.md');
  const nextContent = lines.join('\n');

  const prevContent = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
  if (prevContent !== nextContent) {
    fs.writeFileSync(outPath, nextContent, 'utf8');
  }
  return outPath;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outPath = syncLootDoc();
  console.log(`[loot-doc] Updated ${path.relative(projectRoot, outPath)}`);
}
