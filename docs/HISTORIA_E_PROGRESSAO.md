# Aethelgard — História Oficial, Progressão e Próximos Passos

> **Bússola narrativa e de progressão do projeto.**
> Este documento define a história principal (*A Fratura dos 5 Cristais*), a origem das criaturas elementais, a estrutura de objetivos por bioma e geral, o pós-jogo (*endgame* estilo Zelda + RPG) e o roadmap prático de implementação.

---

## 1. A História Oficial — *"A Fratura dos 5 Cristais"*

### A Origem do Mundo
Durante eras, o reino de **Aethelgard** viveu em harmonia sustentado pelo **Grande Cristal Elemental** — um artefato ancestral que equilibrava os cinco elementos da natureza: **Floresta, Fogo, Água, Gelo e Ar**.

Um cataclismo inexplicável — conhecido como **A Fratura** — partiu o Grande Cristal em **5 Núcleos Elementais**, lançando cada fragmento para um território distinto e rasgando o céu de Aethelgard.

### Por que os Monstros Existem (Animais Reais + Elementos)
Sem o controle do Cristal central, a energia elemental pura vazou dos Núcleos quebrados e inundou a fauna local. Animais comuns da natureza absorveram a essência descontrolada de cada região e se fundiram aos elementos — tornando-se **criaturas elementais selvagens e territorialistas**:
- Lobos da mata absorveram raízes e musgo luminescente → **Musgolobos**.
- Touros das montanhas vulcânicas foram cobertos por ferro fundido e lava → **Ignitauros**.
- E assim em todos os 5 territórios: **cada criatura nasce de um animal real transformado pela energia elemental daquele bioma**.

### O Chamado do Herói
O jogador desperta no **Bosque de Viridiana** como um jovem aventureiro (Guerreiro, Mago, Arqueiro, Assassino ou Curandeiro). Guiado pelos Guardiões de cada região, sua missão é **recuperar e purificar os 5 Núcleos Elementais (`0/5 → 5/5`)**, selar novamente o Grande Cristal no último bioma e enfrentar a entidade nascida da própria Fratura.

---

## 2. Estrutura de Objetivos (Por Mapa + Objetivo Geral)

### Objetivo por Mapa — Ciclo de 3 Atos em cada Bioma
Cada um dos 5 biomas conta uma história fechada ligada ao seu Núcleo Elemental:
1. **Ato 1 — Investigar o Desequilíbrio *(Missão Principal 1 ★)*:** conversar com o Guardião local para descobrir como a fauna e o ambiente foram afetados e enfrentar as primeiras ameaças.
2. **Ato 2 — Enfraquecer a Corrupção *(Missão Principal 2 ★)*:** derrotar as criaturas mais fortes da região e recuperar essências/relíquias (em monstros e baús) para expor o foco da corrupção.
3. **Ato 3 — Derrotar o Chefe Guardião Corrompido *(Boss do Bioma)*:** ao concluir os atos anteriores, o **Chefe Guardião** do bioma pode ser desafiado em seu altar/arena. Ao vencê-lo:
   - O herói obtém o **Núcleo Elemental** daquela região (marcando **`1/5` → `5/5`** no HUD e no Diário).
   - A passagem/portal para o próximo bioma é liberada (junto ao nível mínimo e selo de viagem).

### Objetivo Geral — Clímax da Campanha (`Nv. 45–55`)
- Ao reunir os **5 Núcleos Elementais (`5/5`)**, o selo do **Altar da Fratura** no 5º bioma (**Santuário das Nuvens — Ar**) é rompido (enquanto estiver abaixo de `5/5`, o chefe final permanece `🔒 SELADO`).
- Ali o jogador enfrenta o **Chefe Final**: **Nulívoro, o Eco da Fratura** *(Nv. 55)* — uma criatura prismática formada pela fissura que despedaçou o Grande Cristal, capaz de combinar ataques em área (*Colapso da Fratura*) e rajadas de 6–8 Orbes Prismáticos.

---

## 3. Mapa Completo dos 5 Biomas, Criaturas, Chefes e Núcleos

