# Aethelgard — Main Document

> **Fonte única de verdade do jogo.**
> Este documento consolida todas as funcionalidades, regras de negócio, mecânicas, controles e decisões arquiteturais atualmente implementadas e validadas no projeto.
> **Regra de manutenção:** toda nova funcionalidade ou ajuste validado deve ser registrado aqui imediatamente após a validação. Para taxas exatas de drop, raridades e catálogo completo de itens, consulte [`docs/LOOT_E_RARIDADES.md`](./LOOT_E_RARIDADES.md); para a história oficial (*A Fratura dos 5 Cristais*), os 5 biomas/chefes, pós-jogo e roadmap, consulte [`docs/HISTORIA_E_PROGRESSAO.md`](./HISTORIA_E_PROGRESSAO.md); para itens deixados como *"definir depois"*, consulte [`docs/BACKLOG_PENDENCIAS.md`](./BACKLOG_PENDENCIAS.md); para relatos e melhorias vindos de jogadores/testadores, consulte [`docs/FEEDBACK_TESTES.md`](./FEEDBACK_TESTES.md).

---

## 1. Visão Geral e Stack Tecnológica

- **Gênero:** RPG de Fantasia e Aventura 2D Isométrico em tempo real com arte Pixel Art.
- **Plataforma:** Web (roda diretamente no navegador).
- **Stack:** TypeScript + Vite + HTML5 Canvas 2D (`image-rendering: pixelated`, projeção isométrica 2:1 `64×32` com ordenação de profundidade `x + y`) + HUD/Modais em HTML/CSS + Áudio retrô procedural via WebAudio API.
- **Persistência:** Save híbrido com **nuvem em tempo real via Supabase** (`src/systems/cloud.ts` + PostgreSQL com RLS para perfis, 5 personagens privados por conta e Ranking Global) + cache/modo offline local em `localStorage` (`src/systems/accounts.ts`).
- **Deploy Online:** Cloudflare Workers Static Assets (`wrangler.jsonc` servindo `dist/` com `public/_headers`) integrado ao GitHub (`main`).
- **Arquitetura de Pastas (`src/`):**
  - `types/game.ts`: contratos e tipos TypeScript centrais.
  - `data/`: dados desacoplados da lógica (`classes.ts`, `attributes.ts`, `items.ts`, `monsters.ts`, `maps.ts`, `quests.ts`, `bestiary.ts`).
  - `engine/`: loop principal e combate (`gameEngine.ts`), projeção isométrica (`iso.ts`), gerador procedural de sprites pixel art (`sprites.ts`), registro modular de spritesheets externos com recolorização por equipamento (`spriteSheets.ts`), renderizador depth-sorted (`renderer.ts`) e sintetizador de efeitos sonoros (`audio.ts`).
  - `systems/`: cálculo de atributos derivados (`stats.ts`), cliente/sync em nuvem e Ranking Global (`cloud.ts`), sistema de contas/autenticação e 5 slots de personagens (`accounts.ts`) e persistência legada (`storage.ts`).
  - `ui/`: gerenciamento de telas, HUD, tooltips e modais (`uiManager.ts`).
  - `supabase/schema.sql`: schema PostgreSQL completo com políticas RLS (`profiles`, `characters`, `campaign_runs`, `rift_records`).
  - `scripts/sync-loot-doc.mjs`: sincronização automática de `docs/LOOT_E_RARIDADES.md` (plugada ao Vite dev/build).

---

## 2. Fluxo de Telas e Criação de Personagem

### 2.1 Conta (Login / Cadastro) e Lobby de 5 Personagens
- **Autenticação na Tela Inicial (`auth`):**
  - Permite **Entrar** ou **Criar Conta** usando **E-mail e Senha** (com hash `SHA-256` local), **Continuar com Google** ou **Continuar com Apple** *(camada em `src/systems/accounts.ts` rodando localmente em `localStorage` e preparada para plugar OAuth/nuvem real depois)*.
- **Lobby de Seleção de Personagens (`lobby`, tela cheia estilo WoW / MMORPG):**
  - Fundo vivo em 100% da tela renderizando o Bosque de Viridiana isométrico animado (fogueira, rio, vaga-lumes) atrás da interface.
  - Personagem selecionado em destaque gigante no centro com aura da classe e botão dourado **`▶ Entrar no Mundo`**; painel lateral direito com os **5 slots de personagens** (`MAX_CHARACTERS_PER_ACCOUNT = 5`), preview equipado, botão **Criar Novo Personagem**, **Excluir Personagem** (com confirmação) e **Sair da Conta**.
  - **Isolamento total:** **itens, mochila, ouro, equipamentos, atributos, baús, missões e bestiário NÃO são compartilhados entre personagens** — cada personagem tem seu próprio registro 100% independente vinculado à conta.
  - **Importação de save legado:** caso exista um personagem salvo na versão anterior (`aethelgard_rpg_save_v1`), exibe um banner no topo para importá-lo em 1 clique para a conta logada sem perda de dados.
  - No **Menu de Pausa (`Esc`)**, o jogador pode **Trocar de Personagem** (voltando ao Lobby) ou **Sair da Conta**.

### 2.2 Criação de Personagem (Tela Cheia 3 Zonas + Validação Obrigatória)
- **Layout MMORPG em tela cheia sobre o cenário vivo:** painel esquerdo com **Sexo** e **5 Classes**; **herói gigante animado no centro** com aura da classe; painel direito com **lore, barras visuais de atributos e as 4 habilidades (`W/A/S/D`)**; dock central inferior com o campo **Nome** e botão **`⚔️ Criar & Entrar`**.
- **Estado inicial:** já abre com **Guerreiro (Masculino)** selecionado e animado no palco central e o campo **Nome** em branco.
- **Regra de trava:** não é permitido iniciar o jogo (nem na UI nem na engine `startNewGame`) sem **Nome** válido (não vazio / não só espaços), **Sexo** e **Classe** selecionados. O botão de iniciar permanece bloqueado com aviso dinâmico até o preenchimento completo.

---

## 3. Classes Jogáveis e Habilidades

Todas as 5 classes possuem atributos base, crescimento por nível, arma inicial, silhueta/visual pixel art próprio (com variação Masculino/Feminino) e **4 habilidades ativas** vinculadas às teclas **`W` / `A` / `S` / `D`** (ou **`1` / `2` / `3` / `4`**):

| Classe | Papel | Ataque Básico | Habilidades (`W` · `A` · `S` · `D`) |
|---|---|---|---|
| **Guerreiro** | Tanque / Corpo a Corpo | Corpo a corpo | **W** Golpe Heroico · **A** Giro de Aço (AoE) · **S** Égide de Ferro (+DEF) · **D** Investida Sísmica (avanço + atordoamento 2s) |
| **Mago** | Dano Mágico / Área | Projétil arcano | **W** Seta Arcana · **A** Bola de Fogo (AoE) · **S** Nova Gélida (AoE + lentidão 4s) · **D** Escudo Arcano (+DEF e +25 MP) |
| **Arqueiro** | Distância / Precisão | Flecha | **W** Disparo Preciso (+35% Crítico) · **A** Chuva de Flechas (AoE) · **S** Passo do Vento (recuo + velocidade) · **D** Flecha Venenosa (dano contínuo 6s) |
| **Assassino** | Crítico / Furtividade | Corpo a corpo rápido | **W** Corte Duplo (+25% Crítico) · **A** Passo Sombrio (teleporte + golpe crítico) · **S** Manto de Fumaça (furtividade + crítico garantido) · **D** Lâmina Letal (+70% dano em alvos <50% HP) |
| **Curandeiro** | Cura / Luz Sagrada | Projétil sagrado | **W** Raio de Luz · **A** Cura Divina (cura instantânea) · **S** Bênção Solar (regeneração contínua + DEF) · **D** Julgamento Sagrado (pilar em área + cura 40% do dano) |

---

## 4. Controles e Interações

- **Movimentação:** Setas do teclado (`↑ ↓ ← →`) alinhadas aos eixos isométricos **ou** clique esquerdo no chão (com indicador visual).
- **Alvo e Interação (Mouse):** clique esquerdo contextual:
  - **Monstro:** seleciona, aproxima até o alcance e realiza auto-ataque em tempo real.
  - **NPC:** aproxima e abre diálogo / missões / loja / Respec (limpa seleção automaticamente ao fechar para não reabrir).
  - **Baú:** aproxima, abre com animação e concede ouro + itens.
  - **Drop no chão:** aproxima e recolhe item ou ouro.
