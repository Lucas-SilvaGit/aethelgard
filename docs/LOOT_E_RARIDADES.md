# Documentação de Raridades, Drops e Aparição de Itens

> **Documento sincronizado automaticamente** a partir dos dados reais do jogo (`src/types/game.ts`, `src/data/items.ts`, `src/data/monsters.ts` e `src/data/maps.ts`).
> Toda alteração em raridades, taxas de drop, monstros, baús ou loja regenera este arquivo automaticamente pelo Vite ou via `npm run docs:loot`.

## 1. Raridades Liberadas

| Raridade (ID) | Nome | Cor | Itens Cadastrados | Status |
|---|---|---|---|---|
| `common` | **Comum** | Cinza (`#94a3b8`) | 112 | Liberada |
| `uncommon` | **Incomum** | Verde (`#4ade80`) | 112 | Liberada |
| `rare` | **Raro** | Azul (`#38bdf8`) | 111 | Liberada |
| `epic` | **Épico** | Roxo (`#c084fc`) | 25 | Liberada |
| `legendary` | **Lendário** | Laranja (`#f97316`) | 25 | Liberada |

## 2. Mecânica Atual de Sorteio de Drops

- **Ouro**: **100%** garantido em toda morte de monstro (valor aleatório entre `goldMin` e `goldMax`) e **sem limite** de acúmulo.
- **Empilhamento e Mochila**: itens acumuláveis (ex.: poções) empilham até **`999×` por slot**; equipamentos ocupam **1 slot por unidade**. Mochila inicia com **40 slots gratuitos** e pode ser expandida com ouro (+10 slots por nível, até 100 slots).
- **Itens de Monstros**: cada entrada na tabela de drops do monstro é sorteada **de forma independente** (`Math.random() <= chance`). Um mesmo abate pode gerar 0, 1 ou múltiplos drops no chão.
- **Coleta e Despawn no Chão**: drops de monstros (ouro, Comuns e Incomuns) ficam no chão por **`45 segundos`**, enquanto itens **Raros e acima** ficam por **`90 segundos` (1m30s)** — os mais antigos somem primeiro e piscam nos últimos `10s` como aviso (trava de até `45` drops expiradores simultâneos, priorizando limpar não-raros primeiro). **Drops de baús, recompensas de missões e drops fixos iniciais do mapa nunca expiram.** Podem ser recolhidos clicando neles ou pressionando **`Espaço`**.
- **Nível mínimo (`requiredLevel`)**: equipamentos só podem ser vestidos quando o herói atinge o nível exigido.

## 3. Taxas de Drop por Monstro

### Musgolobo — *Fera de Raízes*
- **Bioma:** Floresta | **Nível:** 1 | **Respawn:** 35s | **XP:** 38 | **Ouro:** 12–24
- **Chance combinada (≥ 1 item):** **79%** | **Chance combinada (≥ 1 equipamento):** **61.9%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| 🧪 Poção de Vida Menor | Consumível | Comum | 1 | Nv.1 | **45%** |
| 🦺 Couraça do Novato | Peitoral | Comum | 1 | Nv.1 | **16%** |
| 👢 Botas do Novato | Botas | Comum | 1 | Nv.1 | **15%** |
| 🦺 Couraça de Casca Viva | Peitoral | Incomum | 5 | Nv.5 | **14%** |
| 🧣 Capa de Folhas Sombrias | Capa | Incomum | 5 | Nv.5 | **12%** |
| ⚔️ Espada de Musgo Rúnico | Arma | Incomum | 5 | Nv.5 | **11%** |
| 🏹 Arco de Cipó Espinhoso | Arma | Incomum | 5 | Nv.5 | **11%** |
| ✨ Cetro da Flor Luminosa | Arma | Incomum | 5 | Nv.5 | **11%** |

### Vesparco — *Espírito de Esporos*
- **Bioma:** Floresta | **Nível:** 5 | **Respawn:** 42s | **XP:** 56 | **Ouro:** 20–36
- **Chance combinada (≥ 1 item):** **76.5%** | **Chance combinada (≥ 1 equipamento):** **49.1%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| 💧 Poção de Mana Menor | Consumível | Comum | 1 | Nv.1 | **45%** |
| 🫧 Elixir Safira Arcano | Consumível | Incomum | 5 | Nv.5 | **16%** |
| 🪖 Capuz de Musgo Vivo | Cabeça | Incomum | 5 | Nv.5 | **15%** |
| 👢 Botas do Vento Rápido | Botas | Incomum | 5 | Nv.5 | **14%** |
| 🪄 Cajado de Raiz Arcana | Arma | Incomum | 5 | Nv.5 | **12%** |
| 🗡️ Adagas de Esporo Venenoso | Arma | Incomum | 5 | Nv.5 | **12%** |
| 💍 Amuleto Relíquia de Viridiana | Acessório | Raro | 5 | Nv.5 | **10%** |

### Casco-Pedra — *Colosso de Âmbar*
- **Bioma:** Floresta | **Nível:** 10 | **Respawn:** 55s | **XP:** 115 | **Ouro:** 48–82
- **Chance combinada (≥ 1 item):** **87.3%** | **Chance combinada (≥ 1 equipamento):** **74.6%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| 🍷 Elixir Rubi da Floresta | Consumível | Incomum | 5 | Nv.5 | **50%** |
| 🗡️ Montante de Âmbar Antigo | Arma | Raro | 10 | Nv.10 | **12%** |
| 🔱 Cajado de Âmbar Antigo | Arma | Raro | 10 | Nv.10 | **12%** |
| 🏹 Arco Longo de Âmbar | Arma | Raro | 10 | Nv.10 | **12%** |
| 🔪 Presas de Âmbar Sombrio | Arma | Raro | 10 | Nv.10 | **12%** |
| ☀️ Cetro Solar de Âmbar | Arma | Raro | 10 | Nv.10 | **12%** |
| 🛡️ Manto do Guardião Ancestral | Peitoral | Raro | 10 | Nv.10 | **14%** |
| 👑 Elmo Coroado de Âmbar | Cabeça | Raro | 10 | Nv.10 | **14%** |
| 🧥 Capa Estelar do Bosque | Capa | Raro | 10 | Nv.10 | **12%** |
| 🥾 Grevas de Casca Dourada | Botas | Raro | 10 | Nv.10 | **14%** |
| 💍 Anel de Esporo Cristalino | Acessório | Raro | 10 | Nv.10 | **14%** |

### Cinzalamandra — *Rastejante de Magma*
- **Bioma:** Fogo | **Nível:** 15 | **Respawn:** 35s | **XP:** 240 | **Ouro:** 95–155
- **Chance combinada (≥ 1 item):** **84.3%** | **Chance combinada (≥ 1 equipamento):** **63.3%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| 🍷 Elixir Rubi da Floresta | Consumível | Incomum | 5 | Nv.5 | **48%** |
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **18%** |
| 🦺 Couraça de Brasa | Peitoral | Comum | 15 | Nv.15 | **18%** |
| 👢 Botas de Brasa | Botas | Comum | 15 | Nv.15 | **16%** |
| 🦺 Couraça Reforçada de Brasa | Peitoral | Incomum | 15 | Nv.15 | **14%** |
| 🧣 Capa Reforçada de Brasa | Capa | Incomum | 15 | Nv.15 | **12%** |
| ⚔️ Espada Reforçada de Brasa | Arma | Incomum | 15 | Nv.15 | **11%** |
| 🏹 Arco Reforçado de Brasa | Arma | Incomum | 15 | Nv.15 | **11%** |
| 🌟 Cetro Reforçado de Brasa | Arma | Incomum | 15 | Nv.15 | **11%** |

### Escorpibrasa — *Ferrão de Obsidiana*
- **Bioma:** Fogo | **Nível:** 17 | **Respawn:** 42s | **XP:** 320 | **Ouro:** 135–215
- **Chance combinada (≥ 1 item):** **81.9%** | **Chance combinada (≥ 1 equipamento):** **56.7%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| 🫧 Elixir Safira Arcano | Consumível | Incomum | 5 | Nv.5 | **45%** |
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **24%** |
| 🪖 Elmo Reforçado de Brasa | Cabeça | Incomum | 15 | Nv.15 | **16%** |
| 👢 Botas Reforçadas de Brasa | Botas | Incomum | 15 | Nv.15 | **15%** |
| 🪄 Cajado Reforçado de Brasa | Arma | Incomum | 15 | Nv.15 | **13%** |
| 🗡️ Adagas Reforçadas de Brasa | Arma | Incomum | 15 | Nv.15 | **13%** |
| 💍 Amuleto Relíquia de Brasa | Acessório | Raro | 15 | Nv.15 | **11%** |
| 🧣 Capa Reforçada de Obsidiana | Capa | Incomum | 20 | Nv.20 | **10%** |

### Ignitauro — *Titã da Fornalha*
- **Bioma:** Fogo | **Nível:** 20 | **Respawn:** 60s | **XP:** 520 | **Ouro:** 240–380
- **Chance combinada (≥ 1 item):** **88.6%** | **Chance combinada (≥ 1 equipamento):** **74.6%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **55%** |
| ⚔️ Espada Relíquia de Obsidiana | Arma | Raro | 20 | Nv.20 | **12%** |
| 🪄 Cajado Relíquia de Obsidiana | Arma | Raro | 20 | Nv.20 | **12%** |
| 🏹 Arco Relíquia de Obsidiana | Arma | Raro | 20 | Nv.20 | **12%** |
| 🗡️ Adagas Relíquia de Obsidiana | Arma | Raro | 20 | Nv.20 | **12%** |
| 🌟 Cetro Relíquia de Obsidiana | Arma | Raro | 20 | Nv.20 | **12%** |
| 🦺 Couraça Relíquia de Obsidiana | Peitoral | Raro | 20 | Nv.20 | **14%** |
| 🪖 Elmo Relíquia de Obsidiana | Cabeça | Raro | 20 | Nv.20 | **14%** |
| 🧣 Capa Relíquia de Obsidiana | Capa | Raro | 20 | Nv.20 | **12%** |
| 👢 Botas Relíquia de Obsidiana | Botas | Raro | 20 | Nv.20 | **14%** |
| 💍 Amuleto Relíquia de Obsidiana | Acessório | Raro | 20 | Nv.20 | **14%** |

### Sapomares — *Anfíbio de Coral*
- **Bioma:** Água | **Nível:** 25 | **Respawn:** 35s | **XP:** 780 | **Ouro:** 340–520
- **Chance combinada (≥ 1 item):** **81.6%** | **Chance combinada (≥ 1 equipamento):** **63.3%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **50%** |
| 🦺 Couraça das Marés | Peitoral | Comum | 25 | Nv.25 | **18%** |
| 👢 Botas das Marés | Botas | Comum | 25 | Nv.25 | **16%** |
| 🦺 Couraça Reforçada das Marés | Peitoral | Incomum | 25 | Nv.25 | **14%** |
| 🧣 Capa Reforçada das Marés | Capa | Incomum | 25 | Nv.25 | **12%** |
| ⚔️ Espada Reforçada das Marés | Arma | Incomum | 25 | Nv.25 | **11%** |
| 🏹 Arco Reforçado das Marés | Arma | Incomum | 25 | Nv.25 | **11%** |
| 🌟 Cetro Reforçado das Marés | Arma | Incomum | 25 | Nv.25 | **11%** |

### Arraialuz — *Vulto Bioluminescente*
- **Bioma:** Água | **Nível:** 27 | **Respawn:** 42s | **XP:** 960 | **Ouro:** 440–660
- **Chance combinada (≥ 1 item):** **83.8%** | **Chance combinada (≥ 1 equipamento):** **56.7%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| 🫧 Elixir Safira Arcano | Consumível | Incomum | 5 | Nv.5 | **50%** |
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **25%** |
| 🪖 Elmo Reforçado das Marés | Cabeça | Incomum | 25 | Nv.25 | **16%** |
| 👢 Botas Reforçadas das Marés | Botas | Incomum | 25 | Nv.25 | **15%** |
| 🪄 Cajado Reforçado das Marés | Arma | Incomum | 25 | Nv.25 | **13%** |
| 🗡️ Adagas Reforçadas das Marés | Arma | Incomum | 25 | Nv.25 | **13%** |
| 💍 Amuleto Relíquia das Marés | Acessório | Raro | 25 | Nv.25 | **11%** |
| 🧣 Capa Reforçada Abissal | Capa | Incomum | 30 | Nv.30 | **10%** |

### Caranguejálga — *Colosso dos Recifes*
- **Bioma:** Água | **Nível:** 30 | **Respawn:** 55s | **XP:** 1450 | **Ouro:** 680–1020
- **Chance combinada (≥ 1 item):** **88.6%** | **Chance combinada (≥ 1 equipamento):** **74.6%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **55%** |
| ⚔️ Espada Relíquia Abissal | Arma | Raro | 30 | Nv.30 | **12%** |
| 🪄 Cajado Relíquia Abissal | Arma | Raro | 30 | Nv.30 | **12%** |
| 🏹 Arco Relíquia Abissal | Arma | Raro | 30 | Nv.30 | **12%** |
| 🗡️ Adagas Relíquia Abissal | Arma | Raro | 30 | Nv.30 | **12%** |
| 🌟 Cetro Relíquia Abissal | Arma | Raro | 30 | Nv.30 | **12%** |
| 🦺 Couraça Relíquia Abissal | Peitoral | Raro | 30 | Nv.30 | **14%** |
| 🪖 Elmo Relíquia Abissal | Cabeça | Raro | 30 | Nv.30 | **14%** |
| 🧣 Capa Relíquia Abissal | Capa | Raro | 30 | Nv.30 | **12%** |
| 👢 Botas Relíquia Abissal | Botas | Raro | 30 | Nv.30 | **14%** |
| 💍 Amuleto Relíquia Abissal | Acessório | Raro | 30 | Nv.30 | **14%** |

### Rapogelo — *Caçadora da Nevasca*
- **Bioma:** Gelo | **Nível:** 35 | **Respawn:** 35s | **XP:** 2100 | **Ouro:** 980–1450
- **Chance combinada (≥ 1 item):** **83.5%** | **Chance combinada (≥ 1 equipamento):** **63.3%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **55%** |
| 🦺 Couraça da Geada | Peitoral | Comum | 35 | Nv.35 | **18%** |
| 👢 Botas da Geada | Botas | Comum | 35 | Nv.35 | **16%** |
| 🦺 Couraça Reforçada da Geada | Peitoral | Incomum | 35 | Nv.35 | **14%** |
| 🧣 Capa Reforçada da Geada | Capa | Incomum | 35 | Nv.35 | **12%** |
| ⚔️ Espada Reforçada da Geada | Arma | Incomum | 35 | Nv.35 | **11%** |
| 🏹 Arco Reforçado da Geada | Arma | Incomum | 35 | Nv.35 | **11%** |
| 🌟 Cetro Reforçado da Geada | Arma | Incomum | 35 | Nv.35 | **11%** |