| # | Bioma & Mapa | Faixa de Nível | Criaturas Elementais *(Animal-Base)* | Chefe Guardião *(Boss)* | Núcleo Elemental | Status |
|---|---|---|---|---|---|---|
| **1** | **Floresta** — *Bosque de Viridiana* | **Nv. 1–10** | • **Musgolobo** *(Lobo · Nv. 1)*<br>• **Vesparco** *(Vespa · Nv. 5)*<br>• **Casco-Pedra** *(Tartaruga-Rinoceronte · Nv. 10)* | **Cervórion, o Cervo Ancião** *(Nv. 14 · HP 2.400 · Explosão de Raízes)* | 🌿 **Núcleo da Floresta** *(1/5)* | ✅ Implementado |
| **2** | **Fogo** — *Cratera Cinzenta* | **Nv. 15–20** | • **Cinzalamandra** *(Salamandra · Nv. 15)*<br>• **Escorpibrasa** *(Escorpião · Nv. 17)*<br>• **Ignitauro** *(Touro · Nv. 20)* | **Pirofênix** *(Nv. 24 · HP 6.800 · Chuva de Meteoros)* | 🔥 **Núcleo do Fogo** *(2/5)* | ✅ Implementado |
| **3** | **Água** — *Lagoa Abissal* | **Nv. 25–30** | • **Sapomares** *(Sapo-Golias · Nv. 25)*<br>• **Arraialuz** *(Arraia · Nv. 27)*<br>• **Caranguejálga** *(Caranguejo · Nv. 30)* | **Leviacral, o Polvo Abissal** *(Nv. 34 · HP 14.500 · Maremoto Abissal)* | 💧 **Núcleo da Água** *(3/5)* | ✅ Implementado |
| **4** | **Gelo** — *Pico Glacial* | **Nv. 35–40** | • **Rapogelo** *(Raposa · Nv. 35)*<br>• **Corujálgida** *(Coruja · Nv. 37)*<br>• **Mamutegelo** *(Mamute · Nv. 40)* | **Crioursa, a Matriarca Polar** *(Nv. 44 · HP 26.500 · Avalanche Glacial)* | ❄️ **Núcleo do Gelo** *(4/5)* | ✅ Implementado |
| **5** | **Ar** — *Santuário das Nuvens* | **Nv. 45–50** | • **Linxvento** *(Lince · Nv. 45)*<br>• **Falcãotrovão** *(Falcão · Nv. 47)*<br>• **Grifonuvem** *(Grifo · Nv. 50)* | **Zefírion, o Condorei Celeste** *(Nv. 52 · HP 42.000 · Tempestade de Relâmpagos)* + **Chefe Final: Nulívoro** *(Nv. 55 · HP 68.000 · Colapso da Fratura)* | 🌪️ **Núcleo do Ar** *(5/5)* | ✅ Implementado |

### Mecânicas Oficiais de Combate dos Chefes
- **Zonas de Perigo Telegrafadas (AoE):** a cada `5.5s` (`3.2s` na Fase 2), o chefe desenha um ou mais círculos vermelhos no chão isométrico carregando de `0% → 100%` com aviso `⚠️`. Sair da área a tempo evita o golpe (`ESQUIVOU!`); ficar dentro sofre `2.15× ATK` (e congelamento na *Avalanche Glacial* da *Crioursa*).
- **Fase 2 — Fúria (`≤ 50% HP`):** o chefe entra em fúria (`+35% ATK`, `+20%` velocidade, aura vermelha pulsante, barra do HUD em carmesim `💢 FASE 2 — FÚRIA`) e **invoca 2 lacaios** do bioma para pressionar o jogador.
- **Selo dos 5 Núcleos & Modo Desperto:** *Nulívoro* fica selado até o jogador possuir `5/5` Núcleos Elementais; no pós-jogo, ativar o **Modo Desperto** escala todos os Chefes Guardiões para **Nv. 55** (`HP ≥ 52.000`, `ATK ≥ 460`, `DEF ≥ 135`).

---

## 4. Pós-Jogo (*Endgame*) — Como o Jogo Continua após o Chefe Final

Seguindo a filosofia de **Zelda** combinada com RPG de progressão, **derrotar o Chefe Final NÃO termina nem trava o seu save**. O personagem recebe a insígnia permanente **`★ Guardião de Aethelgard`** (visível no Lobby e no HUD), mantém todos os seus itens, ouro e mapas, e desbloqueia **4 camadas permanentes de pós-jogo**:

### 4.1 Modo Desperto (*Heroico*) + Raridades **Épica** e **Lendária**
- Restaurar os 5 Cristais desperta ecos ancestrais nos altares de cada bioma.
- O jogador passa a poder desafiar os **5 Chefes Guardiões em versão Desperta (`Nv. 50+`)**, desbloqueando oficialmente as raridades **`Épico` (roxo)** e **`Lendário` (laranja)** — com efeitos passivos especiais por classe — sincronizadas automaticamente em [`docs/LOOT_E_RARIDADES.md`](./LOOT_E_RARIDADES.md).