- **Auto-Target e Coleta Rápida (`Espaço`):** avalia em conjunto os **monstros vivos** e **itens/ouro no chão** mais próximos (até `10.5` tiles) ordenados por distância e **alterna entre eles a cada aperto de `Espaço`**. Ao cair em um monstro, mira automaticamente e persegue/ataca; ao cair em um drop próximo (`<= 2.6` tiles) coleta instantaneamente ou caminha até ele.
- **Habilidades e Perseguição Automática:** `W` / `A` / `S` / `D` (ou `1` / `2` / `3` / `4`, ou clique nos ícones da barra inferior). Se a magia exigir alvo e nenhum estiver selecionado, adquire automaticamente o monstro vivo mais próximo; se estiver fora de alcance, o personagem aproxima-se e dispara a magia automaticamente ao entrar no raio. Em combate alvo-travado (especialmente classes corpo a corpo como Guerreiro e Assassino), o personagem **segue continuamente o monstro** e mantém os ataques básicos até o abate; **ao matar um monstro, se houver outro inimigo bem perto (`≤ 4.6` tiles corpo a corpo / `≤ 6.2` à distância), o foco alterna automaticamente para o próximo mais próximo** (mover pelas setas ou clicar no chão cancela manualmente).
- **Poções Rápidas, Troca de Atalho & Tooltips na Barra Inferior:** `Q` (ou `5`) usa a poção de Vida equipada; `E` (ou `6`) usa a poção de Mana equipada. Por padrão o jogo já prioriza a **poção mais forte usável** na mochila, e o jogador pode **trocar livremente qual poção fica nos atalhos `Q` / `E`** de duas formas: **clique direito** direto no botão `Q` ou `E` da barra inferior (indicado por `⇄` quando há mais de 1 tipo na bolsa) **ou** clicando na poção dentro da **Mochila (`I`)** e apertando **`⚡ Atalho [Q]` / `⚡ Atalho [E]`** (salvo por personagem, com ícone real da poção, borda por raridade e selo `Q`/`E` no slot). Passar o mouse sobre qualquer magia (`W/A/S/D`) ou poção (`Q/E`) exibe tooltip estilo WoW logo acima do botão.
- **Zoom da Câmera (sem alterar a HUD):** roda do mouse (scroll) sobre o mapa, teclas **`+` / `-`** (ou **`0`** para resetar) ou o controle compacto `− 1.0× +` no canto inferior direito (`0.75×` até `2.4×`, com picking de mouse 100% preciso e preferência salva).
- **Janelas e Menus:** `I` (Personagem & Mochila), `C` (Ficha & Atributos), `L` (Diário de Missões), `B` (Bestiário), `Esc` (Menu de Pausa / Salvar).

---

## 5. Combate em Tempo Real e IA dos Monstros

- **Combate:** dano físico (`ATK`) e mágico (`MATK`) mitigados por `DEF`, acertos críticos (`1.65×`), efeitos de status (veneno DoT, atordoamento, lentidão), escudos defensivos, furtividade (evita aggro e garante crítico no próximo ataque) e números flutuantes de dano/cura/XP/loot. No dano recebido pelo jogador, a `DEF` segue **curva percentual de armadura estilo MMORPG** (`DEF / (DEF + 45 + NvAtacante×5.5)`, teto `68%`) combinada com **multiplicador de diferença de nível** (`+9%/nível` quando o monstro é superior, até `+65%`; redução progressiva até `0.22×` contra bichos muito abaixo do seu nível).
- **Regeneração e Área Segura (Acampamento & Portais):** regeneração passiva de MP (acelerada + cura de HP perto da fogueira do acampamento). Tanto o **acampamento (`4.5` tiles)** quanto o entorno de **todos os Portais Elementais (`3.5` tiles com anel protetor no chão e selo `🛡️ Área Segura`)** são áreas seguras: monstros e chefes não dão aggro, não invadem a zona, não causam dano (incluindo projéteis, AoE e fissuras de fogo) e retornam ao ponto de origem (*leash*) se puxados muito longe.
- **Derrota do Jogador (`3s` caído) e Reset de Combate:** ao chegar a `0 HP`, o personagem permanece caído morto no local por **3 segundos** exibindo sua animação de morte (`death.png` em todas as 5 classes) e contagem regressiva (`💀 Revivendo em Xs`) enquanto monstros recuam e ficam impedidos de atacar ou causar dano. **Instantaneamente ao morrer, todos os monstros e chefes vivos no mapa restauram 100% do HP**, perdem efeitos ativos (veneno, lentidão, atordoamento), **Chefes saem da Fase 2 (Fúria), têm zonas AoE/projéteis cancelados e lacaios invocados removidos**, retornando ao ponto de spawn ao reviver no acampamento (sem perda de itens ou progresso).
- **IA e Respawn:** monstros vagueiam perto de seu ponto de spawn, perseguem ao entrar no raio de aggro ou receber dano, executam ataques próprios (corpo a corpo, projétil à distância ou impacto em área) e reaparecem após o tempo de respawn.
- **Chefes Guardiões e Chefe Final (Mecânica de Boss Real):** todos os 6 Bosses possuem nível acima da faixa do seu bioma (`Nv. 14 / 24 / 34 / 44 / 52` e `Nulívoro Nv. 55` no Normal), vida, ataque e defesa elevados, **ataques especiais em área telegrafados** no chão isométrico (círculos vermelhos carregando `0% → 100%` que podem ser esquivados saindo da zona — `ESQUIVOU!` — ou causam impacto pesado de `2.15× ATK`), **Fase 2 — Fúria (`≤ 50% HP`)** com `+35% ATK`, `+20%` velocidade, recarga reduzida (`3.2s`) e **invocação de 2 lacaios do bioma**, além de **selo de 5/5 Núcleos Elementais** no *Nulívoro* e escalonamento no **🔥 Modo Heroico** para **Chefes Nv. 80** e **Nulívoro Nv. 100**.

---

## 6. Progressão, Atributos (estilo WoW), Marcos Passivos e Respec

### 6.1 Ganho de Pontos por Nível e Level Cap
- **Nível Máximo (`MAX_PLAYER_LEVEL`):** **Nível 60** (constante central configurável para futuras expansões, acompanhando os Chefes Guardiões/Finais até Nv. 55 e Pós-Jogo).
- **Curva de XP Polinomial:** `90 + (nível - 1)×75 + (nível - 1)^2.35 × 8` (escala suavemente de `90 XP` no Nv. 1 até `~98.850 XP` no Nv. 55, mantendo ~10–18 abates por nível em todos os biomas); ao subir de nível, HP e MP são restaurados ao máximo.
- **Pontos de Atributo:**
  - Níveis comuns (`2, 3, 4, 6, 7...`): **`+1 ponto`**.
  - Marcos de 5 em 5 níveis (`5, 10, 15, 20...`): **`+10 pontos`**.
- **Selo no HUD:** exibe um selo dourado pulsante `+X` no botão `Ficha [C]` sempre que houver pontos não distribuídos.

### 6.2 As 5 Áreas Clássicas do WoW e Marcos Passivos (`5 / 10 / 15` pontos)

| Área | Ganho por Ponto | Marco 5 pts | Marco 10 pts | Marco 15 pts |
|---|---|---|---|---|
| **💪 Força** | `+2 ATK · +0.5 DEF` | Braço de Ferro (`+8% ATK`) | Impacto Esmagador (`+5% Crítico`) | Fúria Titânica (`+15% ATK`) |
| **🏃 Agilidade** | `+1.5 ATK · +1% Crítico · +0.04 Vel.` | Passos Ágeis (`+10% Vel. Ataque`) | Olho de Falcão (`+6% Crítico`) | Dança das Lâminas (`+18% Vel. Ataque`) |
| **🧠 Intelecto** | `+2.5 MATK · +10 MP · +0.4% Crítico` | Mente Lúcida (`-12% custo mana`) | Maestria Arcana (`+10% MATK`) | Fonte Infinita (`-22% mana e +15% MATK`) |
| **❤️ Vigor** | `+14 HP · +0.8 DEF` | Sangue Robusto (`+10% HP Máx`) | Pele de Rocha (`+6 DEF`) | Fortaleza Viva (`+20% HP Máx`) |
| **✨ Espírito** | `+8 MP · +1 MATK · +0.35 HP/s · +0.45 MP/s` | Sopro Vital (`+30% regen`) | Sintonia Elemental (`-10% recarga`) | Aura Transcendente (`-18% recarga e +50% regen`) |

*(Chance crítica máxima limitada a `85%`; cooldown mínimo de ataque básico `0.35s`.)*

### 6.3 Interface Fluida de Distribuição (`C`) e Reset (*Respec*)
- **Layout lado a lado sem rolagem:** exibe *Avatar & Poder* (em telas largas) | *Atributos* | *Combate ao vivo*.
- **Simulação antes de confirmar:** seletor de passo (`+1`, `+5`, `Máx.`), botões **`-` / `+`**, destaque verde imediato com `(+delta)` nos atributos de combate afetados, alerta de novos marcos passivos desbloqueados na prévia, tooltip detalhado no `?` e botões **Limpar** e **Confirmar**.
- **Respec no Ancião Eldrin:** devolve todos os pontos distribuídos por um custo progressivo de farm: `min(1500, 150 + nível×30 + resets×100)` Ouro.

---

## 7. Inventário estilo WoW (Paper-Doll), Aparência Dinâmica e Mochila