### Corujálgida — *Sentinela Glacial*
- **Bioma:** Gelo | **Nível:** 37 | **Respawn:** 42s | **XP:** 2550 | **Ouro:** 1200–1750
- **Chance combinada (≥ 1 item):** **86.4%** | **Chance combinada (≥ 1 equipamento):** **56.7%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| 🫧 Elixir Safira Arcano | Consumível | Incomum | 5 | Nv.5 | **55%** |
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **30%** |
| 🪖 Elmo Reforçado da Geada | Cabeça | Incomum | 35 | Nv.35 | **16%** |
| 👢 Botas Reforçadas da Geada | Botas | Incomum | 35 | Nv.35 | **15%** |
| 🪄 Cajado Reforçado da Geada | Arma | Incomum | 35 | Nv.35 | **13%** |
| 🗡️ Adagas Reforçadas da Geada | Arma | Incomum | 35 | Nv.35 | **13%** |
| 💍 Amuleto Relíquia da Geada | Acessório | Raro | 35 | Nv.35 | **11%** |
| 🧣 Capa Reforçada Glacial | Capa | Incomum | 40 | Nv.40 | **10%** |

### Mamutegelo — *Titã da Geleira*
- **Bioma:** Gelo | **Nível:** 40 | **Respawn:** 55s | **XP:** 3600 | **Ouro:** 1700–2450
- **Chance combinada (≥ 1 item):** **89.8%** | **Chance combinada (≥ 1 equipamento):** **74.6%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **60%** |
| ⚔️ Espada Relíquia Glacial | Arma | Raro | 40 | Nv.40 | **12%** |
| 🪄 Cajado Relíquia Glacial | Arma | Raro | 40 | Nv.40 | **12%** |
| 🏹 Arco Relíquia Glacial | Arma | Raro | 40 | Nv.40 | **12%** |
| 🗡️ Adagas Relíquia Glacial | Arma | Raro | 40 | Nv.40 | **12%** |
| 🌟 Cetro Relíquia Glacial | Arma | Raro | 40 | Nv.40 | **12%** |
| 🦺 Couraça Relíquia Glacial | Peitoral | Raro | 40 | Nv.40 | **14%** |
| 🪖 Elmo Relíquia Glacial | Cabeça | Raro | 40 | Nv.40 | **14%** |
| 🧣 Capa Relíquia Glacial | Capa | Raro | 40 | Nv.40 | **12%** |
| 👢 Botas Relíquia Glacial | Botas | Raro | 40 | Nv.40 | **14%** |
| 💍 Amuleto Relíquia Glacial | Acessório | Raro | 40 | Nv.40 | **14%** |

### Linxvento — *Relâmpago das Nuvens*
- **Bioma:** Ar | **Nível:** 45 | **Respawn:** 35s | **XP:** 4800 | **Ouro:** 2300–3300
- **Chance combinada (≥ 1 item):** **85.3%** | **Chance combinada (≥ 1 equipamento):** **63.3%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **60%** |
| 🦺 Couraça do Vendaval | Peitoral | Comum | 45 | Nv.45 | **18%** |
| 👢 Botas do Vendaval | Botas | Comum | 45 | Nv.45 | **16%** |
| 🦺 Couraça Reforçada do Vendaval | Peitoral | Incomum | 45 | Nv.45 | **14%** |
| 🧣 Capa Reforçada do Vendaval | Capa | Incomum | 45 | Nv.45 | **12%** |
| ⚔️ Espada Reforçada do Vendaval | Arma | Incomum | 45 | Nv.45 | **11%** |
| 🏹 Arco Reforçado do Vendaval | Arma | Incomum | 45 | Nv.45 | **11%** |
| 🌟 Cetro Reforçado do Vendaval | Arma | Incomum | 45 | Nv.45 | **11%** |

### Falcãotrovão — *Asas da Tempestade*
- **Bioma:** Ar | **Nível:** 47 | **Respawn:** 42s | **XP:** 5800 | **Ouro:** 2800–3900
- **Chance combinada (≥ 1 item):** **88.9%** | **Chance combinada (≥ 1 equipamento):** **57.2%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| 🫧 Elixir Safira Arcano | Consumível | Incomum | 5 | Nv.5 | **60%** |
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **35%** |
| 🪖 Elmo Reforçado do Vendaval | Cabeça | Incomum | 45 | Nv.45 | **16%** |
| 👢 Botas Reforçadas do Vendaval | Botas | Incomum | 45 | Nv.45 | **15%** |
| 🪄 Cajado Reforçado do Vendaval | Arma | Incomum | 45 | Nv.45 | **13%** |
| 🗡️ Adagas Reforçadas do Vendaval | Arma | Incomum | 45 | Nv.45 | **13%** |
| 💍 Amuleto Relíquia do Vendaval | Acessório | Raro | 45 | Nv.45 | **12%** |
| 🧣 Capa Reforçada Celestial | Capa | Incomum | 50 | Nv.50 | **10%** |

### Grifonuvem — *Soberano dos Vendavais*
- **Bioma:** Ar | **Nível:** 50 | **Respawn:** 55s | **XP:** 7800 | **Ouro:** 3900–5400
- **Chance combinada (≥ 1 item):** **92.6%** | **Chance combinada (≥ 1 equipamento):** **78.9%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Raro | 20 | Nv.20 | **65%** |
| ⚔️ Espada Relíquia Celestial | Arma | Raro | 50 | Nv.50 | **14%** |
| 🪄 Cajado Relíquia Celestial | Arma | Raro | 50 | Nv.50 | **14%** |
| 🏹 Arco Relíquia Celestial | Arma | Raro | 50 | Nv.50 | **14%** |
| 🗡️ Adagas Relíquia Celestial | Arma | Raro | 50 | Nv.50 | **14%** |
| 🌟 Cetro Relíquia Celestial | Arma | Raro | 50 | Nv.50 | **14%** |
| 🦺 Couraça Relíquia Celestial | Peitoral | Raro | 50 | Nv.50 | **15%** |
| 🪖 Elmo Relíquia Celestial | Cabeça | Raro | 50 | Nv.50 | **15%** |
| 🧣 Capa Relíquia Celestial | Capa | Raro | 50 | Nv.50 | **14%** |
| 👢 Botas Relíquia Celestial | Botas | Raro | 50 | Nv.50 | **15%** |
| 💍 Amuleto Relíquia Celestial | Acessório | Raro | 50 | Nv.50 | **15%** |

### Cervórion — *Guardião Corrompido da Floresta*
- **Bioma:** Floresta | **Nível:** 14 | **Respawn:** 90s | **XP:** 780 | **Ouro:** 550–820
- **Chance combinada (≥ 1 item):** **91.5%** | **Chance combinada (≥ 1 equipamento):** **91.5%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| 🗡️ Montante de Âmbar Antigo | Arma | Raro | 10 | Nv.10 | **25%** |
| 🔱 Cajado de Âmbar Antigo | Arma | Raro | 10 | Nv.10 | **25%** |
| 🏹 Arco Longo de Âmbar | Arma | Raro | 10 | Nv.10 | **25%** |
| 🔪 Presas de Âmbar Sombrio | Arma | Raro | 10 | Nv.10 | **25%** |
| ☀️ Cetro Solar de Âmbar | Arma | Raro | 10 | Nv.10 | **25%** |
| 👑 Elmo Coroado de Âmbar | Cabeça | Raro | 10 | Nv.10 | **40%** |
| 🛡️ Manto do Guardião Ancestral | Peitoral | Raro | 10 | Nv.10 | **40%** |

### Pirofênix — *Guardiã Corrompida do Fogo*
- **Bioma:** Fogo | **Nível:** 24 | **Respawn:** 95s | **XP:** 2400 | **Ouro:** 1650–2400
- **Chance combinada (≥ 1 item):** **91.5%** | **Chance combinada (≥ 1 equipamento):** **91.5%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ⚔️ Espada Relíquia de Obsidiana | Arma | Raro | 20 | Nv.20 | **25%** |
| 🪄 Cajado Relíquia de Obsidiana | Arma | Raro | 20 | Nv.20 | **25%** |
| 🏹 Arco Relíquia de Obsidiana | Arma | Raro | 20 | Nv.20 | **25%** |
| 🗡️ Adagas Relíquia de Obsidiana | Arma | Raro | 20 | Nv.20 | **25%** |
| 🌟 Cetro Relíquia de Obsidiana | Arma | Raro | 20 | Nv.20 | **25%** |
| 🦺 Couraça Relíquia de Obsidiana | Peitoral | Raro | 20 | Nv.20 | **40%** |
| 🪖 Elmo Relíquia de Obsidiana | Cabeça | Raro | 20 | Nv.20 | **40%** |

### Leviacral — *Guardião Corrompido das Águas*
- **Bioma:** Água | **Nível:** 34 | **Respawn:** 100s | **XP:** 5800 | **Ouro:** 3600–5200
- **Chance combinada (≥ 1 item):** **91.5%** | **Chance combinada (≥ 1 equipamento):** **91.5%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ⚔️ Espada Relíquia Abissal | Arma | Raro | 30 | Nv.30 | **25%** |
| 🪄 Cajado Relíquia Abissal | Arma | Raro | 30 | Nv.30 | **25%** |
| 🏹 Arco Relíquia Abissal | Arma | Raro | 30 | Nv.30 | **25%** |
| 🗡️ Adagas Relíquia Abissal | Arma | Raro | 30 | Nv.30 | **25%** |
| 🌟 Cetro Relíquia Abissal | Arma | Raro | 30 | Nv.30 | **25%** |
| 🦺 Couraça Relíquia Abissal | Peitoral | Raro | 30 | Nv.30 | **40%** |
| 🪖 Elmo Relíquia Abissal | Cabeça | Raro | 30 | Nv.30 | **40%** |

### Crioursa — *Matriarca Glacial Corrompida*
- **Bioma:** Gelo | **Nível:** 44 | **Respawn:** 100s | **XP:** 12500 | **Ouro:** 7200–9800
- **Chance combinada (≥ 1 item):** **91.5%** | **Chance combinada (≥ 1 equipamento):** **91.5%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ⚔️ Espada Relíquia Glacial | Arma | Raro | 40 | Nv.40 | **25%** |
| 🪄 Cajado Relíquia Glacial | Arma | Raro | 40 | Nv.40 | **25%** |
| 🏹 Arco Relíquia Glacial | Arma | Raro | 40 | Nv.40 | **25%** |
| 🗡️ Adagas Relíquia Glacial | Arma | Raro | 40 | Nv.40 | **25%** |
| 🌟 Cetro Relíquia Glacial | Arma | Raro | 40 | Nv.40 | **25%** |
| 🦺 Couraça Relíquia Glacial | Peitoral | Raro | 40 | Nv.40 | **40%** |
| 🪖 Elmo Relíquia Glacial | Cabeça | Raro | 40 | Nv.40 | **40%** |

### Zefírion — *Condorei Celeste Corrompido*
- **Bioma:** Ar | **Nível:** 52 | **Respawn:** 110s | **XP:** 22000 | **Ouro:** 13000–18500
- **Chance combinada (≥ 1 item):** **92.8%** | **Chance combinada (≥ 1 equipamento):** **92.8%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ⚔️ Espada Relíquia Celestial | Arma | Raro | 50 | Nv.50 | **28%** |
| 🪄 Cajado Relíquia Celestial | Arma | Raro | 50 | Nv.50 | **28%** |
| 🏹 Arco Relíquia Celestial | Arma | Raro | 50 | Nv.50 | **28%** |
| 🗡️ Adagas Relíquia Celestial | Arma | Raro | 50 | Nv.50 | **28%** |
| 🌟 Cetro Relíquia Celestial | Arma | Raro | 50 | Nv.50 | **28%** |
| 👑 Diadema Desperto de Aethelgard | Cabeça | Épico | 55 | Nv.50 | **28%** |
| 🧣 Manto Desperto da Fenda | Capa | Épico | 55 | Nv.50 | **28%** |
| 👢 Botas Despertas do Relâmpago | Botas | Épico | 55 | Nv.50 | **28%** |

### Nulívoro — *O Eco da Fratura (Chefe Final)*
- **Bioma:** Ar | **Nível:** 55 | **Respawn:** 120s | **XP:** 45000 | **Ouro:** 26000–38000
- **Chance combinada (≥ 1 item):** **98.8%** | **Chance combinada (≥ 1 equipamento):** **98.8%**

| Item | Categoria | Raridade | Nv. Item | Req. Nível | Chance de Drop |
|---|---|---|---:|---:|---:|
| ⚔️ Lâmina Desperta da Fratura | Arma | Épico | 55 | Nv.50 | **30%** |
| 🪄 Cajado Desperto do Éter | Arma | Épico | 55 | Nv.50 | **30%** |
| 🏹 Arco Desperto do Horizonte | Arma | Épico | 55 | Nv.50 | **30%** |
| 🗡️ Adagas Despertas do Abismo | Arma | Épico | 55 | Nv.50 | **30%** |
| 🌟 Cetro Desperto da Alvorada | Arma | Épico | 55 | Nv.50 | **30%** |
| 🦺 Couraça Desperta dos Cinco Ventos | Peitoral | Épico | 55 | Nv.50 | **40%** |
| 💍 Selo Desperto dos Guardiões | Acessório | Épico | 55 | Nv.50 | **40%** |
| ⚔️ Soberana de Aethelgard | Arma | Lendário | 60 | Nv.50 | **14%** |
| 🪄 Cajado dos Cinco Cristais | Arma | Lendário | 60 | Nv.50 | **14%** |
| 🏹 Arco da Aurora Eterna | Arma | Lendário | 60 | Nv.50 | **14%** |
| 🗡️ Presas do Eclipse Solar | Arma | Lendário | 60 | Nv.50 | **14%** |
| 🌟 Cetro do Sol Primordial | Arma | Lendário | 60 | Nv.50 | **14%** |
| 👑 Coroa do Guardião de Aethelgard | Cabeça | Lendário | 60 | Nv.50 | **16%** |
| 🦺 Armadura Prismática dos Cinco Selos | Peitoral | Lendário | 60 | Nv.50 | **16%** |
| 🧣 Manto da Aurora Elemental | Capa | Lendário | 60 | Nv.50 | **16%** |
| 👢 Passos do Vendaval Divino | Botas | Lendário | 60 | Nv.50 | **16%** |
| 💎 Coração do Grande Cristal | Acessório | Lendário | 60 | Nv.50 | **16%** |

## 4. Fontes Fixas no Mapa (Baús, Chão e Loja)

### Mapa: Bosque de Viridiana (Floresta)

**Baús (100% garantidos — 1× por save):**

| Baú | Tipo | Ouro | Itens Garantidos |
|---|---|---:|---|
| Baú de Carvalho Musgoso | `wood` | 65 | ⚔️ Espada de Musgo Rúnico *(Incomum)*, 🧪 Poção de Vida Menor *(Comum)* |
| Baú Rúnico da Clareira | `runic` | 110 | 🛡️ Manto do Guardião Ancestral *(Raro)*, 🍷 Elixir Rubi da Floresta *(Incomum)*, 💧 Poção de Mana Menor *(Comum)* |

**Drops iniciais no chão (100% garantidos — 1× por save):**