### 4.2 A Fenda Infinita *(Torre / Arena Sem Fim)*
- No Altar da Fratura (5º bioma), abre-se um portal permanente para a **Fenda Infinita**: andares progressivos com ondas de monstros elementais, combinações de biomas e chefes escalando indefinidamente.
- Registra o **Recorde de Andar** por personagem e concede recompensas exclusivas de prestígio, ouro e equipamentos de alto nível.

### 4.3 Completude 100% *(estilo Zelda — Compendium & Segredos)*
- **Bestiário 100% Mestre (`Grau S` / 500 abates)** de todas as criaturas comuns e dos Chefes Guardiões (com bônus permanentes reais).
- **Missões Secundárias**, **baús secretos** e **relíquias/armas lendárias exclusivas de cada classe** escondidas pelos 5 biomas.

### 4.4 Rejogabilidade & Expansões Futuras
- A conta suporta **5 personagens independentes**, incentivando zerar e dominar outras classes (*Guerreiro, Mago, Arqueiro, Assassino, Curandeiro*).
- Arquitetura pronta para futuras expansões do teto de nível (`Nv. 50 → 70 → 100`) e novos elementos (*Sombra, Luz, Tempo*) preservando 100% dos saves existentes.

---

## 5. Roadmap de Próximos Passos (Ordem Prática de Execução)

Abaixo está o plano em etapas claras para irmos construindo e validando uma de cada vez:

- [x] **Fase 1 — Bioma 3: Água (*Lagoa Abissal*, Nv. 25–30)**
  - Novo mapa `28×28` temático aquático/bioluminescente (lagoas cristalinas, água rasa com redução de velocidade `-22%`, corais luminosos, ponte de coral, acampamento seguro, portal de retorno ao Fogo e portal do Gelo).
  - 3 monstros novos com pacotes `48×48` / `64×64` na **Variação B** (*Sapomares, Arraialuz, Caranguejálga*) + Bestiário atualizado.
  - 2 novos NPCs (*Guardiã Marina* + *Corália*, loja `Nv. 25–30`), 2 baús, 3 drops iniciais e 3 missões conectadas à história dos 5 Cristais.
- [x] **Fase 2 — Bioma 4: Gelo (*Pico Glacial*, Nv. 35–40)**
  - Mapa nevado/glacial `28×28` com piso de gelo escorregadio (`+18%` velocidade), 3 monstros *Variação B* (*Rapogelo, Corujálgida, Mamutegelo*), 2 NPCs (*Guardião Bjorn* + *Freya*, loja `Nv. 35–40`), baús, missões e portal para o Ar.
- [x] **Fase 3 — Bioma 5: Ar (*Santuário das Nuvens*, Nv. 45–50)**
  - Mapa celestial nas nuvens `28×28` com correntes de vento (`+24%` velocidade), 3 monstros *Variação B* (*Linxvento, Falcãotrovão, Grifonuvem*), 2 NPCs (*Oráculo Serafina* + *Aether*, loja `Nv. 45–50`), baús, missões e o **Altar da Fratura**.
- [x] **Fase 4 — Sistema de Núcleos Elementais (`0/5`) + Os 5 Chefes Guardiões + Chefe Final (*Nulívoro*)**
  - Rastreador visual dos **5 Núcleos Elementais** no HUD e revisão das Missões Principais dos 5 biomas + exigência de Núcleo Elemental nos portais.
  - Spritesheets exclusivos de **Chefes (`80×80`)**, barra de vida épica de Boss no topo da tela, aura no chão e conquista da estrela **`★ Guardião de Aethelgard`** ao derrotar o **Nulívoro**.
- [x] **Fase 5 — Pós-Jogo (*Endgame*): Modo Desperto + Raridades Épica & Lendária + Fenda Infinita**
  - Liberação das raridades **Épico** (10 itens) e **Lendário** (10 Relíquias) atualizando automaticamente `docs/LOOT_E_RARIDADES.md`, botão **`🔥 Modo Desperto`** no HUD (Chefes Nv. 50+) e **A Fenda Infinita (`rift_fenda`)** com ondas escalando, Chefes a cada 3 andares e recorde salvo (`bestRiftFloor`).