### 7.1 Paper-Doll e Mudança Visual Real
- **6 slots de equipamento** ao redor do avatar pixel art animado: **Cabeça (`helm`)**, **Peito (`armor`)**, **Botas (`boots`)**, **Arma (`weapon`)**, **Capa (`cloak`)** e **Acessório/Anel (`accessory`)**.
- **Aparência dinâmica, spritesheets 2D pixel art (5 classes) e sexo:** todas as 5 classes utilizam pacotes modulares de spritesheets `112×96` (9 folhas / 87 quadros cada: `idle`, `walk`, `run`, `attack1/2/3`, `block`, `hurt`, `death`) com animações exclusivas (espada no Guerreiro, cajado/orbe no Mago, arco/flecha no Arqueiro, adagas duplas no Assassino e cetro solar + auréola no Curandeiro), camada de cabelo feminino pixel art quando **Feminino** está selecionado, e recolorização pixel a pixel em tempo real dos **6 slots de equipamento** no Paper-Doll, Lobby, Criação de Personagem, HUD e mapa isométrico. Ao equipar ou remover itens, **HP e MP atuais são ajustados imediatamente** para respeitar os novos limites máximos.
- **Progressão escalável de equipamentos do Nível 1 ao 50 (de 5 em 5 níveis):**
  - **11 faixas de nível (`Nv. 1, 5, 10, 15, 20, 25, 30, 35, 40, 45 e 50`)**, acompanhando a temática dos 5 biomas (*Floresta 1–10 → Fogo 15–20 → Água 25–30 → Gelo 35–40 → Ar/Celestial 45–50*).
  - Cada faixa possui equipamentos nas **3 raridades atuais (Comum, Incomum e Raro)** para **todas as 5 classes** (armas dedicadas: Espadas, Cajados, Arcos, Adagas e Cetros) e todos os **5 slots universais** (Cabeça, Peito, Capa, Botas e Acessório) — totalizando **330 equipamentos + 5 poções**.
  - **Preços proporcionais à raridade e nível:** `Incomum ≈ 2.6×` e `Raro ≈ 6.5×` o preço do Comum, escalando exponencialmente até o Nível 50 para recompensar o farm.
  - Armas respeitam restrição de classe (`allowedClasses`), exibindo **`Classe: X`** no tooltip (em vermelho se incompatível) e bloqueando equipar armas de outra classe; o *Baú de Carvalho Musgoso* entrega automaticamente a arma Incomum da classe do jogador.

### 7.2 Grade da Mochila, Tooltips e Comparação Lado a Lado
- **Grade compacta:** slots fixos de `44×44 px` com bordas coloridas por raridade (Cinza = Comum, Verde = Incomum, Azul = Raro), contador de quantidade e barra de rolagem interna.
- **Ações rápidas & Auto-Equipar:** clique simples seleciona; **clique direito** ou **clique duplo** equipa, usa ou desequipa imediatamente. O botão compacto **`⚡ Melhores (N)`** no cabeçalho da Mochila avalia todos os 6 slots, respeitando nível mínimo e classe, e equipa em 1 clique todos os melhores equipamentos disponíveis na bolsa (trocando os antigos de volta para a mochila mesmo se ela estiver cheia).
- **Tooltip flutuante ao passar o cursor:** exibe nome, raridade, categoria, **Nível do Item**, atributos em verde, descrição, **Requer Nível X** (bloqueado em vermelho se o herói não atingir o nível), regra de empilhamento e valor em ouro.
- **Comparação automática lado a lado:** ao passar o mouse em um equipamento da mochila que já possui equivalente equipado no mesmo slot, exibe dois cards lado a lado (**Na Mochila — Desequipado** com a seção *"Se equipar:"* em verde/vermelho + **Equipado Atualmente**).

### 7.3 Capacidade, Expansão e Regras de Empilhamento
- **Capacidade gratuita:** **40 slots**.
- **Expansão com Ouro (`+10` slots por compra, até `100` slots):**
  - `40 → 50`: **250 Ouro** · `50 → 60`: **450 Ouro** · `60 → 70`: **700 Ouro** · `70 → 80`: **1.000 Ouro** · `80 → 90`: **1.350 Ouro** · `90 → 100`: **1.750 Ouro**.
  - Na Mochila (`I`), o botão limpo **`+10`** abre um **modal de confirmação** exibindo capacidade (`atual → nova`), preço, saldo atual e saldo após a compra (também disponível na loja da Lyra).
- **Empilhamento:**
  - **Itens acumuláveis** (`stackable: true`, ex.: poções): até **`999×` por slot** (novas unidades abrem novo slot automaticamente e pilhas antigas são mescladas ao carregar).
  - **Equipamentos:** sempre **1 por slot**.
  - **Ouro (Dinheiro):** **sem limite** de acúmulo e sempre coletável mesmo com a mochila cheia.
- **Proteção contra perda de itens:** quando a mochila está cheia, novos drops permanecem no chão, compras são bloqueadas sem descontar ouro, desequipar é bloqueado com aviso e recompensas excedentes de baús/missões caem no chão aos pés do herói.

---

## 8. Mundo, Biomas, Portais, NPCs e Monstros

- **Mapas Disponíveis (28×28 tiles cada) & Transição via Portais Elementais:**
  1. **Bosque de Viridiana (`forest_viridiana` — Bioma: Floresta Elemental, Nv. 1–10):**
     - Acampamento seguro com fogueira, rio com ponte de madeira, trilhas, floresta densa, ruínas ao norte e **Portal da Cratera Cinzenta** a leste.
     - **NPCs:** **Ancião Eldrin** (missões da floresta + Respec) e **Lyra** (loja regional Floresta `Nv. 1–10` + venda/venda em massa + missão).
     - **Monstros:** **Musgolobo** (Nv. 1), **Vesparco** (Nv. 5 — projéteis à distância) e **Casco-Pedra** (Nv. 10 — colosso pesado em área).
     - **Baús e Drops:** 2 baús (*Baú de Carvalho Musgoso* e *Baú Rúnico da Clareira*) e 3 drops fixos iniciais.
  2. **Cratera Cinzenta (`fire_cratera` — Bioma: Fogo Elemental, Nv. 15–20):**
     - Solo vulcânico de basalto com fissuras incandescentes, rio de lava animado com ponte de basalto, acampamento seguro de obsidiana com braseiro, ruínas de forja antiga, árvores calcinadas, obeliscos de obsidiana, brasas flutuantes e **Portal de Retorno gratuito** ao Bosque de Viridiana (oeste) + Portal selado da Lagoa Abissal (leste).
     - **Requisitos do Portal (Floresta → Fogo):** **Nível mínimo `15`** + **todas as Missões Principais (`★`) da Floresta concluídas** + **`5.000 Ouro`** pagos **uma única vez por personagem** para **Liberar Área** (nas idas e voltas seguintes o botão vira **`Viajar`**, livre e gratuito).
     - **NPCs:** **Ferreiro Vulcano** (*Mestre da Forja Cinzenta* — 2 missões de Fogo + Respec) e **Kaelith** (*Mercadora de Obsidiana* — loja regional Fogo `Nv. 15–20` com equipamentos de *Brasa* e *Obsidiana* + *Frasco Vital Supremo* + venda/venda em massa + missão).
     - **Monstros de Fogo (alinhados às faixas Nv. 15 / 17 / 20):** **Cinzalamandra** (Nv. 15 — salamandra de magma corpo a corpo veloz), **Escorpibrasa** (Nv. 17 — escorpião de obsidiana que dispara bolas de fogo à distância) e **Ignitauro** (Nv. 20 — titã da fornalha com impacto flamejante em área e drops Raros Nv. 20 de todas as classes).
     - **Baús e Drops:** 2 baús vulcânicos (*Baú de Basalto Incandescente* e *Arca Rúnica de Obsidiana*) e 3 drops iniciais.
- **Roadmap de Biomas:** Floresta *(Disponível)* · Fogo *(Disponível — Nv. 15 • 5.000 Ouro)* · Água *(Em breve)* · Gelo *(Em breve)* · Ar *(Em breve)*.
- **Loja Regional estilo WoW (Lyra e Kaelith):** janela única em abas — **`🛒 Comprar`** *(padrão, ou **`📜 Missão`** se houver entrega pronta `?`; filtros por Categoria, Raridade e toggle **`✓ Apenas usáveis`**)*, **`💰 Vender`** *(unitário, pilha inteira e venda em massa por raridade com confirmação)* e **`📜 Missão`**. Detalhes completos de drops e preços mantidos automaticamente em [`docs/LOOT_E_RARIDADES.md`](./LOOT_E_RARIDADES.md).

---

## 9. Sistema de Missões (`L`) e Rastreador Recolhível

- **Diário de Missões (`L` ou botão `📋 Missões [L]`):** organiza todas as missões em 3 abas com contadores: **Em Execução**, **Para Fazer** e **Concluídas**.
- **Rastreador no HUD:**
  - Exibe **apenas** missões *Em Execução* e *Para Fazer* (missões concluídas nunca aparecem na tela principal; se não houver pendências, o bloco some).
  - Inicia **recolhido** em uma pílula compacta com botão de **Expandir / Encolher (`▾` / `▸`)** para manter a tela limpa.