- 🧪 **Poção de Vida Menor** *(Comum)* — posição `(11.4, 14.8)`
- 🪙 **35 Moedas Antigas** — posição `(16.8, 14.2)`
- 🍀 **Amuleto de Folha Brilhante** *(Incomum)* — posição `(18.2, 8.6)`

**Loja — Lyra (Mercadora Errante):**

Loja regional estilo WoW: vende **poções até Nv. 10** e equipamentos da faixa **Nv. 1–10** em todas as raridades liberadas (com filtros por categoria, raridade e toggle `Apenas usáveis`). Itens acima de Nv. 10 ficam reservados para os mercadores dos próximos biomas (Fogo, Água, Gelo e Ar):

| Faixa de Nível | Itens na Faixa | Faixa de Preço (Comum) | Faixa de Preço (Incomum) | Faixa de Preço (Raro) |
|---|---:|---:|---:|---:|
| **Nv. 1** | 30 | 36–48 Ouro | 93–126 Ouro | 232–314 Ouro |
| **Nv. 5** | 30 | 51–69 Ouro | 133–179 Ouro | 332–449 Ouro |
| **Nv. 10** | 30 | 72–98 Ouro | 188–254 Ouro | 470–635 Ouro |

### Mapa: Cratera Cinzenta (Fogo)

**Baús (100% garantidos — 1× por save):**

| Baú | Tipo | Ouro | Itens Garantidos |
|---|---|---:|---|
| Baú de Basalto Incandescente | `wood` | 180 | 🦺 Couraça Reforçada de Brasa *(Incomum)*, 🍷 Elixir Rubi da Floresta *(Incomum)* |
| Arca Rúnica de Obsidiana | `runic` | 340 | 🦺 Couraça Relíquia de Obsidiana *(Raro)*, ❤️‍🔥 Frasco Vital Supremo *(Raro)*, 🫧 Elixir Safira Arcano *(Incomum)* |

**Drops iniciais no chão (100% garantidos — 1× por save):**

- ❤️‍🔥 **Frasco Vital Supremo** *(Raro)* — posição `(11.4, 14.8)`
- 🪙 **120 Moedas de Obsidiana** — posição `(16.8, 14.2)`
- 💍 **Amuleto Reforçado de Brasa** *(Incomum)* — posição `(18.6, 8.8)`

**Loja — Kaelith (Mercadora de Obsidiana):**

Loja regional estilo WoW: vende **poções até Nv. 20** e equipamentos da faixa **Nv. 15–20** em todas as raridades liberadas (com filtros por categoria, raridade e toggle `Apenas usáveis`). Itens acima de Nv. 20 ficam reservados para os mercadores dos próximos biomas (Fogo, Água, Gelo e Ar):

| Faixa de Nível | Itens na Faixa | Faixa de Preço (Comum) | Faixa de Preço (Incomum) | Faixa de Preço (Raro) |
|---|---:|---:|---:|---:|
| **Nv. 15** | 30 | 102–138 Ouro | 265–359 Ouro | 663–897 Ouro |
| **Nv. 20** | 30 | 145–197 Ouro | 378–511 Ouro | 945–1278 Ouro |

### Mapa: Lagoa Abissal (Água)

**Baús (100% garantidos — 1× por save):**

| Baú | Tipo | Ouro | Itens Garantidos |
|---|---|---:|---|
| Baú de Coral Submerso | `wood` | 680 | 🦺 Couraça Reforçada das Marés *(Incomum)*, ❤️‍🔥 Frasco Vital Supremo *(Raro)* |
| Arca Rúnica Abissal | `runic` | 1150 | 🦺 Couraça Relíquia Abissal *(Raro)*, ❤️‍🔥 Frasco Vital Supremo *(Raro)*, 🫧 Elixir Safira Arcano *(Incomum)* |

**Drops iniciais no chão (100% garantidos — 1× por save):**

- ❤️‍🔥 **Frasco Vital Supremo** *(Raro)* — posição `(11.4, 14.8)`
- 🪙 **360 Pérolas Douradas** — posição `(16.8, 14.2)`
- 💍 **Amuleto Reforçado das Marés** *(Incomum)* — posição `(18.6, 9)`

**Loja — Corália (Mercadora dos Recifes):**

Loja regional estilo WoW: vende **poções até Nv. 30** e equipamentos da faixa **Nv. 25–30** em todas as raridades liberadas (com filtros por categoria, raridade e toggle `Apenas usáveis`). Itens acima de Nv. 30 ficam reservados para os mercadores dos próximos biomas (Fogo, Água, Gelo e Ar):

| Faixa de Nível | Itens na Faixa | Faixa de Preço (Comum) | Faixa de Preço (Incomum) | Faixa de Preço (Raro) |
|---|---:|---:|---:|---:|
| **Nv. 25** | 30 | 206–278 Ouro | 535–724 Ouro | 1337–1809 Ouro |
| **Nv. 30** | 30 | 292–396 Ouro | 760–1029 Ouro | 1901–2571 Ouro |

### Mapa: Pico Glacial (Gelo)

**Baús (100% garantidos — 1× por save):**

| Baú | Tipo | Ouro | Itens Garantidos |
|---|---|---:|---|
| Baú da Geleira Antiga | `wood` | 1650 | 🦺 Couraça Reforçada da Geada *(Incomum)*, ❤️‍🔥 Frasco Vital Supremo *(Raro)* |
| Arca Rúnica de Cristal | `runic` | 2800 | 🦺 Couraça Relíquia Glacial *(Raro)*, ❤️‍🔥 Frasco Vital Supremo *(Raro)*, 🫧 Elixir Safira Arcano *(Incomum)* |

**Drops iniciais no chão (100% garantidos — 1× por save):**

- ❤️‍🔥 **Frasco Vital Supremo** *(Raro)* — posição `(11.4, 14.8)`
- 🪙 **850 Fragmentos de Gelo Dourado** — posição `(16.8, 14.2)`
- 💍 **Amuleto Reforçado da Geada** *(Incomum)* — posição `(18.6, 9)`

**Loja — Freya (Mercadora Glacial):**

Loja regional estilo WoW: vende **poções até Nv. 40** e equipamentos da faixa **Nv. 35–40** em todas as raridades liberadas (com filtros por categoria, raridade e toggle `Apenas usáveis`). Itens acima de Nv. 40 ficam reservados para os mercadores dos próximos biomas (Fogo, Água, Gelo e Ar):

| Faixa de Nível | Itens na Faixa | Faixa de Preço (Comum) | Faixa de Preço (Incomum) | Faixa de Preço (Raro) |
|---|---:|---:|---:|---:|
| **Nv. 35** | 30 | 416–562 Ouro | 1081–1462 Ouro | 2702–3655 Ouro |
| **Nv. 40** | 30 | 590–798 Ouro | 1534–2075 Ouro | 3834–5188 Ouro |

### Mapa: Santuário das Nuvens (Ar)

**Baús (100% garantidos — 1× por save):**

| Baú | Tipo | Ouro | Itens Garantidos |
|---|---|---:|---|
| Baú das Nuvens Douradas | `wood` | 3800 | 🦺 Couraça Reforçada do Vendaval *(Incomum)*, ❤️‍🔥 Frasco Vital Supremo *(Raro)* |
| Arca Celeste da Fratura | `runic` | 6400 | 🦺 Couraça Relíquia Celestial *(Raro)*, ❤️‍🔥 Frasco Vital Supremo *(Raro)*, 🫧 Elixir Safira Arcano *(Incomum)* |

**Drops iniciais no chão (100% garantidos — 1× por save):**

- ❤️‍🔥 **Frasco Vital Supremo** *(Raro)* — posição `(11.4, 14.8)`
- 🪙 **2.000 Moedas Celestes** — posição `(16.8, 14.2)`
- 💍 **Amuleto Reforçado do Vendaval** *(Incomum)* — posição `(18.6, 9)`

**Loja — Aether (Mercador Celeste):**

Loja regional estilo WoW: vende **poções até Nv. 50** e equipamentos da faixa **Nv. 45–50** em todas as raridades liberadas (com filtros por categoria, raridade e toggle `Apenas usáveis`). Itens acima de Nv. 50 ficam reservados para os mercadores dos próximos biomas (Fogo, Água, Gelo e Ar):

| Faixa de Nível | Itens na Faixa | Faixa de Preço (Comum) | Faixa de Preço (Incomum) | Faixa de Preço (Raro) |
|---|---:|---:|---:|---:|
| **Nv. 45** | 30 | 838–1134 Ouro | 2179–2948 Ouro | 5448–7370 Ouro |
| **Nv. 50** | 50 | 1190–1610 Ouro | 3094–4186 Ouro | 7735–10465 Ouro |

### Mapa: A Fenda Infinita (Fenda Infinita)

**Baús (100% garantidos — 1× por save):**

| Baú | Tipo | Ouro | Itens Garantidos |
|---|---|---:|---|

**Drops iniciais no chão (100% garantidos — 1× por save):**


## 5. Catálogo Completo de Itens