- [x] **Fase 6 — Polimento Final & Spritesheets Animados para Todos os 10 NPCs** *(Auth/Nuvem real mantido pronto no backlog para quando formos publicar com chaves GCP/Supabase)*
  - Spritesheets animados `48×48` (4 quadros) para todos os 10 NPCs (`scripts/generate-npc-sprites.py` + `src/engine/npcSpriteSheets.ts`).

---

## 6. Catálogo de Referência de Biomas, Expansões & Diretrizes de Design

Banco de ideias oficial para enriquecer os 5 biomas da campanha e orientar futuras expansões (*Atos pós-Nv. 50*, sub-áreas e andares da *Fenda Infinita*).

### 6.1 Biomas Naturais *(Clássicos e Reconhecíveis)*
Ideais para o início e meio da jornada, pois o jogador entende rápido os perigos de cada lugar:

| Mapa / Bioma | Visual e Obstáculos | Exemplos de Criaturas |
|---|---|---|
| **Floresta / Selva** | Árvores densas, cipós, rios, ruínas antigas. | Lobos, aranhas gigantes, ents (árvores vivas), fadas, goblins. |
| **Deserto / Cânion** | Dunas de areia, tempestades, pirâmides, oásis. | Escorpiões gigantes, múmias, serpentes, elementais de areia. |
| **Gelo / Tundra** | Neve profunda, piso escorregadio, cavernas de cristal. | Yetis, lobos-brancos, ursos polares, golens de gelo, pinguins guerreiros. |
| **Pântano / Mangue** | Água tóxica, neblina, raízes retorcidas, lama que reduz velocidade. | Sapos gigantes, hidras, crocodilos, zumbis, bruxas. |
| **Oceano / Ilhas** | Praias, navios naufragados, recifes de coral, fases subaquáticas. | Caranguejos gigantes, sereias, tubarões, kraken, piratas esqueletos. |
| **Montanha / Céu** | Penhascos, ventos fortes, nuvens sólidas, templos no topo. | Harpias, grifos, águias gigantes, dragões de vento, golens de pedra. |

### 6.2 Mapas Elementais e Fantásticos *(Avançados / Endgame / Expansões)*
Ótimos para áreas de nível alto (*endgame*), chefes principais e futuras expansões onde a temática foge do mundo real:

- **Vulcão / Terras de Fogo:** rios de lava, gêiseres, rochas vulcânicas. *Criaturas:* salamandras de fogo, cães infernais, fênix, demônios, golens de magma.
- **Caverna Subterrânea / Minas:** escuridão, cristais brilhantes, trilhos de trem. *Criaturas:* morcegos, vermes gigantes, trolls, gárgulas, espíritos da terra.
- **Floresta Mágica / Cogumelos:** plantas bioluminescentes, esporos no ar, cores vibrantes (roxo, rosa, ciano). *Criaturas:* homens-cogumelo, unicórnios, espíritos da floresta, slimes brilhantes.
- **Cemitério / Terras Sombrias:** névoa roxa, lápides, castelos assombrados, noite eterna. *Criaturas:* esqueletos, fantasmas, vampiros, necromantes, morcegos vampiros.
- **Ruínas Tecnológicas / Steampunk:** engrenagens, vapor, eletricidade, sucata metálica. *Criaturas:* robôs, autômatos, drones, ciborgues, elementais de raio.
- **Dimensão Etérea / Espaço:** gravidade baixa, portais, ilhas flutuantes no vazio. *Criaturas:* olhos flutuantes, alienígenas, cavaleiros astrais, sombras.

### 6.3 Diretrizes para Diferenciar Cada Mapa no Jogo
- **Mecânica exclusiva de ambiente:** fazer o **gelo** escorregar (inércia leve no movimento), o **pântano / água rasa** reduzir velocidade na lama, o **fogo** causar dano contínuo em fissuras/lava ativa, e o **céu/ar** oferecer correntes de vento / impulso extra de velocidade.
- **Paleta de cores bem distinta:** manter identidade visual imediata ao trocar de bioma (verde na floresta, vermelho/basalto no fogo, azul-turquesa/coral na água, azul-gelo/branco na tundra, dourado/celeste no ar, amarelo no deserto, roxo nas sombras).
- **Inimigos variantes por elemento:** reaproveitar silhuetas/estruturas base variando elemento, paleta e ataque (ex.: versões elementais de criaturas-chave em sub-áreas e na *Fenda Infinita*).