- **Marcadores nos NPCs:** exibem dinamicamente **`!`** (amarelo = missão disponível) e **`?`** (verde = missão pronta para entrega).
- **Missões Implementadas (classificadas em `★ Principal` obrigatória para o próximo portal e `Secundária` opcional):**
  - *Bosque de Viridiana (Floresta):*
    1. **★ Purificação do Bosque** *(Principal · Ancião Eldrin)*: 5 criaturas + 1 baú → `120 XP · 120 Ouro · Anel de Esporo Cristalino`.
    2. **★ A Queda do Colosso** *(Principal · Ancião Eldrin)*: 3 Casco-Pedras → `260 XP · 250 Ouro · Elixir Rubi ×2`.
    3. **Encomenda de Esporos** *(Secundária · Lyra)*: 4 Vesparcos + 2 baús → `220 XP · 200 Ouro · Poção de Mana Menor ×5`.
  - *Cratera Cinzenta (Fogo):*
    4. **★ Batismo nas Cinzas** *(Principal · Ferreiro Vulcano)*: 6 criaturas de fogo + 1 baú vulcânico → `650 XP · 600 Ouro · Frasco Vital Supremo ×3`.
    5. **★ Domando o Ignitauro** *(Principal · Ferreiro Vulcano)*: 3 Ignitauros → `1.100 XP · 1.200 Ouro · Amuleto Relíquia de Obsidiana`.
    6. **Ferrões de Magma** *(Secundária · Kaelith)*: 5 Escorpibrasas + 2 baús da Cratera → `850 XP · 900 Ouro · Elixir Safira Arcano ×5`.

---

## 10. Bestiário de Aethelgard (`B`)

Sistema de enciclopédia e maestria de criaturas inspirado no melhor de **Tibia** (*Bestiary* por cotas de abate), **Black Desert Online** (*Knowledge C → S* com bônus reais de dano, defesa e taxa de drop) e **World of Warcraft** (*Codex / Conquistas / Títulos*):

- **Acesso:** atalho **`B`** ou botão **`📖 Bestiário [B]`** no HUD superior direito.
- **Descoberta Progressiva:**
  - **Desconhecida (`seen: false`):** aparece como silhueta sombreada (`???`) com indicação do bioma.
  - **Avistada (`seen: true`, `0` abates):** registrada automaticamente ao chegar perto (`≤ 7.5` tiles) ou selecionar a criatura no mapa; libera sprite pixel art, nome, título e descrição.
  - **Estudada (`≥ 1` abate):** libera atributos da criatura (`HP`, `ATK`, `DEF`, estilo, `XP`, ouro) e os itens dropados (com taxas `%` ocultas até o Nível 1).
- **Os 5 Níveis de Bestiário (`10` · `50` · `100` · `250` · `500` abates):**

| Nível | Grau | Abates | Bônus Permanente vs. a Espécie | Recompensa Única ao Atingir |
|---|---|---:|---|---|
| **Nv. 1** | Bronze (`C`) | **10** | `+5%` dano vs. espécie · Revela taxas de drop (`%`) | `+80 XP · +60 Ouro` |
| **Nv. 2** | Prata (`B`) | **50** | `-8%` dano recebido · `+10%` Ouro da espécie | `+220 XP · +160 Ouro · +1 Pt Atributo` |
| **Nv. 3** | Ouro (`A`) | **100** | `+12%` dano vs. espécie · `+15%` chance de drop | `+450 XP · +350 Ouro · +1 Pt Atributo` |
| **Nv. 4** | Platina (`A+`) | **250** | `+18%` dano · `-15%` dano recebido · `+25%` XP | `+900 XP · +700 Ouro · +2 Pts Atributo` |
| **Nv. 5** | Mestre (`S`) | **500** | `+25%` dano · `-20%` dano recebido · `+30%` drop · Título Mestre | `+2.000 XP · +1.500 Ouro · +3 Pts Atributo` |

*(Todos os bônus de dano, redução de dano, ouro, XP e chance de drop são aplicados em tempo real no combate e no sorteio de loot da respectiva espécie.)*

---

## 11. Persistência e Automação de Documentos

- **Save Local por Conta e Personagem (`aethelgard_accounts_v2` + `aethelgard_session_v2`):** cada conta armazena até **5 personagens independentes** (`CharacterRecord`), cada um com seus próprios dados isolados (nome, sexo, classe, nível, XP, ouro, posição, HP/MP, atributos, pontos livres, contador de Respec, inventário normalizado em pilhas de até `99×`, capacidade da mochila, equipamentos, baús abertos, drops iniciais coletados, progresso de missões, progresso do Bestiário e bônus únicos aplicados). Itens e ouro nunca são compartilhados entre personagens.
- **Auto-save:** dispara a cada 30 segundos e em eventos importantes (subir de nível, equipar, comprar/vender, aceitar/concluir missão, abrir baú, distribuir/resetar pontos, expandir mochila).
- **Documentação Viva:**
  - `docs/LOOT_E_RARIDADES.md`: regenerado automaticamente pelo Vite (`vite.config.ts`) e via `npm run docs:loot` / `npm run build`.
  - `docs/HISTORIA_E_PROGRESSAO.md`: narrativa oficial (*A Fratura dos 5 Cristais*), mapa dos 5 biomas/chefes, pós-jogo (*endgame*) e roadmap de fases.
  - `docs/MAIN_DOCUMENT.md`: atualizado a cada nova funcionalidade validada conforme regra em `.agents/AGENTS.md`.

---

## 12. Registro de Funcionalidades Validadas