| Item | Categoria | Classe | Raridade | Nv. Item | Req. Nv. | Atributos | Valor | Onde Aparece |
|---|---|---|---|---:|---:|---|---:|---|
| 🧪 Poção de Vida Menor | Consumível | Todas | Comum | 1 | 1 | Cura 55 HP | 20 | Musgolobo (45%) · Baú: Baú de Carvalho Musgoso · Chão (Bosque de Viridiana) · Loja: Lyra · Loja: Kaelith · Loja: Corália · Loja: Freya · Loja: Aether |
| 💧 Poção de Mana Menor | Consumível | Todas | Comum | 1 | 1 | +45 MP (uso) | 22 | Vesparco (45%) · Baú: Baú Rúnico da Clareira · Loja: Lyra · Loja: Kaelith · Loja: Corália · Loja: Freya · Loja: Aether |
| 🍷 Elixir Rubi da Floresta | Consumível | Todas | Incomum | 5 | 5 | Cura 130 HP | 65 | Casco-Pedra (50%) · Cinzalamandra (48%) · Baú: Baú Rúnico da Clareira · Loja: Lyra · Baú: Baú de Basalto Incandescente · Loja: Kaelith · Loja: Corália · Loja: Freya · Loja: Aether |
| 🫧 Elixir Safira Arcano | Consumível | Todas | Incomum | 5 | 5 | +115 MP (uso) | 70 | Vesparco (16%) · Escorpibrasa (45%) · Arraialuz (50%) · Corujálgida (55%) · Falcãotrovão (60%) · Loja: Lyra · Baú: Arca Rúnica de Obsidiana · Loja: Kaelith · Baú: Arca Rúnica Abissal · Loja: Corália · Baú: Arca Rúnica de Cristal · Loja: Freya · Baú: Arca Celeste da Fratura · Loja: Aether |
| ❤️‍🔥 Frasco Vital Supremo | Consumível | Todas | Raro | 20 | 20 | Cura 320 HP | 195 | Cinzalamandra (18%) · Escorpibrasa (24%) · Ignitauro (55%) · Sapomares (50%) · Arraialuz (25%) · Caranguejálga (55%) · Rapogelo (55%) · Corujálgida (30%) · Mamutegelo (60%) · Linxvento (60%) · Falcãotrovão (35%) · Grifonuvem (65%) · Baú: Arca Rúnica de Obsidiana · Chão (Cratera Cinzenta) · Loja: Kaelith · Baú: Baú de Coral Submerso · Baú: Arca Rúnica Abissal · Chão (Lagoa Abissal) · Loja: Corália · Baú: Baú da Geleira Antiga · Baú: Arca Rúnica de Cristal · Chão (Pico Glacial) · Loja: Freya · Baú: Baú das Nuvens Douradas · Baú: Arca Celeste da Fratura · Chão (Santuário das Nuvens) · Loja: Aether |
| ⚔️ Espada de Ferro | Arma | Guerreiro | Comum | 1 | 1 | +6 ATK | 48 | Loja: Lyra |
| 🪄 Cajado de Carvalho | Arma | Mago | Comum | 1 | 1 | +6 MATK, +12 MP | 48 | Loja: Lyra |
| 🏹 Arco do Caçador | Arma | Arqueiro | Comum | 1 | 1 | +6 ATK, +4% CRIT | 48 | Loja: Lyra |
| 🗡️ Adagas Sombrias | Arma | Assassino | Comum | 1 | 1 | +6 ATK, +4% CRIT | 48 | Loja: Lyra |
| 🌟 Cetro da Aurora | Arma | Curandeiro | Comum | 1 | 1 | +6 MATK, +10 HP | 48 | Loja: Lyra |
| 🪖 Elmo do Novato | Cabeça | Todas | Comum | 1 | 1 | +2 DEF, +10 HP | 38 | Loja: Lyra |
| 🦺 Couraça do Novato | Peitoral | Todas | Comum | 1 | 1 | +3 DEF, +16 HP | 48 | Musgolobo (16%) · Loja: Lyra |
| 🧣 Capa do Novato | Capa | Todas | Comum | 1 | 1 | +2 DEF, +9 MP | 36 | Loja: Lyra |
| 👢 Botas do Novato | Botas | Todas | Comum | 1 | 1 | +2 DEF, +0.1 VEL | 36 | Musgolobo (15%) · Loja: Lyra |
| 💍 Amuleto do Novato | Acessório | Todas | Comum | 1 | 1 | +2 ATK, +2 MATK, +10 HP | 40 | Loja: Lyra |
| ⚔️ Espada Reforçada do Novato | Arma | Guerreiro | Incomum | 1 | 1 | +8 ATK, +2 DEF, +3% CRIT | 126 | Loja: Lyra |
| 🪄 Cajado Reforçado do Novato | Arma | Mago | Incomum | 1 | 1 | +8 MATK, +17 MP, +3% CRIT | 126 | Loja: Lyra |
| 🏹 Arco Reforçado do Novato | Arma | Arqueiro | Incomum | 1 | 1 | +8 ATK, +7% CRIT, +0.14 VEL | 126 | Loja: Lyra |
| 🗡️ Adagas Reforçadas do Novato | Arma | Assassino | Incomum | 1 | 1 | +8 ATK, +7% CRIT, +0.14 VEL | 126 | Loja: Lyra |
| 🌟 Cetro Reforçado do Novato | Arma | Curandeiro | Incomum | 1 | 1 | +8 MATK, +14 HP, +15 MP, +3% CRIT | 126 | Loja: Lyra |
| 🪖 Elmo Reforçado do Novato | Cabeça | Todas | Incomum | 1 | 1 | +3 DEF, +14 HP, +8 MP | 98 | Loja: Lyra |
| 🦺 Couraça Reforçada do Novato | Peitoral | Todas | Incomum | 1 | 1 | +4 DEF, +22 HP | 126 | Loja: Lyra |
| 🧣 Capa Reforçada do Novato | Capa | Todas | Incomum | 1 | 1 | +2 DEF, +12 MP, +0.15 VEL | 93 | Loja: Lyra |
| 👢 Botas Reforçadas do Novato | Botas | Todas | Incomum | 1 | 1 | +2 DEF, +9 HP, +0.2 VEL | 93 | Loja: Lyra |
| 🍀 Amuleto de Folha Brilhante | Acessório | Todas | Incomum | 1 | 1 | +2 ATK, +3 MATK, +10 HP, +2% CRIT | 104 | Chão (Bosque de Viridiana) · Loja: Lyra |
| ⚔️ Espada Relíquia do Novato | Arma | Guerreiro | Raro | 1 | 1 | +11 ATK, +3 DEF, +14 HP, +6% CRIT | 314 | Loja: Lyra |
| 🪄 Cajado Relíquia do Novato | Arma | Mago | Raro | 1 | 1 | +11 MATK, +22 MP, +6% CRIT | 314 | Loja: Lyra |
| 🏹 Arco Relíquia do Novato | Arma | Arqueiro | Raro | 1 | 1 | +11 ATK, +10% CRIT, +0.25 VEL | 314 | Loja: Lyra |
| 🗡️ Adagas Relíquia do Novato | Arma | Assassino | Raro | 1 | 1 | +11 ATK, +10% CRIT, +0.25 VEL | 314 | Loja: Lyra |
| 🌟 Cetro Relíquia do Novato | Arma | Curandeiro | Raro | 1 | 1 | +11 MATK, +19 HP, +20 MP, +6% CRIT | 314 | Loja: Lyra |
| 🪖 Elmo Relíquia do Novato | Cabeça | Todas | Raro | 1 | 1 | +2 ATK, +2 MATK, +4 DEF, +19 HP | 246 | Loja: Lyra |
| 🦺 Couraça Relíquia do Novato | Peitoral | Todas | Raro | 1 | 1 | +6 DEF, +30 HP, +10 MP | 314 | Loja: Lyra |
| 🧣 Capa Relíquia do Novato | Capa | Todas | Raro | 1 | 1 | +3 MATK, +3 DEF, +17 MP, +3% CRIT | 232 | Loja: Lyra |
| 👢 Botas Relíquia do Novato | Botas | Todas | Raro | 1 | 1 | +3 DEF, +9 HP, +0.28 VEL | 232 | Loja: Lyra |
| 💍 Amuleto Relíquia do Novato | Acessório | Todas | Raro | 1 | 1 | +3 ATK, +4 MATK, +10 HP, +5% CRIT | 259 | Loja: Lyra |
| ⚔️ Espada de Viridiana | Arma | Guerreiro | Comum | 5 | 5 | +11 ATK | 69 | Loja: Lyra |
| 🪄 Cajado de Viridiana | Arma | Mago | Comum | 5 | 5 | +11 MATK, +22 MP | 69 | Loja: Lyra |
| 🏹 Arco de Viridiana | Arma | Arqueiro | Comum | 5 | 5 | +11 ATK, +4% CRIT | 69 | Loja: Lyra |
| 🗡️ Adagas de Viridiana | Arma | Assassino | Comum | 5 | 5 | +11 ATK, +4% CRIT | 69 | Loja: Lyra |
| 🌟 Cetro de Viridiana | Arma | Curandeiro | Comum | 5 | 5 | +11 MATK, +19 HP | 69 | Loja: Lyra |
| 🪖 Elmo de Viridiana | Cabeça | Todas | Comum | 5 | 5 | +4 DEF, +19 HP | 54 | Loja: Lyra |
| 🦺 Couraça de Viridiana | Peitoral | Todas | Comum | 5 | 5 | +6 DEF, +30 HP | 69 | Loja: Lyra |
| 🧣 Capa de Viridiana | Capa | Todas | Comum | 5 | 5 | +3 DEF, +17 MP | 51 | Loja: Lyra |
| 👢 Botas de Viridiana | Botas | Todas | Comum | 5 | 5 | +3 DEF, +0.13 VEL | 51 | Loja: Lyra |
| 💍 Amuleto de Viridiana | Acessório | Todas | Comum | 5 | 5 | +3 ATK, +4 MATK, +19 HP | 57 | Loja: Lyra |
| ⚔️ Espada de Musgo Rúnico | Arma | Guerreiro | Incomum | 5 | 5 | +15 ATK, +4 DEF, +3% CRIT | 179 | Musgolobo (11%) · Baú: Baú de Carvalho Musgoso · Loja: Lyra |
| 🪄 Cajado de Raiz Arcana | Arma | Mago | Incomum | 5 | 5 | +15 MATK, +31 MP, +3% CRIT | 179 | Vesparco (12%) · Loja: Lyra |
| 🏹 Arco de Cipó Espinhoso | Arma | Arqueiro | Incomum | 5 | 5 | +15 ATK, +7% CRIT, +0.17 VEL | 179 | Musgolobo (11%) · Loja: Lyra |
| 🗡️ Adagas de Esporo Venenoso | Arma | Assassino | Incomum | 5 | 5 | +15 ATK, +7% CRIT, +0.17 VEL | 179 | Vesparco (12%) · Loja: Lyra |
| ✨ Cetro da Flor Luminosa | Arma | Curandeiro | Incomum | 5 | 5 | +15 MATK, +26 HP, +28 MP, +3% CRIT | 179 | Musgolobo (11%) · Loja: Lyra |
| 🪖 Capuz de Musgo Vivo | Cabeça | Todas | Incomum | 5 | 5 | +6 DEF, +26 HP, +15 MP | 140 | Vesparco (15%) · Loja: Lyra |
| 🦺 Couraça de Casca Viva | Peitoral | Todas | Incomum | 5 | 5 | +8 DEF, +41 HP | 179 | Musgolobo (14%) · Loja: Lyra |
| 🧣 Capa de Folhas Sombrias | Capa | Todas | Incomum | 5 | 5 | +5 DEF, +23 MP, +0.17 VEL | 133 | Musgolobo (12%) · Loja: Lyra |
| 👢 Botas do Vento Rápido | Botas | Todas | Incomum | 5 | 5 | +5 DEF, +17 HP, +0.23 VEL | 133 | Vesparco (14%) · Loja: Lyra |
| 💍 Amuleto Reforçado de Viridiana | Acessório | Todas | Incomum | 5 | 5 | +5 ATK, +5 MATK, +19 HP, +3% CRIT | 148 | Loja: Lyra |
| ⚔️ Espada Relíquia de Viridiana | Arma | Guerreiro | Raro | 5 | 5 | +21 ATK, +5 DEF, +26 HP, +6% CRIT | 449 | Loja: Lyra |
| 🪄 Cajado Relíquia de Viridiana | Arma | Mago | Raro | 5 | 5 | +21 MATK, +41 MP, +6% CRIT | 449 | Loja: Lyra |
| 🏹 Arco Relíquia de Viridiana | Arma | Arqueiro | Raro | 5 | 5 | +21 ATK, +10% CRIT, +0.28 VEL | 449 | Loja: Lyra |
| 🗡️ Adagas Relíquia de Viridiana | Arma | Assassino | Raro | 5 | 5 | +21 ATK, +10% CRIT, +0.28 VEL | 449 | Loja: Lyra |
| 🌟 Cetro Relíquia de Viridiana | Arma | Curandeiro | Raro | 5 | 5 | +21 MATK, +34 HP, +38 MP, +6% CRIT | 449 | Loja: Lyra |
| 🪖 Elmo Relíquia de Viridiana | Cabeça | Todas | Raro | 5 | 5 | +4 ATK, +4 MATK, +8 DEF, +34 HP | 351 | Loja: Lyra |
| 🦺 Couraça Relíquia de Viridiana | Peitoral | Todas | Raro | 5 | 5 | +11 DEF, +55 HP, +19 MP | 449 | Loja: Lyra |
| 🧣 Capa Relíquia de Viridiana | Capa | Todas | Raro | 5 | 5 | +6 MATK, +6 DEF, +31 MP, +4% CRIT | 332 | Loja: Lyra |
| 👢 Botas Relíquia de Viridiana | Botas | Todas | Raro | 5 | 5 | +6 DEF, +17 HP, +0.31 VEL | 332 | Loja: Lyra |
| 💍 Amuleto Relíquia de Viridiana | Acessório | Todas | Raro | 5 | 5 | +6 ATK, +7 MATK, +19 HP, +6% CRIT | 371 | Vesparco (10%) · Loja: Lyra |
| ⚔️ Espada de Âmbar Antigo | Arma | Guerreiro | Comum | 10 | 10 | +17 ATK | 98 | Loja: Lyra |
| 🪄 Cajado de Âmbar Antigo | Arma | Mago | Comum | 10 | 10 | +17 MATK, +34 MP | 98 | Loja: Lyra |
| 🏹 Arco de Âmbar Antigo | Arma | Arqueiro | Comum | 10 | 10 | +17 ATK, +4% CRIT | 98 | Loja: Lyra |
| 🗡️ Adagas de Âmbar Antigo | Arma | Assassino | Comum | 10 | 10 | +17 ATK, +4% CRIT | 98 | Loja: Lyra |
| 🌟 Cetro de Âmbar Antigo | Arma | Curandeiro | Comum | 10 | 10 | +17 MATK, +28 HP | 98 | Loja: Lyra |
| 🪖 Elmo de Âmbar Antigo | Cabeça | Todas | Comum | 10 | 10 | +6 DEF, +28 HP | 77 | Loja: Lyra |
| 🦺 Couraça de Âmbar Antigo | Peitoral | Todas | Comum | 10 | 10 | +9 DEF, +45 HP | 98 | Loja: Lyra |
| 🧣 Capa de Âmbar Antigo | Capa | Todas | Comum | 10 | 10 | +5 DEF, +25 MP | 72 | Loja: Lyra |
| 👢 Botas de Âmbar Antigo | Botas | Todas | Comum | 10 | 10 | +5 DEF, +0.16 VEL | 72 | Loja: Lyra |
| 💍 Amuleto de Âmbar Antigo | Acessório | Todas | Comum | 10 | 10 | +5 ATK, +6 MATK, +28 HP | 81 | Loja: Lyra |
| ⚔️ Espada Reforçada de Âmbar Antigo | Arma | Guerreiro | Incomum | 10 | 10 | +23 ATK, +6 DEF, +4% CRIT | 254 | Loja: Lyra |
| 🪄 Cajado Reforçado de Âmbar Antigo | Arma | Mago | Incomum | 10 | 10 | +23 MATK, +46 MP, +4% CRIT | 254 | Loja: Lyra |
| 🏹 Arco Reforçado de Âmbar Antigo | Arma | Arqueiro | Incomum | 10 | 10 | +23 ATK, +8% CRIT, +0.19 VEL | 254 | Loja: Lyra |
| 🗡️ Adagas Reforçadas de Âmbar Antigo | Arma | Assassino | Incomum | 10 | 10 | +23 ATK, +8% CRIT, +0.19 VEL | 254 | Loja: Lyra |
| 🌟 Cetro Reforçado de Âmbar Antigo | Arma | Curandeiro | Incomum | 10 | 10 | +23 MATK, +39 HP, +42 MP, +4% CRIT | 254 | Loja: Lyra |
| 🪖 Elmo Reforçado de Âmbar Antigo | Cabeça | Todas | Incomum | 10 | 10 | +8 DEF, +39 HP, +22 MP | 199 | Loja: Lyra |
| 🦺 Couraça Reforçada de Âmbar Antigo | Peitoral | Todas | Incomum | 10 | 10 | +12 DEF, +62 HP | 254 | Loja: Lyra |
| 🧣 Capa Reforçada de Âmbar Antigo | Capa | Todas | Incomum | 10 | 10 | +7 DEF, +35 MP, +0.19 VEL | 188 | Loja: Lyra |
| 👢 Botas Reforçadas de Âmbar Antigo | Botas | Todas | Incomum | 10 | 10 | +7 DEF, +25 HP, +0.26 VEL | 188 | Loja: Lyra |
| 💍 Amuleto Reforçado de Âmbar Antigo | Acessório | Todas | Incomum | 10 | 10 | +7 ATK, +8 MATK, +28 HP, +3% CRIT | 210 | Loja: Lyra |
| 🗡️ Montante de Âmbar Antigo | Arma | Guerreiro | Raro | 10 | 10 | +31 ATK, +8 DEF, +39 HP, +7% CRIT | 635 | Casco-Pedra (12%) · Cervórion (25%) · Loja: Lyra |
| 🔱 Cajado de Âmbar Antigo | Arma | Mago | Raro | 10 | 10 | +31 MATK, +62 MP, +7% CRIT | 635 | Casco-Pedra (12%) · Cervórion (25%) · Loja: Lyra |
| 🏹 Arco Longo de Âmbar | Arma | Arqueiro | Raro | 10 | 10 | +31 ATK, +11% CRIT, +0.3 VEL | 635 | Casco-Pedra (12%) · Cervórion (25%) · Loja: Lyra |
| 🔪 Presas de Âmbar Sombrio | Arma | Assassino | Raro | 10 | 10 | +31 ATK, +11% CRIT, +0.3 VEL | 635 | Casco-Pedra (12%) · Cervórion (25%) · Loja: Lyra |
| ☀️ Cetro Solar de Âmbar | Arma | Curandeiro | Raro | 10 | 10 | +31 MATK, +52 HP, +57 MP, +7% CRIT | 635 | Casco-Pedra (12%) · Cervórion (25%) · Loja: Lyra |
| 👑 Elmo Coroado de Âmbar | Cabeça | Todas | Raro | 10 | 10 | +6 ATK, +6 MATK, +11 DEF, +52 HP | 497 | Casco-Pedra (14%) · Cervórion (40%) · Loja: Lyra |
| 🛡️ Manto do Guardião Ancestral | Peitoral | Todas | Raro | 10 | 10 | +17 DEF, +83 HP, +28 MP | 635 | Casco-Pedra (14%) · Cervórion (40%) · Baú: Baú Rúnico da Clareira · Loja: Lyra |
| 🧥 Capa Estelar do Bosque | Capa | Todas | Raro | 10 | 10 | +8 MATK, +9 DEF, +47 MP, +4% CRIT | 470 | Casco-Pedra (12%) · Loja: Lyra |
| 🥾 Grevas de Casca Dourada | Botas | Todas | Raro | 10 | 10 | +9 DEF, +25 HP, +0.34 VEL | 470 | Casco-Pedra (14%) · Loja: Lyra |
| 💍 Anel de Esporo Cristalino | Acessório | Todas | Raro | 10 | 10 | +9 ATK, +10 MATK, +28 HP, +6% CRIT | 525 | Casco-Pedra (14%) · Loja: Lyra |
| ⚔️ Espada de Brasa | Arma | Guerreiro | Comum | 15 | 15 | +23 ATK | 138 | Loja: Kaelith |
| 🪄 Cajado de Brasa | Arma | Mago | Comum | 15 | 15 | +23 MATK, +45 MP | 138 | Loja: Kaelith |
| 🏹 Arco de Brasa | Arma | Arqueiro | Comum | 15 | 15 | +23 ATK, +4% CRIT | 138 | Loja: Kaelith |
| 🗡️ Adagas de Brasa | Arma | Assassino | Comum | 15 | 15 | +23 ATK, +4% CRIT | 138 | Loja: Kaelith |
| 🌟 Cetro de Brasa | Arma | Curandeiro | Comum | 15 | 15 | +23 MATK, +38 HP | 138 | Loja: Kaelith |
| 🪖 Elmo de Brasa | Cabeça | Todas | Comum | 15 | 15 | +8 DEF, +38 HP | 108 | Loja: Kaelith |
| 🦺 Couraça de Brasa | Peitoral | Todas | Comum | 15 | 15 | +12 DEF, +60 HP | 138 | Cinzalamandra (18%) · Loja: Kaelith |
| 🧣 Capa de Brasa | Capa | Todas | Comum | 15 | 15 | +7 DEF, +34 MP | 102 | Loja: Kaelith |
| 👢 Botas de Brasa | Botas | Todas | Comum | 15 | 15 | +7 DEF, +0.19 VEL | 102 | Cinzalamandra (16%) · Loja: Kaelith |
| 💍 Amuleto de Brasa | Acessório | Todas | Comum | 15 | 15 | +7 ATK, +8 MATK, +38 HP | 114 | Loja: Kaelith |
| ⚔️ Espada Reforçada de Brasa | Arma | Guerreiro | Incomum | 15 | 15 | +31 ATK, +8 DEF, +4% CRIT | 359 | Cinzalamandra (11%) · Loja: Kaelith |
| 🪄 Cajado Reforçado de Brasa | Arma | Mago | Incomum | 15 | 15 | +31 MATK, +63 MP, +4% CRIT | 359 | Escorpibrasa (13%) · Loja: Kaelith |
| 🏹 Arco Reforçado de Brasa | Arma | Arqueiro | Incomum | 15 | 15 | +31 ATK, +8% CRIT, +0.22 VEL | 359 | Cinzalamandra (11%) · Loja: Kaelith |
| 🗡️ Adagas Reforçadas de Brasa | Arma | Assassino | Incomum | 15 | 15 | +31 ATK, +8% CRIT, +0.22 VEL | 359 | Escorpibrasa (13%) · Loja: Kaelith |
| 🌟 Cetro Reforçado de Brasa | Arma | Curandeiro | Incomum | 15 | 15 | +31 MATK, +52 HP, +57 MP, +4% CRIT | 359 | Cinzalamandra (11%) · Loja: Kaelith |
| 🪖 Elmo Reforçado de Brasa | Cabeça | Todas | Incomum | 15 | 15 | +11 DEF, +52 HP, +30 MP | 281 | Escorpibrasa (16%) · Loja: Kaelith |
| 🦺 Couraça Reforçada de Brasa | Peitoral | Todas | Incomum | 15 | 15 | +17 DEF, +83 HP | 359 | Cinzalamandra (14%) · Baú: Baú de Basalto Incandescente · Loja: Kaelith |
| 🧣 Capa Reforçada de Brasa | Capa | Todas | Incomum | 15 | 15 | +9 DEF, +47 MP, +0.21 VEL | 265 | Cinzalamandra (12%) · Loja: Kaelith |
| 👢 Botas Reforçadas de Brasa | Botas | Todas | Incomum | 15 | 15 | +9 DEF, +34 HP, +0.29 VEL | 265 | Escorpibrasa (15%) · Loja: Kaelith |
| 💍 Amuleto Reforçado de Brasa | Acessório | Todas | Incomum | 15 | 15 | +9 ATK, +10 MATK, +38 HP, +4% CRIT | 296 | Chão (Cratera Cinzenta) · Loja: Kaelith |
| ⚔️ Espada Relíquia de Brasa | Arma | Guerreiro | Raro | 15 | 15 | +42 ATK, +11 DEF, +53 HP, +7% CRIT | 897 | Loja: Kaelith |
| 🪄 Cajado Relíquia de Brasa | Arma | Mago | Raro | 15 | 15 | +42 MATK, +84 MP, +7% CRIT | 897 | Loja: Kaelith |
| 🏹 Arco Relíquia de Brasa | Arma | Arqueiro | Raro | 15 | 15 | +42 ATK, +11% CRIT, +0.33 VEL | 897 | Loja: Kaelith |
| 🗡️ Adagas Relíquia de Brasa | Arma | Assassino | Raro | 15 | 15 | +42 ATK, +11% CRIT, +0.33 VEL | 897 | Loja: Kaelith |
| 🌟 Cetro Relíquia de Brasa | Arma | Curandeiro | Raro | 15 | 15 | +42 MATK, +70 HP, +77 MP, +7% CRIT | 897 | Loja: Kaelith |
| 🪖 Elmo Relíquia de Brasa | Cabeça | Todas | Raro | 15 | 15 | +8 ATK, +8 MATK, +15 DEF, +70 HP | 702 | Loja: Kaelith |
| 🦺 Couraça Relíquia de Brasa | Peitoral | Todas | Raro | 15 | 15 | +22 DEF, +112 HP, +38 MP | 897 | Loja: Kaelith |
| 🧣 Capa Relíquia de Brasa | Capa | Todas | Raro | 15 | 15 | +11 MATK, +13 DEF, +63 MP, +5% CRIT | 663 | Loja: Kaelith |
| 👢 Botas Relíquia de Brasa | Botas | Todas | Raro | 15 | 15 | +13 DEF, +34 HP, +0.37 VEL | 663 | Loja: Kaelith |
| 💍 Amuleto Relíquia de Brasa | Acessório | Todas | Raro | 15 | 15 | +13 ATK, +14 MATK, +38 HP, +7% CRIT | 741 | Escorpibrasa (11%) · Loja: Kaelith |
| ⚔️ Espada de Obsidiana | Arma | Guerreiro | Comum | 20 | 20 | +29 ATK | 197 | Loja: Kaelith |
| 🪄 Cajado de Obsidiana | Arma | Mago | Comum | 20 | 20 | +29 MATK, +57 MP | 197 | Loja: Kaelith |
| 🏹 Arco de Obsidiana | Arma | Arqueiro | Comum | 20 | 20 | +29 ATK, +4% CRIT | 197 | Loja: Kaelith |
| 🗡️ Adagas de Obsidiana | Arma | Assassino | Comum | 20 | 20 | +29 ATK, +4% CRIT | 197 | Loja: Kaelith |
| 🌟 Cetro de Obsidiana | Arma | Curandeiro | Comum | 20 | 20 | +29 MATK, +48 HP | 197 | Loja: Kaelith |
| 🪖 Elmo de Obsidiana | Cabeça | Todas | Comum | 20 | 20 | +11 DEF, +48 HP | 154 | Loja: Kaelith |
| 🦺 Couraça de Obsidiana | Peitoral | Todas | Comum | 20 | 20 | +15 DEF, +77 HP | 197 | Loja: Kaelith |
| 🧣 Capa de Obsidiana | Capa | Todas | Comum | 20 | 20 | +9 DEF, +43 MP | 145 | Loja: Kaelith |
| 👢 Botas de Obsidiana | Botas | Todas | Comum | 20 | 20 | +9 DEF, +0.22 VEL | 145 | Loja: Kaelith |
| 💍 Amuleto de Obsidiana | Acessório | Todas | Comum | 20 | 20 | +9 ATK, +10 MATK, +48 HP | 162 | Loja: Kaelith |
| ⚔️ Espada Reforçada de Obsidiana | Arma | Guerreiro | Incomum | 20 | 20 | +40 ATK, +10 DEF, +5% CRIT | 511 | Loja: Kaelith |
| 🪄 Cajado Reforçado de Obsidiana | Arma | Mago | Incomum | 20 | 20 | +40 MATK, +79 MP, +5% CRIT | 511 | Loja: Kaelith |
| 🏹 Arco Reforçado de Obsidiana | Arma | Arqueiro | Incomum | 20 | 20 | +40 ATK, +9% CRIT, +0.24 VEL | 511 | Loja: Kaelith |
| 🗡️ Adagas Reforçadas de Obsidiana | Arma | Assassino | Incomum | 20 | 20 | +40 ATK, +9% CRIT, +0.24 VEL | 511 | Loja: Kaelith |
| 🌟 Cetro Reforçado de Obsidiana | Arma | Curandeiro | Incomum | 20 | 20 | +40 MATK, +66 HP, +73 MP, +5% CRIT | 511 | Loja: Kaelith |
| 🪖 Elmo Reforçado de Obsidiana | Cabeça | Todas | Incomum | 20 | 20 | +15 DEF, +66 HP, +38 MP | 400 | Loja: Kaelith |
| 🦺 Couraça Reforçada de Obsidiana | Peitoral | Todas | Incomum | 20 | 20 | +21 DEF, +106 HP | 511 | Loja: Kaelith |
| 🧣 Capa Reforçada de Obsidiana | Capa | Todas | Incomum | 20 | 20 | +12 DEF, +59 MP, +0.23 VEL | 378 | Escorpibrasa (10%) · Loja: Kaelith |
| 👢 Botas Reforçadas de Obsidiana | Botas | Todas | Incomum | 20 | 20 | +12 DEF, +43 HP, +0.32 VEL | 378 | Loja: Kaelith |
| 💍 Amuleto Reforçado de Obsidiana | Acessório | Todas | Incomum | 20 | 20 | +12 ATK, +13 MATK, +48 HP, +4% CRIT | 422 | Loja: Kaelith |
| ⚔️ Espada Relíquia de Obsidiana | Arma | Guerreiro | Raro | 20 | 20 | +53 ATK, +13 DEF, +67 HP, +8% CRIT | 1278 | Ignitauro (12%) · Pirofênix (25%) · Loja: Kaelith |
| 🪄 Cajado Relíquia de Obsidiana | Arma | Mago | Raro | 20 | 20 | +53 MATK, +106 MP, +8% CRIT | 1278 | Ignitauro (12%) · Pirofênix (25%) · Loja: Kaelith |
| 🏹 Arco Relíquia de Obsidiana | Arma | Arqueiro | Raro | 20 | 20 | +53 ATK, +12% CRIT, +0.35 VEL | 1278 | Ignitauro (12%) · Pirofênix (25%) · Loja: Kaelith |
| 🗡️ Adagas Relíquia de Obsidiana | Arma | Assassino | Raro | 20 | 20 | +53 ATK, +12% CRIT, +0.35 VEL | 1278 | Ignitauro (12%) · Pirofênix (25%) · Loja: Kaelith |
| 🌟 Cetro Relíquia de Obsidiana | Arma | Curandeiro | Raro | 20 | 20 | +53 MATK, +89 HP, +97 MP, +8% CRIT | 1278 | Ignitauro (12%) · Pirofênix (25%) · Loja: Kaelith |
| 🪖 Elmo Relíquia de Obsidiana | Cabeça | Todas | Raro | 20 | 20 | +10 ATK, +10 MATK, +19 DEF, +89 HP | 1000 | Ignitauro (14%) · Pirofênix (40%) · Loja: Kaelith |
| 🦺 Couraça Relíquia de Obsidiana | Peitoral | Todas | Raro | 20 | 20 | +28 DEF, +142 HP, +48 MP | 1278 | Ignitauro (14%) · Pirofênix (40%) · Baú: Arca Rúnica de Obsidiana · Loja: Kaelith |
| 🧣 Capa Relíquia de Obsidiana | Capa | Todas | Raro | 20 | 20 | +14 MATK, +16 DEF, +80 MP, +5% CRIT | 945 | Ignitauro (12%) · Loja: Kaelith |
| 👢 Botas Relíquia de Obsidiana | Botas | Todas | Raro | 20 | 20 | +16 DEF, +43 HP, +0.4 VEL | 945 | Ignitauro (14%) · Loja: Kaelith |
| 💍 Amuleto Relíquia de Obsidiana | Acessório | Todas | Raro | 20 | 20 | +16 ATK, +18 MATK, +48 HP, +7% CRIT | 1056 | Ignitauro (14%) · Loja: Kaelith |
| ⚔️ Espada das Marés | Arma | Guerreiro | Comum | 25 | 25 | +35 ATK | 278 | Loja: Corália |
| 🪄 Cajado das Marés | Arma | Mago | Comum | 25 | 25 | +35 MATK, +70 MP | 278 | Loja: Corália |
| 🏹 Arco das Marés | Arma | Arqueiro | Comum | 25 | 25 | +35 ATK, +4% CRIT | 278 | Loja: Corália |
| 🗡️ Adagas das Marés | Arma | Assassino | Comum | 25 | 25 | +35 ATK, +4% CRIT | 278 | Loja: Corália |
| 🌟 Cetro das Marés | Arma | Curandeiro | Comum | 25 | 25 | +35 MATK, +58 HP | 278 | Loja: Corália |
| 🪖 Elmo das Marés | Cabeça | Todas | Comum | 25 | 25 | +13 DEF, +58 HP | 218 | Loja: Corália |
| 🦺 Couraça das Marés | Peitoral | Todas | Comum | 25 | 25 | +19 DEF, +93 HP | 278 | Sapomares (18%) · Loja: Corália |
| 🧣 Capa das Marés | Capa | Todas | Comum | 25 | 25 | +10 DEF, +52 MP | 206 | Loja: Corália |
| 👢 Botas das Marés | Botas | Todas | Comum | 25 | 25 | +10 DEF, +0.25 VEL | 206 | Sapomares (16%) · Loja: Corália |
| 💍 Amuleto das Marés | Acessório | Todas | Comum | 25 | 25 | +10 ATK, +12 MATK, +58 HP | 230 | Loja: Corália |
| ⚔️ Espada Reforçada das Marés | Arma | Guerreiro | Incomum | 25 | 25 | +48 ATK, +12 DEF, +5% CRIT | 724 | Sapomares (11%) · Loja: Corália |
| 🪄 Cajado Reforçado das Marés | Arma | Mago | Incomum | 25 | 25 | +48 MATK, +97 MP, +5% CRIT | 724 | Arraialuz (13%) · Loja: Corália |
| 🏹 Arco Reforçado das Marés | Arma | Arqueiro | Incomum | 25 | 25 | +48 ATK, +9% CRIT, +0.27 VEL | 724 | Sapomares (11%) · Loja: Corália |
| 🗡️ Adagas Reforçadas das Marés | Arma | Assassino | Incomum | 25 | 25 | +48 ATK, +9% CRIT, +0.27 VEL | 724 | Arraialuz (13%) · Loja: Corália |
| 🌟 Cetro Reforçado das Marés | Arma | Curandeiro | Incomum | 25 | 25 | +48 MATK, +80 HP, +88 MP, +5% CRIT | 724 | Sapomares (11%) · Loja: Corália |
| 🪖 Elmo Reforçado das Marés | Cabeça | Todas | Incomum | 25 | 25 | +18 DEF, +80 HP, +47 MP | 566 | Arraialuz (16%) · Loja: Corália |
| 🦺 Couraça Reforçada das Marés | Peitoral | Todas | Incomum | 25 | 25 | +26 DEF, +129 HP | 724 | Sapomares (14%) · Baú: Baú de Coral Submerso · Loja: Corália |
| 🧣 Capa Reforçada das Marés | Capa | Todas | Incomum | 25 | 25 | +14 DEF, +72 MP, +0.25 VEL | 535 | Sapomares (12%) · Loja: Corália |
| 👢 Botas Reforçadas das Marés | Botas | Todas | Incomum | 25 | 25 | +14 DEF, +52 HP, +0.35 VEL | 535 | Arraialuz (15%) · Loja: Corália |
| 💍 Amuleto Reforçado das Marés | Acessório | Todas | Incomum | 25 | 25 | +14 ATK, +16 MATK, +58 HP, +5% CRIT | 598 | Chão (Lagoa Abissal) · Loja: Corália |
| ⚔️ Espada Relíquia das Marés | Arma | Guerreiro | Raro | 25 | 25 | +65 ATK, +16 DEF, +82 HP, +8% CRIT | 1809 | Loja: Corália |
| 🪄 Cajado Relíquia das Marés | Arma | Mago | Raro | 25 | 25 | +65 MATK, +129 MP, +8% CRIT | 1809 | Loja: Corália |
| 🏹 Arco Relíquia das Marés | Arma | Arqueiro | Raro | 25 | 25 | +65 ATK, +12% CRIT, +0.38 VEL | 1809 | Loja: Corália |
| 🗡️ Adagas Relíquia das Marés | Arma | Assassino | Raro | 25 | 25 | +65 ATK, +12% CRIT, +0.38 VEL | 1809 | Loja: Corália |
| 🌟 Cetro Relíquia das Marés | Arma | Curandeiro | Raro | 25 | 25 | +65 MATK, +108 HP, +119 MP, +8% CRIT | 1809 | Loja: Corália |
| 🪖 Elmo Relíquia das Marés | Cabeça | Todas | Raro | 25 | 25 | +12 ATK, +12 MATK, +24 DEF, +108 HP | 1416 | Loja: Corália |
| 🦺 Couraça Relíquia das Marés | Peitoral | Todas | Raro | 25 | 25 | +35 DEF, +173 HP, +58 MP | 1809 | Loja: Corália |
| 🧣 Capa Relíquia das Marés | Capa | Todas | Raro | 25 | 25 | +17 MATK, +19 DEF, +97 MP, +6% CRIT | 1337 | Loja: Corália |
| 👢 Botas Relíquia das Marés | Botas | Todas | Raro | 25 | 25 | +19 DEF, +52 HP, +0.43 VEL | 1337 | Loja: Corália |
| 💍 Amuleto Relíquia das Marés | Acessório | Todas | Raro | 25 | 25 | +19 ATK, +22 MATK, +58 HP, +8% CRIT | 1494 | Arraialuz (11%) · Loja: Corália |
| ⚔️ Espada Abissal | Arma | Guerreiro | Comum | 30 | 30 | +41 ATK | 396 | Loja: Corália |
| 🪄 Cajado Abissal | Arma | Mago | Comum | 30 | 30 | +41 MATK, +83 MP | 396 | Loja: Corália |
| 🏹 Arco Abissal | Arma | Arqueiro | Comum | 30 | 30 | +41 ATK, +4% CRIT | 396 | Loja: Corália |
| 🗡️ Adagas Abissal | Arma | Assassino | Comum | 30 | 30 | +41 ATK, +4% CRIT | 396 | Loja: Corália |
| 🌟 Cetro Abissal | Arma | Curandeiro | Comum | 30 | 30 | +41 MATK, +69 HP | 396 | Loja: Corália |
| 🪖 Elmo Abissal | Cabeça | Todas | Comum | 30 | 30 | +15 DEF, +69 HP | 310 | Loja: Corália |
| 🦺 Couraça Abissal | Peitoral | Todas | Comum | 30 | 30 | +22 DEF, +110 HP | 396 | Loja: Corália |
| 🧣 Capa Abissal | Capa | Todas | Comum | 30 | 30 | +12 DEF, +62 MP | 292 | Loja: Corália |
| 👢 Botas Abissal | Botas | Todas | Comum | 30 | 30 | +12 DEF, +0.28 VEL | 292 | Loja: Corália |
| 💍 Amuleto Abissal | Acessório | Todas | Comum | 30 | 30 | +12 ATK, +14 MATK, +69 HP | 327 | Loja: Corália |
| ⚔️ Espada Reforçada Abissal | Arma | Guerreiro | Incomum | 30 | 30 | +57 ATK, +14 DEF, +5% CRIT | 1029 | Loja: Corália |
| 🪄 Cajado Reforçado Abissal | Arma | Mago | Incomum | 30 | 30 | +57 MATK, +114 MP, +5% CRIT | 1029 | Loja: Corália |
| 🏹 Arco Reforçado Abissal | Arma | Arqueiro | Incomum | 30 | 30 | +57 ATK, +9% CRIT, +0.29 VEL | 1029 | Loja: Corália |
| 🗡️ Adagas Reforçadas Abissal | Arma | Assassino | Incomum | 30 | 30 | +57 ATK, +9% CRIT, +0.29 VEL | 1029 | Loja: Corália |
| 🌟 Cetro Reforçado Abissal | Arma | Curandeiro | Incomum | 30 | 30 | +57 MATK, +95 HP, +105 MP, +5% CRIT | 1029 | Loja: Corália |
| 🪖 Elmo Reforçado Abissal | Cabeça | Todas | Incomum | 30 | 30 | +21 DEF, +95 HP, +55 MP | 805 | Loja: Corália |
| 🦺 Couraça Reforçada Abissal | Peitoral | Todas | Incomum | 30 | 30 | +30 DEF, +152 HP | 1029 | Loja: Corália |
| 🧣 Capa Reforçada Abissal | Capa | Todas | Incomum | 30 | 30 | +17 DEF, +86 MP, +0.27 VEL | 760 | Arraialuz (10%) · Loja: Corália |
| 👢 Botas Reforçadas Abissal | Botas | Todas | Incomum | 30 | 30 | +17 DEF, +62 HP, +0.38 VEL | 760 | Loja: Corália |
| 💍 Amuleto Reforçado Abissal | Acessório | Todas | Incomum | 30 | 30 | +17 ATK, +19 MATK, +69 HP, +6% CRIT | 850 | Loja: Corália |
| ⚔️ Espada Relíquia Abissal | Arma | Guerreiro | Raro | 30 | 30 | +77 ATK, +19 DEF, +96 HP, +8% CRIT | 2571 | Caranguejálga (12%) · Leviacral (25%) · Loja: Corália |
| 🪄 Cajado Relíquia Abissal | Arma | Mago | Raro | 30 | 30 | +77 MATK, +153 MP, +8% CRIT | 2571 | Caranguejálga (12%) · Leviacral (25%) · Loja: Corália |
| 🏹 Arco Relíquia Abissal | Arma | Arqueiro | Raro | 30 | 30 | +77 ATK, +12% CRIT, +0.4 VEL | 2571 | Caranguejálga (12%) · Leviacral (25%) · Loja: Corália |
| 🗡️ Adagas Relíquia Abissal | Arma | Assassino | Raro | 30 | 30 | +77 ATK, +12% CRIT, +0.4 VEL | 2571 | Caranguejálga (12%) · Leviacral (25%) · Loja: Corália |
| 🌟 Cetro Relíquia Abissal | Arma | Curandeiro | Raro | 30 | 30 | +77 MATK, +128 HP, +140 MP, +8% CRIT | 2571 | Caranguejálga (12%) · Leviacral (25%) · Loja: Corália |
| 🪖 Elmo Relíquia Abissal | Cabeça | Todas | Raro | 30 | 30 | +14 ATK, +14 MATK, +28 DEF, +128 HP | 2012 | Caranguejálga (14%) · Leviacral (40%) · Loja: Corália |
| 🦺 Couraça Relíquia Abissal | Peitoral | Todas | Raro | 30 | 30 | +41 DEF, +204 HP, +69 MP | 2571 | Caranguejálga (14%) · Leviacral (40%) · Baú: Arca Rúnica Abissal · Loja: Corália |
| 🧣 Capa Relíquia Abissal | Capa | Todas | Raro | 30 | 30 | +21 MATK, +23 DEF, +115 MP, +6% CRIT | 1901 | Caranguejálga (12%) · Loja: Corália |
| 👢 Botas Relíquia Abissal | Botas | Todas | Raro | 30 | 30 | +23 DEF, +62 HP, +0.46 VEL | 1901 | Caranguejálga (14%) · Loja: Corália |
| 💍 Amuleto Relíquia Abissal | Acessório | Todas | Raro | 30 | 30 | +23 ATK, +26 MATK, +69 HP, +9% CRIT | 2124 | Caranguejálga (14%) · Loja: Corália |
| ⚔️ Espada da Geada | Arma | Guerreiro | Comum | 35 | 35 | +48 ATK | 562 | Loja: Freya |
| 🪄 Cajado da Geada | Arma | Mago | Comum | 35 | 35 | +48 MATK, +96 MP | 562 | Loja: Freya |
| 🏹 Arco da Geada | Arma | Arqueiro | Comum | 35 | 35 | +48 ATK, +4% CRIT | 562 | Loja: Freya |
| 🗡️ Adagas da Geada | Arma | Assassino | Comum | 35 | 35 | +48 ATK, +4% CRIT | 562 | Loja: Freya |
| 🌟 Cetro da Geada | Arma | Curandeiro | Comum | 35 | 35 | +48 MATK, +80 HP | 562 | Loja: Freya |
| 🪖 Elmo da Geada | Cabeça | Todas | Comum | 35 | 35 | +18 DEF, +80 HP | 440 | Loja: Freya |
| 🦺 Couraça da Geada | Peitoral | Todas | Comum | 35 | 35 | +26 DEF, +128 HP | 562 | Rapogelo (18%) · Loja: Freya |
| 🧣 Capa da Geada | Capa | Todas | Comum | 35 | 35 | +14 DEF, +72 MP | 416 | Loja: Freya |
| 👢 Botas da Geada | Botas | Todas | Comum | 35 | 35 | +14 DEF, +0.31 VEL | 416 | Rapogelo (16%) · Loja: Freya |
| 💍 Amuleto da Geada | Acessório | Todas | Comum | 35 | 35 | +14 ATK, +16 MATK, +80 HP | 465 | Loja: Freya |
| ⚔️ Espada Reforçada da Geada | Arma | Guerreiro | Incomum | 35 | 35 | +66 ATK, +16 DEF, +6% CRIT | 1462 | Rapogelo (11%) · Loja: Freya |
| 🪄 Cajado Reforçado da Geada | Arma | Mago | Incomum | 35 | 35 | +66 MATK, +132 MP, +6% CRIT | 1462 | Corujálgida (13%) · Loja: Freya |
| 🏹 Arco Reforçado da Geada | Arma | Arqueiro | Incomum | 35 | 35 | +66 ATK, +10% CRIT, +0.32 VEL | 1462 | Rapogelo (11%) · Loja: Freya |
| 🗡️ Adagas Reforçadas da Geada | Arma | Assassino | Incomum | 35 | 35 | +66 ATK, +10% CRIT, +0.32 VEL | 1462 | Corujálgida (13%) · Loja: Freya |
| 🌟 Cetro Reforçado da Geada | Arma | Curandeiro | Incomum | 35 | 35 | +66 MATK, +110 HP, +121 MP, +6% CRIT | 1462 | Rapogelo (11%) · Loja: Freya |
| 🪖 Elmo Reforçado da Geada | Cabeça | Todas | Incomum | 35 | 35 | +24 DEF, +110 HP, +64 MP | 1144 | Corujálgida (16%) · Loja: Freya |
| 🦺 Couraça Reforçada da Geada | Peitoral | Todas | Incomum | 35 | 35 | +35 DEF, +176 HP | 1462 | Rapogelo (14%) · Baú: Baú da Geleira Antiga · Loja: Freya |
| 🧣 Capa Reforçada da Geada | Capa | Todas | Incomum | 35 | 35 | +20 DEF, +99 MP, +0.29 VEL | 1081 | Rapogelo (12%) · Loja: Freya |
| 👢 Botas Reforçadas da Geada | Botas | Todas | Incomum | 35 | 35 | +20 DEF, +72 HP, +0.41 VEL | 1081 | Corujálgida (15%) · Loja: Freya |
| 💍 Amuleto Reforçado da Geada | Acessório | Todas | Incomum | 35 | 35 | +20 ATK, +22 MATK, +80 HP, +6% CRIT | 1208 | Chão (Pico Glacial) · Loja: Freya |
| ⚔️ Espada Relíquia da Geada | Arma | Guerreiro | Raro | 35 | 35 | +89 ATK, +22 DEF, +112 HP, +9% CRIT | 3655 | Loja: Freya |
| 🪄 Cajado Relíquia da Geada | Arma | Mago | Raro | 35 | 35 | +89 MATK, +177 MP, +9% CRIT | 3655 | Loja: Freya |
| 🏹 Arco Relíquia da Geada | Arma | Arqueiro | Raro | 35 | 35 | +89 ATK, +13% CRIT, +0.43 VEL | 3655 | Loja: Freya |
| 🗡️ Adagas Relíquia da Geada | Arma | Assassino | Raro | 35 | 35 | +89 ATK, +13% CRIT, +0.43 VEL | 3655 | Loja: Freya |
| 🌟 Cetro Relíquia da Geada | Arma | Curandeiro | Raro | 35 | 35 | +89 MATK, +148 HP, +162 MP, +9% CRIT | 3655 | Loja: Freya |
| 🪖 Elmo Relíquia da Geada | Cabeça | Todas | Raro | 35 | 35 | +16 ATK, +16 MATK, +32 DEF, +148 HP | 2861 | Loja: Freya |
| 🦺 Couraça Relíquia da Geada | Peitoral | Todas | Raro | 35 | 35 | +47 DEF, +236 HP, +80 MP | 3655 | Loja: Freya |
| 🧣 Capa Relíquia da Geada | Capa | Todas | Raro | 35 | 35 | +24 MATK, +27 DEF, +133 MP, +7% CRIT | 2702 | Loja: Freya |
| 👢 Botas Relíquia da Geada | Botas | Todas | Raro | 35 | 35 | +27 DEF, +72 HP, +0.49 VEL | 2702 | Loja: Freya |
| 💍 Amuleto Relíquia da Geada | Acessório | Todas | Raro | 35 | 35 | +27 ATK, +30 MATK, +80 HP, +9% CRIT | 3020 | Corujálgida (11%) · Loja: Freya |
| ⚔️ Espada Glacial | Arma | Guerreiro | Comum | 40 | 40 | +54 ATK | 798 | Loja: Freya |
| 🪄 Cajado Glacial | Arma | Mago | Comum | 40 | 40 | +54 MATK, +109 MP | 798 | Loja: Freya |
| 🏹 Arco Glacial | Arma | Arqueiro | Comum | 40 | 40 | +54 ATK, +4% CRIT | 798 | Loja: Freya |
| 🗡️ Adagas Glacial | Arma | Assassino | Comum | 40 | 40 | +54 ATK, +4% CRIT | 798 | Loja: Freya |
| 🌟 Cetro Glacial | Arma | Curandeiro | Comum | 40 | 40 | +54 MATK, +91 HP | 798 | Loja: Freya |
| 🪖 Elmo Glacial | Cabeça | Todas | Comum | 40 | 40 | +20 DEF, +91 HP | 625 | Loja: Freya |
| 🦺 Couraça Glacial | Peitoral | Todas | Comum | 40 | 40 | +29 DEF, +145 HP | 798 | Loja: Freya |
| 🧣 Capa Glacial | Capa | Todas | Comum | 40 | 40 | +16 DEF, +82 MP | 590 | Loja: Freya |
| 👢 Botas Glacial | Botas | Todas | Comum | 40 | 40 | +16 DEF, +0.34 VEL | 590 | Loja: Freya |
| 💍 Amuleto Glacial | Acessório | Todas | Comum | 40 | 40 | +16 ATK, +18 MATK, +91 HP | 659 | Loja: Freya |
| ⚔️ Espada Reforçada Glacial | Arma | Guerreiro | Incomum | 40 | 40 | +75 ATK, +18 DEF, +6% CRIT | 2075 | Loja: Freya |
| 🪄 Cajado Reforçado Glacial | Arma | Mago | Incomum | 40 | 40 | +75 MATK, +150 MP, +6% CRIT | 2075 | Loja: Freya |
| 🏹 Arco Reforçado Glacial | Arma | Arqueiro | Incomum | 40 | 40 | +75 ATK, +10% CRIT, +0.34 VEL | 2075 | Loja: Freya |
| 🗡️ Adagas Reforçadas Glacial | Arma | Assassino | Incomum | 40 | 40 | +75 ATK, +10% CRIT, +0.34 VEL | 2075 | Loja: Freya |
| 🌟 Cetro Reforçado Glacial | Arma | Curandeiro | Incomum | 40 | 40 | +75 MATK, +125 HP, +138 MP, +6% CRIT | 2075 | Loja: Freya |
| 🪖 Elmo Reforçado Glacial | Cabeça | Todas | Incomum | 40 | 40 | +28 DEF, +125 HP, +73 MP | 1624 | Loja: Freya |
| 🦺 Couraça Reforçada Glacial | Peitoral | Todas | Incomum | 40 | 40 | +40 DEF, +200 HP | 2075 | Loja: Freya |
| 🧣 Capa Reforçada Glacial | Capa | Todas | Incomum | 40 | 40 | +23 DEF, +113 MP, +0.31 VEL | 1534 | Corujálgida (10%) · Loja: Freya |
| 👢 Botas Reforçadas Glacial | Botas | Todas | Incomum | 40 | 40 | +23 DEF, +82 HP, +0.44 VEL | 1534 | Loja: Freya |
| 💍 Amuleto Reforçado Glacial | Acessório | Todas | Incomum | 40 | 40 | +23 ATK, +25 MATK, +91 HP, +7% CRIT | 1714 | Loja: Freya |
| ⚔️ Espada Relíquia Glacial | Arma | Guerreiro | Raro | 40 | 40 | +101 ATK, +25 DEF, +127 HP, +9% CRIT | 5188 | Mamutegelo (12%) · Crioursa (25%) · Loja: Freya |
| 🪄 Cajado Relíquia Glacial | Arma | Mago | Raro | 40 | 40 | +101 MATK, +202 MP, +9% CRIT | 5188 | Mamutegelo (12%) · Crioursa (25%) · Loja: Freya |
| 🏹 Arco Relíquia Glacial | Arma | Arqueiro | Raro | 40 | 40 | +101 ATK, +13% CRIT, +0.45 VEL | 5188 | Mamutegelo (12%) · Crioursa (25%) · Loja: Freya |
| 🗡️ Adagas Relíquia Glacial | Arma | Assassino | Raro | 40 | 40 | +101 ATK, +13% CRIT, +0.45 VEL | 5188 | Mamutegelo (12%) · Crioursa (25%) · Loja: Freya |
| 🌟 Cetro Relíquia Glacial | Arma | Curandeiro | Raro | 40 | 40 | +101 MATK, +168 HP, +185 MP, +9% CRIT | 5188 | Mamutegelo (12%) · Crioursa (25%) · Loja: Freya |
| 🪖 Elmo Relíquia Glacial | Cabeça | Todas | Raro | 40 | 40 | +18 ATK, +18 MATK, +37 DEF, +168 HP | 4060 | Mamutegelo (14%) · Crioursa (40%) · Loja: Freya |
| 🦺 Couraça Relíquia Glacial | Peitoral | Todas | Raro | 40 | 40 | +54 DEF, +269 HP, +91 MP | 5188 | Mamutegelo (14%) · Crioursa (40%) · Baú: Arca Rúnica de Cristal · Loja: Freya |
| 🧣 Capa Relíquia Glacial | Capa | Todas | Raro | 40 | 40 | +27 MATK, +30 DEF, +151 MP, +7% CRIT | 3834 | Mamutegelo (12%) · Loja: Freya |
| 👢 Botas Relíquia Glacial | Botas | Todas | Raro | 40 | 40 | +30 DEF, +82 HP, +0.52 VEL | 3834 | Mamutegelo (14%) · Loja: Freya |
| 💍 Amuleto Relíquia Glacial | Acessório | Todas | Raro | 40 | 40 | +30 ATK, +34 MATK, +91 HP, +10% CRIT | 4285 | Mamutegelo (14%) · Loja: Freya |
| ⚔️ Espada do Vendaval | Arma | Guerreiro | Comum | 45 | 45 | +61 ATK | 1134 | Loja: Aether |
| 🪄 Cajado do Vendaval | Arma | Mago | Comum | 45 | 45 | +61 MATK, +122 MP | 1134 | Loja: Aether |
| 🏹 Arco do Vendaval | Arma | Arqueiro | Comum | 45 | 45 | +61 ATK, +4% CRIT | 1134 | Loja: Aether |
| 🗡️ Adagas do Vendaval | Arma | Assassino | Comum | 45 | 45 | +61 ATK, +4% CRIT | 1134 | Loja: Aether |
| 🌟 Cetro do Vendaval | Arma | Curandeiro | Comum | 45 | 45 | +61 MATK, +102 HP | 1134 | Loja: Aether |
| 🪖 Elmo do Vendaval | Cabeça | Todas | Comum | 45 | 45 | +22 DEF, +102 HP | 887 | Loja: Aether |
| 🦺 Couraça do Vendaval | Peitoral | Todas | Comum | 45 | 45 | +33 DEF, +163 HP | 1134 | Linxvento (18%) · Loja: Aether |
| 🧣 Capa do Vendaval | Capa | Todas | Comum | 45 | 45 | +18 DEF, +92 MP | 838 | Loja: Aether |
| 👢 Botas do Vendaval | Botas | Todas | Comum | 45 | 45 | +18 DEF, +0.37 VEL | 838 | Linxvento (16%) · Loja: Aether |
| 💍 Amuleto do Vendaval | Acessório | Todas | Comum | 45 | 45 | +18 ATK, +20 MATK, +102 HP | 937 | Loja: Aether |
| ⚔️ Espada Reforçada do Vendaval | Arma | Guerreiro | Incomum | 45 | 45 | +84 ATK, +20 DEF, +7% CRIT | 2948 | Linxvento (11%) · Loja: Aether |
| 🪄 Cajado Reforçado do Vendaval | Arma | Mago | Incomum | 45 | 45 | +84 MATK, +169 MP, +7% CRIT | 2948 | Falcãotrovão (13%) · Loja: Aether |
| 🏹 Arco Reforçado do Vendaval | Arma | Arqueiro | Incomum | 45 | 45 | +84 ATK, +11% CRIT, +0.36 VEL | 2948 | Linxvento (11%) · Loja: Aether |
| 🗡️ Adagas Reforçadas do Vendaval | Arma | Assassino | Incomum | 45 | 45 | +84 ATK, +11% CRIT, +0.36 VEL | 2948 | Falcãotrovão (13%) · Loja: Aether |
| 🌟 Cetro Reforçado do Vendaval | Arma | Curandeiro | Incomum | 45 | 45 | +84 MATK, +141 HP, +155 MP, +7% CRIT | 2948 | Linxvento (11%) · Loja: Aether |
| 🪖 Elmo Reforçado do Vendaval | Cabeça | Todas | Incomum | 45 | 45 | +31 DEF, +141 HP, +82 MP | 2307 | Falcãotrovão (16%) · Loja: Aether |
| 🦺 Couraça Reforçada do Vendaval | Peitoral | Todas | Incomum | 45 | 45 | +45 DEF, +225 HP | 2948 | Linxvento (14%) · Baú: Baú das Nuvens Douradas · Loja: Aether |
| 🧣 Capa Reforçada do Vendaval | Capa | Todas | Incomum | 45 | 45 | +25 DEF, +127 MP, +0.33 VEL | 2179 | Linxvento (12%) · Loja: Aether |
| 👢 Botas Reforçadas do Vendaval | Botas | Todas | Incomum | 45 | 45 | +25 DEF, +92 HP, +0.47 VEL | 2179 | Falcãotrovão (15%) · Loja: Aether |
| 💍 Amuleto Reforçado do Vendaval | Acessório | Todas | Incomum | 45 | 45 | +25 ATK, +28 MATK, +102 HP, +7% CRIT | 2435 | Chão (Santuário das Nuvens) · Loja: Aether |
| ⚔️ Espada Relíquia do Vendaval | Arma | Guerreiro | Raro | 45 | 45 | +113 ATK, +29 DEF, +143 HP, +10% CRIT | 7370 | Loja: Aether |
| 🪄 Cajado Relíquia do Vendaval | Arma | Mago | Raro | 45 | 45 | +113 MATK, +226 MP, +10% CRIT | 7370 | Loja: Aether |
| 🏹 Arco Relíquia do Vendaval | Arma | Arqueiro | Raro | 45 | 45 | +113 ATK, +14% CRIT, +0.47 VEL | 7370 | Loja: Aether |
| 🗡️ Adagas Relíquia do Vendaval | Arma | Assassino | Raro | 45 | 45 | +113 ATK, +14% CRIT, +0.47 VEL | 7370 | Loja: Aether |
| 🌟 Cetro Relíquia do Vendaval | Arma | Curandeiro | Raro | 45 | 45 | +113 MATK, +189 HP, +208 MP, +10% CRIT | 7370 | Loja: Aether |
| 🪖 Elmo Relíquia do Vendaval | Cabeça | Todas | Raro | 45 | 45 | +20 ATK, +20 MATK, +42 DEF, +189 HP | 5768 | Loja: Aether |
| 🦺 Couraça Relíquia do Vendaval | Peitoral | Todas | Raro | 45 | 45 | +60 DEF, +302 HP, +102 MP | 7370 | Loja: Aether |
| 🧣 Capa Relíquia do Vendaval | Capa | Todas | Raro | 45 | 45 | +31 MATK, +34 DEF, +170 MP, +8% CRIT | 5448 | Loja: Aether |
| 👢 Botas Relíquia do Vendaval | Botas | Todas | Raro | 45 | 45 | +34 DEF, +92 HP, +0.55 VEL | 5448 | Loja: Aether |
| 💍 Amuleto Relíquia do Vendaval | Acessório | Todas | Raro | 45 | 45 | +34 ATK, +38 MATK, +102 HP, +10% CRIT | 6089 | Falcãotrovão (12%) · Loja: Aether |
| ⚔️ Espada Celestial | Arma | Guerreiro | Comum | 50 | 50 | +68 ATK | 1610 | Loja: Aether |
| 🪄 Cajado Celestial | Arma | Mago | Comum | 50 | 50 | +68 MATK, +136 MP | 1610 | Loja: Aether |
| 🏹 Arco Celestial | Arma | Arqueiro | Comum | 50 | 50 | +68 ATK, +4% CRIT | 1610 | Loja: Aether |
| 🗡️ Adagas Celestial | Arma | Assassino | Comum | 50 | 50 | +68 ATK, +4% CRIT | 1610 | Loja: Aether |
| 🌟 Cetro Celestial | Arma | Curandeiro | Comum | 50 | 50 | +68 MATK, +113 HP | 1610 | Loja: Aether |
| 🪖 Elmo Celestial | Cabeça | Todas | Comum | 50 | 50 | +25 DEF, +113 HP | 1260 | Loja: Aether |
| 🦺 Couraça Celestial | Peitoral | Todas | Comum | 50 | 50 | +36 DEF, +181 HP | 1610 | Loja: Aether |
| 🧣 Capa Celestial | Capa | Todas | Comum | 50 | 50 | +20 DEF, +102 MP | 1190 | Loja: Aether |
| 👢 Botas Celestial | Botas | Todas | Comum | 50 | 50 | +20 DEF, +0.4 VEL | 1190 | Loja: Aether |
| 💍 Amuleto Celestial | Acessório | Todas | Comum | 50 | 50 | +20 ATK, +23 MATK, +113 HP | 1330 | Loja: Aether |
| ⚔️ Espada Reforçada Celestial | Arma | Guerreiro | Incomum | 50 | 50 | +94 ATK, +23 DEF, +7% CRIT | 4186 | Loja: Aether |
| 🪄 Cajado Reforçado Celestial | Arma | Mago | Incomum | 50 | 50 | +94 MATK, +188 MP, +7% CRIT | 4186 | Loja: Aether |
| 🏹 Arco Reforçado Celestial | Arma | Arqueiro | Incomum | 50 | 50 | +94 ATK, +11% CRIT, +0.39 VEL | 4186 | Loja: Aether |
| 🗡️ Adagas Reforçadas Celestial | Arma | Assassino | Incomum | 50 | 50 | +94 ATK, +11% CRIT, +0.39 VEL | 4186 | Loja: Aether |
| 🌟 Cetro Reforçado Celestial | Arma | Curandeiro | Incomum | 50 | 50 | +94 MATK, +156 HP, +172 MP, +7% CRIT | 4186 | Loja: Aether |
| 🪖 Elmo Reforçado Celestial | Cabeça | Todas | Incomum | 50 | 50 | +34 DEF, +156 HP, +91 MP | 3276 | Loja: Aether |
| 🦺 Couraça Reforçada Celestial | Peitoral | Todas | Incomum | 50 | 50 | +50 DEF, +250 HP | 4186 | Loja: Aether |
| 🧣 Capa Reforçada Celestial | Capa | Todas | Incomum | 50 | 50 | +28 DEF, +141 MP, +0.35 VEL | 3094 | Falcãotrovão (10%) · Loja: Aether |
| 👢 Botas Reforçadas Celestial | Botas | Todas | Incomum | 50 | 50 | +28 DEF, +102 HP, +0.5 VEL | 3094 | Loja: Aether |
| 💍 Amuleto Reforçado Celestial | Acessório | Todas | Incomum | 50 | 50 | +28 ATK, +31 MATK, +113 HP, +8% CRIT | 3458 | Loja: Aether |
| ⚔️ Espada Relíquia Celestial | Arma | Guerreiro | Raro | 50 | 50 | +126 ATK, +32 DEF, +159 HP, +10% CRIT | 10465 | Grifonuvem (14%) · Zefírion (28%) · Loja: Aether |
| 🪄 Cajado Relíquia Celestial | Arma | Mago | Raro | 50 | 50 | +126 MATK, +252 MP, +10% CRIT | 10465 | Grifonuvem (14%) · Zefírion (28%) · Loja: Aether |
| 🏹 Arco Relíquia Celestial | Arma | Arqueiro | Raro | 50 | 50 | +126 ATK, +14% CRIT, +0.5 VEL | 10465 | Grifonuvem (14%) · Zefírion (28%) · Loja: Aether |
| 🗡️ Adagas Relíquia Celestial | Arma | Assassino | Raro | 50 | 50 | +126 ATK, +14% CRIT, +0.5 VEL | 10465 | Grifonuvem (14%) · Zefírion (28%) · Loja: Aether |
| 🌟 Cetro Relíquia Celestial | Arma | Curandeiro | Raro | 50 | 50 | +126 MATK, +210 HP, +231 MP, +10% CRIT | 10465 | Grifonuvem (14%) · Zefírion (28%) · Loja: Aether |
| 🪖 Elmo Relíquia Celestial | Cabeça | Todas | Raro | 50 | 50 | +23 ATK, +23 MATK, +46 DEF, +210 HP | 8190 | Grifonuvem (15%) · Loja: Aether |
| 🦺 Couraça Relíquia Celestial | Peitoral | Todas | Raro | 50 | 50 | +67 DEF, +335 HP, +113 MP | 10465 | Grifonuvem (15%) · Baú: Arca Celeste da Fratura · Loja: Aether |
| 🧣 Capa Relíquia Celestial | Capa | Todas | Raro | 50 | 50 | +34 MATK, +38 DEF, +189 MP, +8% CRIT | 7735 | Grifonuvem (14%) · Loja: Aether |
| 👢 Botas Relíquia Celestial | Botas | Todas | Raro | 50 | 50 | +38 DEF, +102 HP, +0.58 VEL | 7735 | Grifonuvem (15%) · Loja: Aether |
| 💍 Amuleto Relíquia Celestial | Acessório | Todas | Raro | 50 | 50 | +38 ATK, +42 MATK, +113 HP, +11% CRIT | 8645 | Grifonuvem (15%) · Loja: Aether |
| ⚔️ Lâmina Desperta da Fratura | Arma | Guerreiro | Épico | 55 | 50 | +170 ATK, +44 DEF, +240 HP, +14% CRIT | 48000 | Nulívoro (30%) · Loja: Aether |
| 🪄 Cajado Desperto do Éter | Arma | Mago | Épico | 55 | 50 | +176 MATK, +320 MP, +16% CRIT | 48000 | Nulívoro (30%) · Loja: Aether |
| 🏹 Arco Desperto do Horizonte | Arma | Arqueiro | Épico | 55 | 50 | +168 ATK, +22% CRIT, +0.65 VEL | 48000 | Nulívoro (30%) · Loja: Aether |
| 🗡️ Adagas Despertas do Abismo | Arma | Assassino | Épico | 55 | 50 | +172 ATK, +24% CRIT, +0.65 VEL | 48000 | Nulívoro (30%) · Loja: Aether |
| 🌟 Cetro Desperto da Alvorada | Arma | Curandeiro | Épico | 55 | 50 | +174 MATK, +28 DEF, +280 HP, +300 MP | 48000 | Nulívoro (30%) · Loja: Aether |
| 👑 Diadema Desperto de Aethelgard | Cabeça | Todas | Épico | 55 | 50 | +32 ATK, +32 MATK, +62 DEF, +300 HP, +140 MP, +9% CRIT | 42000 | Zefírion (28%) · Loja: Aether |
| 🦺 Couraça Desperta dos Cinco Ventos | Peitoral | Todas | Épico | 55 | 50 | +26 ATK, +26 MATK, +88 DEF, +480 HP, +160 MP | 52000 | Nulívoro (40%) · Loja: Aether |
| 🧣 Manto Desperto da Fenda | Capa | Todas | Épico | 55 | 50 | +42 ATK, +46 MATK, +52 DEF, +250 MP, +11% CRIT | 40000 | Zefírion (28%) · Loja: Aether |
| 👢 Botas Despertas do Relâmpago | Botas | Todas | Épico | 55 | 50 | +52 DEF, +220 HP, +9% CRIT, +0.78 VEL | 40000 | Zefírion (28%) · Loja: Aether |
| 💍 Selo Desperto dos Guardiões | Acessório | Todas | Épico | 55 | 50 | +52 ATK, +56 MATK, +220 HP, +160 MP, +14% CRIT | 44000 | Nulívoro (40%) · Loja: Aether |
| ⚔️ Soberana de Aethelgard | Arma | Guerreiro | Lendário | 60 | 50 | +230 ATK, +62 DEF, +380 HP, +20% CRIT | 120000 | Nulívoro (14%) · Loja: Aether |
| 🪄 Cajado dos Cinco Cristais | Arma | Mago | Lendário | 60 | 50 | +240 MATK, +420 MP, +22% CRIT | 120000 | Nulívoro (14%) · Loja: Aether |
| 🏹 Arco da Aurora Eterna | Arma | Arqueiro | Lendário | 60 | 50 | +226 ATK, +28% CRIT, +0.85 VEL | 120000 | Nulívoro (14%) · Loja: Aether |
| 🗡️ Presas do Eclipse Solar | Arma | Assassino | Lendário | 60 | 50 | +234 ATK, +30% CRIT, +0.85 VEL | 120000 | Nulívoro (14%) · Loja: Aether |
| 🌟 Cetro do Sol Primordial | Arma | Curandeiro | Lendário | 60 | 50 | +236 MATK, +42 DEF, +400 HP, +420 MP | 120000 | Nulívoro (14%) · Loja: Aether |
| 👑 Coroa do Guardião de Aethelgard | Cabeça | Todas | Lendário | 60 | 50 | +46 ATK, +46 MATK, +84 DEF, +440 HP, +220 MP, +14% CRIT | 105000 | Nulívoro (16%) · Loja: Aether |
| 🦺 Armadura Prismática dos Cinco Selos | Peitoral | Todas | Lendário | 60 | 50 | +42 ATK, +42 MATK, +118 DEF, +700 HP, +240 MP | 130000 | Nulívoro (16%) · Loja: Aether |
| 🧣 Manto da Aurora Elemental | Capa | Todas | Lendário | 60 | 50 | +60 ATK, +64 MATK, +70 DEF, +340 MP, +15% CRIT | 100000 | Nulívoro (16%) · Loja: Aether |
| 👢 Passos do Vendaval Divino | Botas | Todas | Lendário | 60 | 50 | +70 DEF, +340 HP, +13% CRIT, +1.05 VEL | 100000 | Nulívoro (16%) · Loja: Aether |
| 💎 Coração do Grande Cristal | Acessório | Todas | Lendário | 60 | 50 | +72 ATK, +76 MATK, +38 DEF, +360 HP, +260 MP, +18% CRIT | 115000 | Nulívoro (16%) · Loja: Aether |
| 🥾 Grevas de Raiz Viva | Botas | Todas | Épico | 63 | 55 | -12 ATK, -12 MATK, +96 DEF, +560 HP, +13% CRIT, +1.05 VEL | 88000 | 🔥 Cervórion Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🧣 Manto de Musgo Ancestral | Capa | Todas | Épico | 63 | 55 | -14 ATK, -14 MATK, +102 DEF, +520 HP, +360 MP, +15% CRIT | 92000 | 🔥 Cervórion Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🌿 Selo do Carvalho Milenar | Acessório | Todas | Épico | 63 | 55 | -16 ATK, -16 MATK, +82 DEF, +620 HP, +280 MP, +18% CRIT | 94000 | 🔥 Cervórion Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🛡️ Couraça Viva de Cervórion | Peitoral | Todas | Lendário | 68 | 55 | -18 ATK, -18 MATK, +174 DEF, +1180 HP, +280 MP, +8% CRIT | 162000 | 🔥 Cervórion Heroico Nv.80 (14% Lendário) |
| 🦌 Coroa de Galhadas Eternas | Cabeça | Todas | Lendário | 68 | 55 | -16 ATK, -16 MATK, +138 DEF, +880 HP, +260 MP, +16% CRIT | 158000 | 🔥 Cervórion Heroico Nv.80 (14% Lendário) |
| 🥾 Botas de Cinza Ardente | Botas | Todas | Épico | 63 | 55 | +64 ATK, +64 MATK, -18 DEF, +340 HP, +18% CRIT, +1.12 VEL | 88000 | 🔥 Pirofênix Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🪖 Elmo da Crista Solar | Cabeça | Todas | Épico | 63 | 55 | +94 ATK, +94 MATK, -20 DEF, +420 HP, +220 MP, +19% CRIT | 92000 | 🔥 Pirofênix Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🔥 Manto de Brasas da Fênix | Capa | Todas | Épico | 63 | 55 | +108 ATK, +108 MATK, -22 DEF, +340 MP, +20% CRIT | 94000 | 🔥 Pirofênix Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🦺 Peitoral de Magma Forjado | Peitoral | Todas | Lendário | 68 | 55 | +132 ATK, +132 MATK, -28 DEF, +640 HP, +240 MP, +16% CRIT | 162000 | 🔥 Pirofênix Heroico Nv.80 (14% Lendário) |
| ☄️ Brasão Incandescente de Pirofênix | Acessório | Todas | Lendário | 68 | 55 | +156 ATK, +156 MATK, -28 DEF, +340 HP, +260 MP, +24% CRIT | 165000 | 🔥 Pirofênix Heroico Nv.80 (14% Lendário) |
| 🌊 Botas da Maré Profunda | Botas | Todas | Épico | 63 | 55 | +82 MATK, +96 DEF, +380 HP, +420 MP, +14% CRIT, -0.15 VEL | 88000 | 🔥 Leviacral Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 👑 Diadema de Coral Abissal | Cabeça | Todas | Épico | 63 | 55 | +46 ATK, +104 MATK, +102 DEF, +460 HP, +460 MP, +16% CRIT, -0.15 VEL | 92000 | 🔥 Leviacral Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🧣 Veleiro das Correntes Sombrias | Capa | Todas | Épico | 63 | 55 | +60 ATK, +118 MATK, +96 DEF, +540 MP, +17% CRIT, -0.18 VEL | 94000 | 🔥 Leviacral Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🛡️ Armadura de Escamas Abissais | Peitoral | Todas | Lendário | 68 | 55 | +54 ATK, +144 MATK, +158 DEF, +820 HP, +640 MP, +10% CRIT, -0.22 VEL | 162000 | 🔥 Leviacral Heroico Nv.80 (14% Lendário) |
| 🫧 Coração Abissal de Leviacral | Acessório | Todas | Lendário | 68 | 55 | +76 ATK, +162 MATK, +88 DEF, +440 HP, +680 MP, +20% CRIT, -0.22 VEL | 165000 | 🔥 Leviacral Heroico Nv.80 (14% Lendário) |
| 🥾 Botas de Permafrost | Botas | Todas | Épico | 63 | 55 | +36 ATK, +36 MATK, +114 DEF, +580 HP, -4% CRIT, +0.95 VEL | 88000 | 🔥 Crioursa Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🧣 Pele Polar da Matriarca | Capa | Todas | Épico | 63 | 55 | +68 ATK, +68 MATK, +118 DEF, +540 HP, +360 MP, -4% CRIT | 92000 | 🔥 Crioursa Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| ❄️ Prisma da Nevasca Eterna | Acessório | Todas | Épico | 63 | 55 | +88 ATK, +88 MATK, +102 DEF, +620 HP, +320 MP, -4% CRIT | 94000 | 🔥 Crioursa Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🪖 Elmo da Geada Perpétua | Cabeça | Todas | Lendário | 68 | 55 | +68 ATK, +68 MATK, +158 DEF, +840 HP, +260 MP, -5% CRIT | 162000 | 🔥 Crioursa Heroico Nv.80 (14% Lendário) |
| 🧊 Baluarte Glacial de Crioursa | Peitoral | Todas | Lendário | 68 | 55 | +72 ATK, +72 MATK, +212 DEF, +1240 HP, +280 MP, -5% CRIT | 168000 | 🔥 Crioursa Heroico Nv.80 (14% Lendário) |
| 🪖 Elmo Alado do Ciclone | Cabeça | Todas | Épico | 63 | 55 | +88 ATK, +88 MATK, +84 DEF, -140 HP, +240 MP, +21% CRIT, +0.55 VEL | 92000 | 🔥 Zefírion Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| ⚡ Grevas do Relâmpago de Zefírion | Botas | Todas | Épico | 63 | 55 | +58 ATK, +58 MATK, +74 DEF, -140 HP, +20% CRIT, +1.45 VEL | 94000 | 🔥 Zefírion Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🌀 Amuleto do Olho do Furacão | Acessório | Todas | Épico | 63 | 55 | +124 ATK, +124 MATK, +42 DEF, -160 HP, +280 MP, +24% CRIT, +0.65 VEL | 96000 | 🔥 Zefírion Heroico Nv.80 (42% Épico) · 🔥 Nulívoro Heroico Nv.100 (55% Épico) |
| 🦺 Couraça Etérea das Nuvens | Peitoral | Todas | Lendário | 68 | 55 | +118 ATK, +118 MATK, +118 DEF, -200 HP, +280 MP, +18% CRIT, +0.8 VEL | 164000 | 🔥 Zefírion Heroico Nv.80 (14% Lendário) |
| 🌪️ Asas Tempestuosas de Zefírion | Capa | Todas | Lendário | 68 | 55 | +128 ATK, +128 MATK, +78 DEF, -200 HP, +380 MP, +24% CRIT, +1.15 VEL | 168000 | 🔥 Zefírion Heroico Nv.80 (14% Lendário) |
| 🗡️ Montante da Fissura Heroica | Arma | Guerreiro | Lendário | 72 | 55 | +345 ATK, -24 DEF, +560 HP, +24% CRIT | 195000 | 🔥 Nulívoro Heroico Nv.100 (25% Lendário) |
| 🪄 Cajado do Vazio Heroico | Arma | Mago | Lendário | 72 | 55 | +360 MATK, -180 HP, +640 MP, +26% CRIT | 195000 | 🔥 Nulívoro Heroico Nv.100 (25% Lendário) |
| 🏹 Arco Prismático da Fissura | Arma | Arqueiro | Lendário | 72 | 55 | +340 ATK, -26 DEF, +34% CRIT, +1.15 VEL | 195000 | 🔥 Nulívoro Heroico Nv.100 (25% Lendário) |
| ⚔️ Garras do Eco Heroico | Arma | Assassino | Lendário | 72 | 55 | +350 ATK, -200 HP, +36% CRIT, +1.2 VEL | 195000 | 🔥 Nulívoro Heroico Nv.100 (25% Lendário) |
| ✨ Cetro da Aurora Fraturada | Arma | Curandeiro | Lendário | 72 | 55 | +352 MATK, +74 DEF, +620 HP, +660 MP, +14% CRIT, -0.2 VEL | 195000 | 🔥 Nulívoro Heroico Nv.100 (25% Lendário) |
