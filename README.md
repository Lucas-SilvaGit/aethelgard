# Aethelgard — RPG Isométrico de Fantasia

RPG de fantasia e aventura 2D isométrico em pixel art construído com **TypeScript + Vite + HTML5 Canvas 2D**.

## Como rodar localmente

```bash
npm install
npm run dev
```

Abra o endereço exibido no terminal (por padrão `http://localhost:5173`).

## Build & Deploy (Cloudflare Workers + Supabase)

```bash
npm run build
```

- **Cloudflare Workers (`wrangler.jsonc`):** `npm run build` + `npx wrangler deploy` servindo `./dist` como Static Assets.
- **Variáveis de ambiente (`.env.example`):** `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
- **Banco de Dados:** execute [`supabase/schema.sql`](./supabase/schema.sql) no SQL Editor do Supabase (cria `profiles`, `characters`, `campaign_runs` e `rift_records` com políticas RLS).

## Documentação Viva do Projeto

- **Main Document (regras, mecânicas e funcionalidades validadas):** [`docs/MAIN_DOCUMENT.md`](./docs/MAIN_DOCUMENT.md)
- **História Oficial (*A Fratura dos 5 Cristais*) e Progressão:** [`docs/HISTORIA_E_PROGRESSAO.md`](./docs/HISTORIA_E_PROGRESSAO.md)
- **Drops, Raridades e Catálogo de Itens (auto-sincronizado no build):** [`docs/LOOT_E_RARIDADES.md`](./docs/LOOT_E_RARIDADES.md)
- **Backlog de Decisões Futuras:** [`docs/BACKLOG_PENDENCIAS.md`](./docs/BACKLOG_PENDENCIAS.md)
- **Feedback de Testes (Playtest):** [`docs/FEEDBACK_TESTES.md`](./docs/FEEDBACK_TESTES.md)
- **Proposta — Árvore de Talentos:** [`docs/ARVORE_DE_TALENTOS.md`](./docs/ARVORE_DE_TALENTOS.md)
- **Atlas Interativo de Sprites & Assets:** abra [`/sprites.html`](http://127.0.0.1:5173/sprites.html) (ou `/sprites.html` no site em produção)

## Recursos Principais

- **Contas e Lobby MMORPG:** Login por E-mail/Senha, Google ou Apple (local, preparado para Supabase) com até **5 personagens independentes** por conta e cenário dinâmico de acordo com o mapa atual do herói.
- **5 Classes Jogáveis com Spritesheets Animados (`112×96`, Masculino & Feminino):** **Guerreiro**, **Mago**, **Arqueiro**, **Assassino** e **Curandeiro** — cada uma com 4 habilidades ativas (`W/A/S/D`), ataques exclusivos e mudança visual em tempo real para os 6 slots de equipamento.
- **Campanha Completa — *A Fratura dos 5 Cristais* (`Nv. 1 → 60`):**
  1. **Floresta** (*Bosque de Viridiana*, Nv. 1–10) · Chefe: **Cervórion** (Nv. 14)
  2. **Fogo** (*Cratera Cinzenta*, Nv. 15–20) · Chefe: **Pirofênix** (Nv. 24)
  3. **Água** (*Lagoa Abissal*, Nv. 25–30) · Chefe: **Leviacral** (Nv. 34)
  4. **Gelo** (*Pico Glacial*, Nv. 35–40) · Chefe: **Crioursa** (Nv. 44)
  5. **Ar** (*Santuário das Nuvens*, Nv. 45–50) · Chefe: **Zefírion** (Nv. 52) + Chefe Final **Nulívoro** (Nv. 55)
- **Combate & Progressão estilo WoW:** 5 atributos clássicos com 15 marcos passivos + Respec, inventário Paper-Doll com comparação lado a lado e `⚡ Melhores`, lojas regionais com multiplicador de poções e venda em massa, troca rápida de poções nos atalhos `Q`/`E`, Bestiário de 21 espécies com 5 graus de maestria e Chefes com ataques AoE telegrafados e Fase 2 de Fúria.
- **Endgame Completo:** **Modo Desperto (Heroico)** com drops **Épicos** e **Lendários**, **Fenda Infinita** em faixas de 10 em 10 níveis com drops progressivos (+ proteção contra azar) e 2 modos (**⏱️ Cronometrado** `30s`/andar e **⚔️ Highlander** com acúmulo de ondas), além de **Ranking Global Online** via Supabase.

## Controles

- **Setas (`↑ ↓ ← →`)** ou **Clique esquerdo no chão:** Movimentação.
- **Clique esquerdo em alvo:** Atacar, conversar com NPC, abrir baú, coletar loot ou atravessar portal.
- **`Espaço`:** Auto-target alternado entre inimigos e drops mais próximos.
- **`W` / `A` / `S` / `D`** (ou **`1`–`4`**): Habilidades da classe.
- **`Q` / `E`** (ou **`5`–`6`**): Poção rápida de Vida / Mana *(clique direito no ícone alterna a poção)*.
- **Scroll do mouse / `+` / `-` / `0`:** Zoom da câmera no mapa (sem alterar a HUD).
- **`I`** Bolsa · **`C`** Ficha & Atributos · **`L`** Missões · **`B`** Bestiário · **`Esc`** Pausa / Salvar.