- **v0.1 — Base do RPG Isométrico:** Engine isométrica 2D pixel art, Menu Principal, Criação de Personagem, 5 classes com 4 habilidades (`W/A/S/D`), mapa Bosque de Viridiana (2 NPCs, 2 baús, 3 drops, 3 monstros), combate em tempo real, loja, áudio WebAudio e save local.
- **v0.2 — Correção de Diálogo NPC:** Limpeza de seleção ao interagir/fechar NPC para evitar reabertura imediata do modal.
- **v0.3 — Inventário estilo WoW & Visual Dinâmico:** Paper-Doll animado com 6 slots que alteram visualmente o sprite do herói, grade compacta `44×44 px`, tooltip flutuante com Nível do Item/Nível Mínimo e comparação lado a lado (*Na Mochila* vs *Equipado Atualmente*).
- **v0.4 — Qualidade de Vida & Doc Automática de Loot:** Coleta de drops no chão via tecla `Espaço` e geração automática de `docs/LOOT_E_RARIDADES.md`.
- **v0.5 — Atributos estilo WoW, Marcos Passivos & Respec:** Ganho de `+1 pt/nível` e `+10 pts` nos marcos 5/10/15, 5 áreas clássicas com 15 passivas, interface fluida lado a lado com prévia ao vivo (`+`/`-`, `Limpar`, `Confirmar`) e Respec progressivo no Ancião Eldrin.
- **v0.6 — Validação de Criação, Mochila 40 Slots & Pilhas 99×:** Campos obrigatórios na criação de personagem, limite gratuito de 40 slots com expansão `+10` via modal de confirmação (até 100 slots), pilhas até `99×` para itens acumuláveis, `1×` para equipamentos e ouro ilimitado.
- **v0.7 — Diário de Missões (`L`) & Rastreador Recolhível:** Arquitetura multi-missões com 3 missões no bosque, Diário com abas (*Em Execução / Para Fazer / Concluídas*) e rastreador recolhível no HUD ocultando concluídas.
- **v0.8 — Bestiário de Aethelgard (`B`):** Livro de criaturas com descoberta automática por proximidade (silhueta `???` → avistada → estudada), 5 níveis de maestria (`10 / 50 / 100 / 250 / 500` abates), bônus reais em combate/drop/XP/ouro por espécie e recompensas únicas ao atingir cada marco.
- **v0.9 — Loja em Abas (estilo WoW / MU Online):** Janela única na mercadora Lyra com seletor no topo (**Comprar** padrão, **Vender** unitário/pilha inteira e **Missão**), grade compacta em 2 colunas e tooltip flutuante com comparação direta contra o item equipado.
- **v0.10 — Filtro Visual e Venda em Massa por Raridade:** Na aba *Vender* da Lyra, filtros por raridade (**Todos**, **Comuns**, **Incomuns**, **Raros**) filtram a grade abaixo para você inspecionar os itens antes de decidir, exibindo o botão contextual **Vender Todos [Raridade]** (com modal de confirmação, preservando poções e itens equipados).
- **v0.11 — Progressão Completa de Armas por Classe (15 Armas):** Todas as 5 classes agora possuem armas próprias nos 3 níveis (**Comum**, **Incomum** e **Raro**) com restrição de classe, efeitos visuais exclusivos por arquétipo, drops distribuídos nos monstros, arma Incomum adaptada à classe no baú das ruínas, filtro **Minha Classe / Todos** na aba Comprar da Lyra e `LOOT_E_RARIDADES.md` sincronizado automaticamente.
- **v0.12 — Teto Nível 50, Catálogo Nv. 1 → 50 (de 5 em 5) e Loja Completa por Raridade:** Definido `MAX_PLAYER_LEVEL = 50`, criadas as 11 faixas de equipamentos (`Nv. 1, 5, 10 ... 50`) em Comum/Incomum/Raro para todas as classes e slots com preços proporcionais à raridade e nível, filtros de Faixa/Raridade/Classe na loja da Lyra (abrindo na faixa do nível do herói), drops da floresta vinculados às faixas `Nv. 1 / 5 / 10` e `LOOT_E_RARIDADES.md` atualizado com a tabela de preços por faixa.
- **v0.13 — Contas (E-mail / Google / Apple) e Lobby de 5 Personagens Isolados:** Novo fluxo inicial com Login/Cadastro via E-mail e Senha, Google ou Apple; Lobby de Seleção de até 5 personagens por conta (todos iguais ou diferentes) com preview equipado, exclusão com confirmação, troca de personagem no menu de pausa, importação de save legado em 1 clique e isolamento total de itens, ouro e progresso entre personagens.
- **v0.14 — Lobby e Criação de Personagem em Tela Cheia estilo WoW/MMORPG:** Cenário vivo animado do Bosque de Viridiana ocupando 100% da tela atrás das telas de Login, Seleção de Personagens (herói gigante central + painel lateral direito dos 5 slots + botão Entrar no Mundo) e Criação de Personagem (3 zonas: Sexo/Classes à esquerda, herói gigante com aura e dock de Nome ao centro, barras de atributos e magias à direita).
- **v0.15 — Zoom Suave de Câmera no Mapa (HUD intacta):** Zoom apenas no canvas isométrico (`0.75×` até `2.4×`) via scroll do mouse, teclas `+`/`-`/`0` ou controle compacto no canto inferior direito, preservando nitidez pixel art, precisão dos cliques de alvo e mantendo toda a HUD no tamanho original.
- **v0.16 — Auto-Target Alternado no `Espaço` e Perseguição Contínua em Combate:** `Espaço` agora alterna por proximidade entre monstros vivos e drops no chão (mirando/perseguindo monstros e coletando drops próximos), e classes/magias de curto alcance (Guerreiro, Assassino e demais) agora perseguem continuamente o alvo selecionado, disparam magias enfileiradas ao alcançar o raio e mantêm ataques básicos ininterruptos até abater o inimigo.
- **v0.17 — Loja Regional estilo WoW (Bioma Floresta Nv. 1–10) & Filtros por Categoria:** Removida a barra extensa de 12 botões de nível na Lyra; loja reorganizada no padrão MMORPG por bioma (Poções + equipamentos `Nv. 1 / 5 / 10` agrupados em seções limpas com rolagem isolada sem recorte), filtros por **Categoria** (`Todos · Poções · Armas · Armaduras · Acessórios`), **Raridade** e toggle **`✓ Apenas usáveis`** (classe e nível atual), além de correção de concordância em português nos nomes de itens (`Couraça Reforçada`, `Capa Reforçada`, `Botas Reforçadas`, `Espada Reforçada`, `Adagas Reforçadas`).
- **v0.18 — Assentamento Visual no Chão e Sombras de Contato (2 Camadas):** Corrigido o deslocamento vertical de sprites que criava espaço vazio abaixo dos pés (herói, NPCs, monstros terrestres, baús, fogueira e previews de Lobby/Paper-Doll/Bestiário), removida a oscilação vertical quando parado (*idle*) e adicionada sombra de contato isométrica em 2 camadas diretamente sob as solas (mantendo o voo suave apenas para criaturas aladas como o *Vesparco*).
- **v0.19 — Segundo Bioma (Fogo — Cratera Cinzenta) & Transição via Portal Elemental:** Novo mapa vulcânico 28×28 com tiles de basalto/cinzas, fissuras de magma, rio de lava animado, ponte de basalto, acampamento seguro de obsidiana com braseiro, árvores calcinadas, obeliscos de obsidiana e brasas flutuantes; sistema completo de portais entre mapas exigindo **Nível 15 + 5.000 Ouro** (desbloqueio permanente por personagem, com retorno gratuito à Floresta); 3 novas criaturas elementais (*Cinzalamandra* Nv. 15, *Escorpibrasa* Nv. 17 e *Ignitauro* Nv. 20) integradas ao Bestiário; 2 novos NPCs (*Ferreiro Vulcano* com 2 missões + Respec e *Kaelith* com loja regional `Nv. 15–20` + missão); 2 baús vulcânicos, 3 drops iniciais e persistência multi-mapa completa (com `LOOT_E_RARIDADES.md` sincronizado automaticamente para ambos os biomas).
- **v0.20 — Despawn Automático de Drops no Chão (`45s` / `1m30s` Raros+):** Drops de monstros no chão agora desaparecem automaticamente em ordem cronológica (os mais antigos primeiro), piscando nos últimos **10 segundos** como aviso visual: **`45 segundos`** para ouro, Comuns e Incomuns, e **`90 segundos` (1m30s)** para itens **Raros e acima**, com limite de segurança de até **45 drops expiradores simultâneos**. **Drops excedentes de baús, recompensas de missões e drops fixos iniciais nunca expiram.**
- **v0.21 — Missões Principais vs. Secundárias, Trava no Portal & Backlog de Pendências:** Missões agora possuem classificação **`★ Principal`** (`kind: 'main'`) e **`Secundária`** (`kind: 'side'`) exibida nos diálogos, Diário (`L`) e Rastreador; atravessar para o próximo bioma pelo Portal Elemental agora exige também a conclusão de todas as **Missões Principais** do bioma atual (listando exatamente quais faltam caso alguma esteja pendente). Criado o documento permanente [`docs/BACKLOG_PENDENCIAS.md`](./BACKLOG_PENDENCIAS.md) com regra automática em `.agents/AGENTS.md` para registrar e lembrar todas as decisões marcadas para definir depois.
- **v0.22 — Sistema Modular de Spritesheets 2D Pixel Art (Guerreiro / Knight) com Equipamentos Dinâmicos:** Criado o registro configurável `CLASS_SPRITE_SHEETS` (`src/engine/spriteSheets.ts`) e integrado o pacote `FREE_Knight 2D Pixel Art v1.2` (`public/assets/sprites/warrior/knight/`, arquivo original salvo em `assets_raw/`) na classe **Guerreiro** com animações reais (*Idle 14 frames*, *Run 8 frames*, *Attack 8 frames* e *Hurt*) no mapa, Lobby, Criação de Personagem, HUD e Paper-Doll — preservando a **alteração visual dinâmica de todos os 6 slots de equipamento** (recolorização pixel-a-pixel com rampa de sombreamento para Elmo, Peitoral/Escudo, Botas, Capa/Pluma e Arma/Corte + aura rúnica flutuante para Acessórios) e pronto para trocar ou adicionar packs nas demais classes em um único ponto de configuração.
- **v0.23 — Estado de Morte de 3 Segundos + Pacote Completo de Animações do Guerreiro:** Ao chegar a `0 HP`, o personagem agora permanece morto no chão por **3 segundos** com contagem regressiva (`💀 Revivendo em Xs`) e animação completa de queda (`death.png` — 15 quadros no Guerreiro) antes de reviver no acampamento; ativados também **`ATTACK 2` (9 quadros)**, **`ATTACK 3` (11 quadros)** em combo alternado nos ataques básicos e habilidades (*Golpe Heroico*, *Giro de Aço*, *Investida Sísmica*) e **`BLOCK` (6 quadros)** ao ativar *Égide de Ferro* (`S`).
- **v0.24 — Pacotes de Sprites 2D Pixel Art para Todas as 5 Classes (Modelo Base Knight):** Criados e organizados na mesma estrutura (`public/assets/sprites/<classe>/<pacote>/`, `112×96` por quadro, 9 folhas / 87 quadros cada) os pacotes completos de **Mago (`mage/arcanist`)**, **Arqueiro (`archer/ranger`)**, **Assassino (`assassin/shadow`)** e **Curandeiro (`healer/cleric`)** seguindo exatamente a proporção, fluidez de animações (*Idle, Walk, Run, Attack 1/2/3, Block, Hurt, Death*) e linguagem visual do Guerreiro (`warrior/knight`), gerados de forma reproduzível via `scripts/generate-class-sprites.py` e todos integrados ao registro modular `CLASS_SPRITE_SHEETS` com recolorização dinâmica em tempo real nos 6 slots de equipamento.
- **v0.25 — Animações Exclusivas por Classe & Auditoria Completa de Sprites (Mago, Curandeiro, Arqueiro e Assassino):** Revisadas todas as 9 animações (`idle`, `walk`, `run`, `attack1/2/3`, `block`, `hurt`, `death`) das 4 classes derivadas em `scripts/generate-class-sprites.py` (com cache-busting `?v=3` em `spriteSheets.ts`):
  - **Arqueiro:** `attack1/2/3` redesenhados com arco erguido, corda tensionada, flecha encaixada e disparo energético.
  - **Mago:** `attack1/2/3` redesenhados com cajado arcano estendido, runas de carga e explosão de orbe ciano/violeta.
  - **Curandeiro:** `attack1/2/3` redesenhados com Cetro Solar erguido e feixe dourado radiante.
  - **Assassino:** `attack1/2/3` redesenhados com estocada e cortes cruzados em **X** de adagas duplas (com faíscas carmesim/violeta no `attack3`), sem giro de espada longa.
  - **`block`, `hurt`, `death` e `run`:** removidos 100% dos resquícios de espada, borda de escudo, faíscas de bloqueio metálico, pluma do cavaleiro e pixels isolados de poeira/ponta; `block` agora exibe um arco de barreira mágica/defensiva na cor de cada classe.
- **v0.26 — Visual Feminino com Cabelo Pixel Art em Todas as 5 Classes & Novo Visual de Cabeça do Curandeiro:** Adicionada sobreposição pixel-art animada para personagens **Femininos** em `src/engine/spriteSheets.ts` (rabo de cavalo com laço na cor da classe, franja delicada acima dos olhos, mecha lateral e leve rubor na bochecha — refletindo instantaneamente na Criação de Personagem, Lobby, Mapa Isométrico, HUD, Paper-Doll e Ficha), e redesenhada a cabeça do **Curandeiro (`healer/cleric`)** trocando o capuz branco volumoso por **cabelo castanho-dourado limpo + diadema dourada com gema + auréola sagrada flutuante** (`?v=4`).
- **v0.27 — Botão "⚡ Melhores" no Inventário:** Adicionado no cabeçalho da Mochila (`I`) o botão compacto **`⚡ Melhores (N)`** que analisa todos os 6 slots de equipamento (`Arma`, `Cabeça`, `Peito`, `Botas`, `Capa`, `Acessório`), verifica nível mínimo (`requiredLevel <= player.level`) e restrição de classe, calcula o melhor equipamento disponível na bolsa ponderado para a classe (físico vs mágico, atributos, nível do item e raridade) e equipa todos os upgrades em 1 clique — trocando os antigos de volta para a mochila mesmo se ela estiver cheia e ajustando HP/MP máximos e o visual do herói na hora.
- **v0.28 — Novos Pacotes Modulares de Spritesheets 2D Pixel Art para Todos os 6 Monstros:** Criado o gerador reproduzível `scripts/generate-monster-sprites.py` e o registro modular `MONSTER_SPRITE_SHEETS` (`src/engine/monsterSpriteSheets.ts`) gerando **30 spritesheets PNG** (`public/assets/sprites/monsters/<especie>/` — 5 animações reais cada: `idle` 6f, `walk` 6f, `attack` 6f, `hurt` 4f e `death` 6f) com contorno escuro `1px`, sombreamento 4 tons e inspiração em animais reais + elementos: **Musgolobo** (`48×48`), **Vesparco** (`48×48`), **Casco-Pedra** (`64×64`), **Cinzalamandra** (`48×48`), **Escorpibrasa** (`48×48`) e **Ignitauro** (`64×64`), totalmente integrados ao mapa isométrico (incluindo animação de ataque e queda na morte `0.65s`) e ao **Bestiário (`B`)** (incluindo silhuetas `???`).
- **v0.29 — Texturização Orgânica *Hue-Shifted* (Variação B) nos 6 Monstros:** Evoluídos todos os 30 spritesheets de monstros (`?v=2` em `monsterSpriteSheets.ts`) para o estilo **Variação B** escolhido: paletas 5-tons *hue-shifted* (luzes quentes creme/douradas → sombras frias índigo/ameixa/petróleo), contornos coloridos escuros (*sel-out*), micro-textura orgânica por material (fibras de casca no *Musgolobo*, quitina facetada e nervuras no *Vesparco*, placas de pedra esculpidas + guirlanda de musgo + patas curtas blindadas no *Casco-Pedra*, basalto escamoso na *Cinzalamandra*, obsidiana facetada na *Escorpibrasa* e musculatura vulcânica com fissuras ramificadas de lava no *Ignitauro*).
- **v0.30 — Campanha Completa "A Fratura dos 5 Cristais" (Fases 1–6 do Roadmap):**
  - **Biomas 3, 4 e 5 Implementados:** **Lagoa Abissal *(Água, Nv. 25–30)***, **Pico Glacial *(Gelo, Nv. 35–40)*** e **Santuário das Nuvens *(Ar, Nv. 45–50)*** com tiles/props pixel art dedicados, partículas ambientes exclusivas, 6 novos NPCs (Guardiões + Mercadores regionais `Nv. 25–50`), 6 baús, 9 drops iniciais, 12 novas missões e **mecânicas ambientais exclusivas por bioma** (água rasa reduz velocidade `-22%`, gelo acelera `+18%`, correntes de vento `+24%`, fissuras de lava causam queimadura leve fora do acampamento).
  - **15 Novas Criaturas & Chefes em Pixel Art Variação B (105 PNGs totais):** 9 criaturas de Água/Gelo/Ar (`sapomares`, `arraialuz`, `caranguejalga`, `rapogelo`, `corujalgida`, `mamutegelo`, `linxvento`, `falcaotrovao`, `grifonuvem`) + **5 Chefes Guardiões `80×80`** (*Cervórion, Pirofênix, Leviacral, Crioursa, Zefírion*) + **Chefe Final `80×80`** (*Nulívoro, o Eco da Fratura*), todos integrados ao **Bestiário (`B` — 21 espécies)** e com **Barra de Vida Épica de Boss** no topo da tela.
  - **Núcleos Elementais (`0/5 → 5/5`) & Pós-Jogo (*Endgame*):** Rastreador visual dos 5 Núcleos no HUD; vencer *Nulívoro* concede a insígnia permanente **`★ Guardião de Aethelgard`** sem encerrar o save, desbloqueia o **Modo Desperto (*Heroico*)** (Chefes Nv. 50+ com drops extras), libera oficialmente as raridades **`Épico` (roxo — 10 peças)** e **`Lendário` (laranja — 10 Relíquias)** sincronizadas em `LOOT_E_RARIDADES.md`, e abre o **Portal da Fenda Infinita (`rift_fenda`)** com ondas infinitas, Chefes a cada 3 andares e recorde salvo (`bestRiftFloor`).
  - **10 NPCs em Spritesheets Animados:** Gerador `scripts/generate-npc-sprites.py` e registro `src/engine/npcSpriteSheets.ts` com spritesheets `48×48` (4 quadros `idle.png`) em Variação B para todos os 10 Guardiões e Mercadores.
- **v0.31 — Mecânicas Reais de Boss (Nível Superior, Ataques AoE Telegrafados, Fase 2 Fúria & Selo de Núcleos):**
  - **Escalonamento de Desafio acima do Bioma:** todos os 6 Bosses foram elevados acima do nível máximo de suas regiões com HP, ATK e DEF de chefe real — **Cervórion** (`Nv. 14`, `2.400 HP`), **Pirofênix** (`Nv. 24`, `6.800 HP`), **Leviacral** (`Nv. 34`, `14.500 HP`), **Crioursa** (`Nv. 44`, `26.500 HP`), **Zefírion** (`Nv. 52`, `42.000 HP`) e **Nulívoro** (`Nv. 55`, `68.000 HP`); no **Modo Desperto**, todos os chefes escalam para **Nv. 55** (`HP ≥ 52.000`, `ATK ≥ 460`, `DEF ≥ 135`).
  - **Ataques Especiais em Área Telegrafados:** cada chefe executa golpes exclusivos marcados por zonas de perigo isométricas vermelhas (`0% → 100%` com rótulo `⚠️`): *Explosão de Raízes*, *Chuva de Meteoros* (múltiplas zonas), *Maremoto Abissal*, *Avalanche Glacial* (congela/atordoa por `1.6s`), *Tempestade de Relâmpagos* e *Colapso da Fratura* + rajada de 6–8 Orbes Prismáticos no *Nulívoro*. Sair da zona antes da detonação exibe `ESQUIVOU!`; permanecer sofre impacto crítico em área (`2.15× ATK`).
  - **Fase 2 — Fúria (`≤ 50% HP`) & Invocação de Lacaios:** ao cair abaixo de metade da vida, o chefe entra em Fúria permanente naquela luta (`+35% ATK`, `+20%` velocidade, aura pulsante carmesim, barra de chefe vermelha `💢 FASE 2 — FÚRIA`, especiais mais frequentes a cada `3.2s`) e **invoca 2 lacaios** do bioma que não reaparecem após abatidos.
  - **Selo dos 5 Núcleos, Duelo Solo & Estado "Superado" do Chefe Final (*Nulívoro*):** *Nulívoro* e a missão *A Restauração do Grande Cristal* **só surgem no mapa após entregar a missão `O Núcleo do Ar` (`quest_air_boss`) ao Oráculo Serafina** (e exigem `5/5` Núcleos Elementais). Ao iniciar combate contra *Nulívoro*, **todos os demais monstros do mapa desaparecem automaticamente** (e sua Fase 2 não invoca lacaios), isolando o Santuário das Nuvens para um duelo solo épico até o jogador **derrotá-lo**, **morrer** ou **sair da batalha** (recuar para área segura ou se afastar > `12` tiles). **Após derrotá-lo no Modo Normal**, *Nulívoro* permanece no Altar como um **eco pacífico (`✨ Superado`)** — translúcido, sem poder atacar nem ser atacado — simbolizando sua vitória; ao ativar **`🔥 Desperto: ON`** no topo, ele desperta novamente em forma Heroica (Nv. 55) para farm de Épicos e Lendários.
  - **Reset Completo de Combate ao Morrer:** se o jogador for derrotado, todos os monstros e chefes vivos no mapa restauram `100%` do HP imediatamente (cancelando veneno/projéteis/telegraphs AoE, encerrando a Fase 2 de Fúria, removendo lacaios invocados e retornando os inimigos ao ponto de origem ao reviver).
  - **Área Segura ao Redor de Todos os Portais (`3.5` tiles):** todos os Portais Elementais (ida, retorno e Fenda Infinita) agora contam com zona segura delimitada por um anel rúnico translúcido no chão e indicador `🛡️ Área Segura` ao entrar — bloqueando aggro, invasão de monstros, ataques, projéteis, especiais AoE e queimadura do solo vulcânico.
  - **Paleta Marítima & Costeira na Lagoa Abissal (Bioma 3 — Água):** substituída a antiga paleta petróleo/rosa por visual autêntico de lagoa e mar — areia dourada de praia (`coral_sand`), água rasa azul-turquesa cristalina (`shallow_water`) margeando o canal e a costa, oceano azul-marinho profundo com ondas animadas (`deep_abyss`) emoldurando a ilha, píer de madeira náutica (`coral_bridge`), palmeiras/coqueiros tropicais na areia e rochas costeiras com junco e conchas.
  - **Balanceamento de Defesa Percentual & Pressão de Nível (estilo WoW/MMORPG):** corrigida a fórmula antiga de subtração linear (`ATK - DEF×0.7`) que zerava o dano de monstros de nível superior contra jogadores bem equipados; agora `DEF` mitiga dano em porcentagem (`DEF / (DEF + 45 + Nv×5.5)`, teto `68%`) somada a um multiplicador por diferença de nível (`+9%` por nível acima até `+65%`, e dano mínimo contra bichos de biomas muito inferiores).
  - **Troca e Seleção de Poções nos Atalhos `Q` / `E`:** os atalhos rápidos agora priorizam automaticamente a poção mais forte usável, exibem o **ícone real**, nome curto, raridade e quantidade da poção escolhida (salva por personagem) e permitem alternar livremente via **clique direito no botão `Q`/`E`** da barra inferior ou pelo botão **`⚡ Atalho [Q]` / `⚡ Atalho [E]`** na Mochila (`I`), com selo `Q`/`E` no slot da bolsa.
  - **Multiplicador de Compra de Poções (`1× / 5× / 10× / 50×`) & Polimento de Missões:** adicionados seletores de quantidade independentes dentro do card de cada consumível em todas as lojas, corrigido o selo do botão `Missões [L]` (`✓ N` no lugar de `?N`), corrigidos os rótulos de criaturas por bioma (*Água, Gelo, Ar*) e garantida a mesclagem automática de pilhas parciais de consumíveis até `99×`.
  - **Registro Silencioso de Tempos & Card Top 5 da Conta (Pronto para Ranking Global):** cronômetro invisível (sem relógio na HUD nem na Ficha) registra silenciosamente o tempo ativo da jornada, os marcos por Núcleo Elemental/Bioma (`coreSplits`), cada missão concluída (`questSplits`) e o tempo de duelos no Modo Desperto. Ao derrotar **Nulívoro**, abre-se o **Card Comemorativo de Vitória** revelando o tempo total, os marcos da jornada e o **Top 5 Melhores Tempos da Conta** (mostrando personagem, classe, nível e modo `Normal` ou `🔥 Desperto` — também consultável pelo botão `🏆 Top 5 Recordes` no Lobby e já estruturado em `CampaignRunRecord` para expansão futura a Ranking Global online).
  - **Fenda Infinita — 2 Modos (Cronometrado & Highlander), Faixas de 20 Níveis & Spawn Fora da Área Segura:** ao entrar pelo Portal da Fenda Infinita no Santuário das Nuvens, o jogador escolhe entre **2 modos** (com recordes salvos separadamente):
    - **⏱️ Cronometrado:** `30 segundos` por andar; é preciso sobreviver e eliminar todos os inimigos dentro do tempo — se morrer ou o tempo zerar, é expulso de volta ao Santuário das Nuvens.
    - **⚔️ Highlander:** o tempo de `30s` **não elimina** o jogador — quando a contagem chega a zero, a onda do próximo andar surge e **se acumula** com todos os monstros sobreviventes do andar anterior sem fim (apenas a morte elimina e devolve ao Santuário).
    - Todos os monstros da Fenda nascem estritamente fora da área segura do portal (`y ≤ 11.6`) em faixas de **20 em 20 níveis sem fim** (`Andar 1: Nv. 1–20`, `Andar 2: Nv. 21–40`, `Andar 3: Nv. 41–60`...).
  - **Teleporte Direto em Portais Já Desbloqueados:** clicar em qualquer portal já liberado (tanto na ida quanto na volta, inclusive sair da Fenda Infinita) agora teleporta instantaneamente sem abrir modal; o modal só abre em portais ainda bloqueados/com requisitos pendentes ou na entrada da Fenda Infinita (para escolher entre *Cronometrado* e *Highlander*).
- **v0.32 — Deploy Cloudflare Workers + Nuvem Supabase (Auth E-mail/Google, Cloud Saves & Ranking Global):**
  - **Cloudflare Workers Static Assets (`wrangler.jsonc`):** configuração pronta para servir o bundle `dist/` com SPA fallback e headers de cache/segurança (`public/_headers`) automaticamente a cada push na `main`.
  - **Autenticação Real na Nuvem (`src/systems/cloud.ts`):** login/cadastro com **E-mail e Senha** + **Entrar com Google (OAuth real)** via Supabase Auth, com fallback opcional para **Modo Local (Offline)** e migração em 1 clique (**`Importar p/ Nuvem`**) de personagens criados localmente no navegador.
  - **Saves na Nuvem & Segurança RLS (`supabase/schema.sql`):** tabela privada `characters` (isolada por `auth.uid() = user_id`), sincronização automática com debounce + flush garantido ao sair da conta e feedback `☁️ Personagem salvo na nuvem!`.
  - **Ranking Global Online (`🏆 Ranking` no Lobby & Card de Vitória):** placar Top 20 global em tempo real dividido em 4 categorias (**⚔️ Campanha Normal**, **🔥 Modo Desperto**, **⏱️ Fenda Cronometrada** e **⚔️ Fenda Highlander**) ao lado da aba **👤 Meus Recordes (Top 5)**, destacando automaticamente os recordes do próprio jogador.
- **v0.33 — Ajustes de Playtest #1 (Botão Google Oficial, Baús Abertos & Balanceamento de Respawn):**
  - **Botão Google Sign-In Oficial:** atualizado `.btn-google` para superfície escura oficial do Google (`#131314`) com ícone SVG oficial em 4 cores (`#4285F4`, `#34A853`, `#FBBC05`, `#EA4335`).
  - **Baús Já Abertos (`FB-001`):** sprite aberto redesenhado com interior escuro/vazio e paleta desbotada (sem ouro dentro), renderizado com `48%` de opacidade, rótulo discreto `✓ Aberto`, sem brilho e totalmente **não clicável/selecionável** (evitando confusão durante exploração).
  - **Tempos de Respawn Rebalanceados (`FB-002`):** ajustados em todos os 5 biomas — Comuns **`35s`**, Intermediários **`42s`**, Fortes/Colossos **`55–60s`**, Chefes Guardiões **`90–110s`** e Nulívoro **`120s`**.
  - **Documento Vivo de Feedbacks:** criado `docs/FEEDBACK_TESTES.md` e registrada a regra automática no `.agents/AGENTS.md` para acompanhar todos os relatos de jogadores.
- **v0.34 — Rebalanceamento da Fenda Infinita (Faixas de 10 em 10 Níveis, Drops Progressivos & Pity Lendário):**
  - **Faixas de Nível 10 em 10 (`RIFT_LEVEL_STEP = 10`):** os monstros da Fenda agora escalam suavemente de 10 em 10 níveis por andar (`Andar 1: Nv. 1–10`, `Andar 2: Nv. 11–20`, ..., `Andar 6: Nv. 51–60`, `Andar 7+: Nv. 61+`).
  - **Drops Progressivos por Andar (Cronometrado & Highlander):**
    - Monstros da Fenda ganham **`+5%` de sorte de drop por andar** (teto `+150%`).
    - Recompensa ao concluir/avançar cada andar: **🔵 Raro** (`12% + 1,5%/andar`, máx. `50%`, casado com a faixa de nível do andar), **🟣 Épico** (`2% + 1,2%/andar`, máx. `35%`, `+6%` em andares de Chefe) e **🟠 Lendário** (`0,5% + 0,5%/andar`, máx. `15%`, `+2%` em andares de Chefe).
  - **Proteção contra Azar (*Pity* Lendário persistido no Save):** cada andar concluído sem dropar Lendário soma **`+0,2%`** cumulativo (`riftLegendaryPity`), zerando ao dropar um Lendário.
  - **Explicação na Entrada da Fenda:** adicionado quadro resumido de escala e percentuais de drop (incluindo bônus de *Pity* acumulado) diretamente no modal do Portal da Fenda Infinita, mantendo o toast de troca de andar limpo.
- **v0.35 — Colisão de Monstros em Água/Vazio, Alerta de Venda Lendária & QoL da Fenda (`FB-003`–`FB-005`):**
  - **Monstros Proibidos em Água/Mar/Lava/Vazio (`FB-003`):** introduzidos `isMonsterWalkable` (margem `0.28` tile), `findNearestWalkableTile` no spawn e `tryMoveMonster` com deslizamento de eixos em todos os estados de IA (inclusive retorno ao ponto de origem), eliminando monstros andando sobre mar, rios, lava ou vazio celeste.
  - **Modal de Alerta Chamativo para Venda de Lendários (`FB-004`):** tanto a venda individual quanto a venda em massa de itens **Lendários** agora exigem confirmação em modal de destaque vermelho/laranja (`⚠️ ATENÇÃO — ITEM LENDÁRIO! ⚠️`) listando os itens afetados e destacando o botão seguro de cancelar.
  - **`ESPAÇO` na Fenda Cata Tudo por Prioridade de Raridade (`FB-005`):** na Fenda Infinita, pressionar `Espaço` recolhe todos os drops do chão de uma só vez seguindo rigorosamente **`Lendário > Épico > Raro > Incomum > Comum > Ouro`** (se a mochila encher, garante que os itens mais raros foram priorizados).
  - **Contador Gigante Vermelho em Pixel Art (`5s`) entre Andares da Fenda (`FB-005`):** ao concluir um andar na Fenda, um contador regressivo grande vermelho em pixel art (bitmap `5×7` com opacidade translúcida e pulso a cada segundo) conta **5 → 1** no centro da tela sem bloquear movimento nem cliques, dando tempo para respirar e catar o loot antes da próxima onda.
  - **Empilhamento de Poções Elevado para `999×`:** `MAX_ITEM_STACK` atualizado de `99` para **`999`** por slot (mesclando automaticamente pilhas existentes de poções de vida e mana ao carregar o personagem).
- **v0.36 — Atlas Interativo de Sprites (`/sprites.html`) & Proposta de Árvore de Talentos:**
  - **Site Interativo de Documentação de Sprites (`sprites.html` + `src/docs/spritesAtlas.ts`):** catálogo visual navegável em tempo real (`/sprites.html` no dev server e no deploy Cloudflare) com busca global, pausar/reproduzir animações e **Inspetor Quadro a Quadro** cobrindo todas as **5 classes** (`9 folhas / 87 quadros` cada + alternador ♂/♀ e sets de equipamento), **21 monstros e chefes** (`5 folhas / 28 quadros` cada), **10 NPCs** (`4 quadros` cada), **6 mapas completos**, **38 terrenos isométricos**, **24 props/árvores + 4 variações de baús** e todo o catálogo de **itens e equipamentos**.
  - **Proposta de Talentos Registrada:** criado `docs/ARVORE_DE_TALENTOS.md` e registrado como item `#13` em `docs/BACKLOG_PENDENCIAS.md`.
  - **Limpeza de UI & Controles Recolhíveis na HUD:** removidos os textos extras da tela de login e do rodapé do Ranking Global, e adicionado botão recolhível (`✕` / `⌨️ Controles`) no quadro de controles do canto inferior esquerdo da HUD com preferência salva em `localStorage`.
- **v0.37 / v0.38 — Modo Heroico Completo (Campanha Própria, Chefes Nv. 80 / Nulívoro Nv. 100, Itens de Bioma com Trade-Offs, Economia & Conquistas):**
  - **Controle Exclusivo no Lobby & Campanha Separada:** o antigo *Modo Desperto* passou a se chamar **🔥 Modo Heroico**, com alternância **`⚔️ Normal` / `🔥 Modo Heroico`** no Lobby (liberada após derrotar *Nulívoro* no Normal). Ao entrar no Heroico pela primeira vez, o herói preserva nível, equipamentos, bolsa, ouro, atributos e bestiário, mas inicia uma **campanha Heroica independente** (`heroicProgress`) no Bosque de Viridiana (`0/5` Núcleos, portais selados, **Fenda bloqueada até derrotar Nulívoro Heroico Nv. 100** e cronômetro próprio), sem afetar o progresso salvo do Modo Normal.
  - **Escala Heroica de Monstros & Chefes (Endgame Real Nv. 55–100):** monstros comuns/colossos reescalam por todos os 5 biomas para **`Nv. 55–76`** (Floresta `Nv. 55–60 · 8,5k–16,5k HP`, Fogo `Nv. 60–65 · 14,5k–24,5k HP`, Água `Nv. 65–70 · 21k–34k HP`, Gelo `Nv. 68–73 · 28,5k–44k HP`, Ar `Nv. 72–76 · 36k–56k HP`, `+10%` vel.); os **5 Chefes Guardiões** ficam **Nv. 80** (`95k–180k HP`, `720–980 ATK`, `205–265 DEF`, AoE a cada `3,9s` / `2,5s` na Fúria) e **Nulívoro** fica **Nv. 100** (`280k HP`, `1.160 ATK`, `295 DEF`), permanecendo no Altar como `✨ Nulívoro (Superado)` após derrotado com botão **`🔥 Desafiar Novamente`** para farm de armas.
  - **30 Itens Exclusivos do Modo Heroico com 30 Sprites Pixel Art Únicos (`32×32 PNG`) & Trade-Offs estilo WoW:** o buff de drop (`+25%` ouro/drops normais + pools Épicos/Lendários) foi concentrado **exclusivamente nos Chefes e no Nulívoro**. Cada Chefe de Bioma Nv. 80 dropa seu **set completo de 5 peças** (Cabeça, Peitoral, Botas, Capa e Acessório — **3 Épicos `ilvl 63` a `42%` + 2 Lendários `ilvl 68` a `14%`**, balanceados acima dos Lendários Normais `ilvl 60`) com arte própria exclusiva em `public/assets/sprites/items/heroic/` e trade-offs focados (Floresta: `+HP/+DEF, -ATK/-MATK`; Fogo: `+ATK/+MATK/+Crítico, -DEF`; Água: `+MP/+MATK/+DEF, -Vel.`; Gelo: `+DEF/+HP/+ATK, -Crítico`; Ar: `+Vel./+Crítico/+ATK-MATK, -HP`), e **Nulívoro Heroico Nv. 100** dropa as **5 armas Lendárias exclusivas por classe (`ilvl 72`, `25%`)** + Épicos Heroicos de Bioma (`55%`). Todos os 30 sprites PNG são renderizados no **Paper-Doll, Mochila, Loja, Tooltips, Drops no chão** e na nova aba **`🔥 Sets Heroicos (PNG)`** + preview ao vivo nos heróis em **`/sprites.html`**; tooltips destacam atributos negativos em vermelho e `stats.ts` aplica pisos seguros.
  - **Correção de Cliques no Chão & NPCs (`FB-006`) + Pesos por Classe no `⚡ Melhores`:** removida a parede invisível `pointer-events: auto` do contêiner `.hud-top-right` (que bloqueava cliques no quadrante superior direito quando o rastreador de missões estava aberto), liberado `pointer-events: none` no quadro de alvo `.hud-target`, trocado clique do canvas para `mousedown` imediato, ampliada a área/distância de clique dos NPCs (`2.55` tiles) e atualizada `scoreEquipmentForClass` com pesos dedicados por papel de cada uma das 5 classes (Guerreiro: DEF/HP/ATK; Arqueiro & Assassino: ATK/Crítico/Vel.; Mago: MATK/Crítico/MP; Curandeiro: MATK/MP/DEF/HP).
  - **Missões Heroicas Maiores & Economia mais Difícil:** no Heroico, missões ganham prefixo `[Heroico]`, ~`2×` abates exigidos + objetivos compostos com baús (`1,6×` XP, `1,75×` Ouro); preços de compra sobem **`+60%`** (`1,6×`), preços de venda caem **`-30%`** (`0,35×` vs `0,50×` no Normal) e taxas de liberação de portais sobem **`+50%`**.
  - **HUD & Lobby Responsivos para Aparelhos Mobile (Opção A — 0% de impacto no Desktop) + Aviso/Trava Horizontal:** detecção explícita de dispositivo móvel/touch em `src/main.ts` (`html.is-mobile-device` via `navigator.userAgentData.mobile`, User-Agent mobile/iPadOS ou `(pointer: coarse) and (hover: none)` + `maxTouchPoints > 0`, garantindo que janelas pequenas no Desktop **nunca** ativem o modo mobile) combinada a `src/styles/main.css`, `public/manifest.json` (`display: fullscreen`, `orientation: landscape`) e `touch-action: none`: card do herói compacto (`172px`), 7 botões do menu superior direito em **ícones limpos** (`🎒 📜 📋 📖 💾 🔊 ☰` mantendo selos `+1`/`✓2`), barra inferior de magias/poções em `48×46px`, zoom compacto, botão tátil **`🎯 Loot`** (= `ESPAÇO`, oculto no desktop), Lobby em 2 colunas sem scroll na horizontal, modais adaptados para `94dvh` e **overlay automático em celulares na vertical** (`html.is-mobile-device` + `orientation: portrait`) orientando girar para a horizontal com botão **`🔄 Tela Cheia na Horizontal`** (`requestFullscreen` + `screen.orientation.lock('landscape')`) e opção discreta de continuar na vertical sem sobreposições.
  - **Sinalização de Missões nos NPCs & Abandonar Missão:** todos os NPCs (Guardiões e Mercadores) agora exibem **`?` verde** (pronta para entregar), **`!` amarelo** (disponível) ou **`?` azul** (ativa / em execução) sobre a cabeça; adicionado botão **`🗑️ Abandonar`** no Diário de Missões (`[L]`, com modal de confirmação) e na janela do NPC, devolvendo a missão para *Para Fazer* (zerando abates sem travar baús já abertos).
  - **Conquistas & Ranking Heroico:** adicionadas conquistas permanentes por personagem (`★ Guardião de Aethelgard` no Normal e `🔥 Conquistador Heroico` ao derrotar Nulívoro Heroico Nv. 100), exibidas no Lobby, Ficha (`C`), HUD e Card de Vitória, registrando o tempo total da campanha Heroica no **Ranking Global (`🔥 Heroico`)**. A **Fenda Infinita** não é alterada pelo Modo Heroico (`BACKLOG_PENDENCIAS.md` #14).
