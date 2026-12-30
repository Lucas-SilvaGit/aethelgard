# Feedback de Testes (Playtest) — Aethelgard RPG

> **Registro vivo de relatos, bugs, sugestões de melhoria e balanceamento reportados por jogadores/testadores.**
> Sempre que um testador relatar um problema ou sugestão, o item é registrado aqui com data, descrição, contexto técnico atual, decisão definida e status (`Aberto`, `Em análise`, `Implementado`, `Descartado`).

---

## Quadro de Relatos e Melhorias

| ID | Data | Categoria | Relato dos Testadores | Diagnóstico / Estado Atual | Decisão / Solução | Status |
|---|---|---|---|---|---|---|
| **FB-001** | 2026-12-30 | UX / Mundo | **Baús já abertos continuam no mapa** e confundem o jogador (parece que ainda dá para abrir/saquear). | Em `src/engine/renderer.ts` e `src/engine/sprites.ts`, o baú aberto mantinha paleta viva com ouro dentro, 100% de opacidade e ainda aceitava clique/seleção. | **Opção 2 aplicada (`v0.33`):** baú aberto permanece no mapa como cenário claramente saqueado — sprite vazio/escuro e desbotado (sem ouro dentro), opacidade `48%`, etiqueta discreta `✓ Aberto`, sem brilho e **100% não clicável/selecionável** (`pickTargetAt` ignora baús abertos). | Implementado (v0.33) |
| **FB-002** | 2026-12-30 | Balanceamento | **Respawn dos monstros está rápido demais**, dificultando respirar, coletar loot e avançar pelo mapa. | Tempos antigos em `src/data/monsters.ts`: Comuns `18–20s`, Intermediários `20–22s`, Fortes `28–30s`, Chefes Guardiões `50–65s`, Nulívoro `80s`. | **Rebalanceado (`v0.33`, sem trava de proximidade):** Comuns `35s`, Intermediários `42s`, Fortes/Colossos `55–60s`, Chefes Guardiões `90–110s` (*Cervórion 90s, Pirofênix 95s, Leviacral/Crioursa 100s, Zefírion 110s*) e Nulívoro `120s`. | Implementado (v0.33) |
| **FB-003** | 2026-12-30 | Bug / Mapa | **Monstros às vezes andam em cima do mar / vazio** (água, lava, abismo, vazio celeste). | Ao retornar ao ponto de origem (`distFromHome > 3.5`), os monstros moviam em linha reta sem checar `isWalkable`, atravessando rios, mar e abismos; além disso, faltava margem de colisão nos pés. | **Corrigido (`v0.35`):** criada `isMonsterWalkable` (com margem `0.28` tile) + `tryMoveMonster` com deslizamento nos eixos em todas as rotas de movimento (perseguição, retorno ao spawn, recuo e patrulha) e validação no spawn (`findNearestWalkableTile`). | Implementado (v0.35) |
| **FB-004** | 2026-12-30 | UX / Segurança | **Venda de item Lendário precisa de aviso bem chamativo** para evitar venda acidental. | A venda individual de Lendário acontecia sem confirmação, e a venda em massa usava o mesmo modal discreto das demais raridades. | **Implementado (`v0.35`):** tanto venda individual quanto em massa de itens **Lendários** agora abrem modal de alerta de alto contraste (borda laranja/vermelha com brilho, selo `⚠️ ATENÇÃO — ITEM LENDÁRIO! ⚠️`, lista dos itens afetados, botão seguro `← Cancelar (Manter)` e botão de perigo `🔥 Sim, Vender Lendário`). | Implementado (v0.35) |
| **FB-005** | 2026-12-30 | UX / Fenda | **Coleta rápida (`ESPAÇO`) por prioridade de raridade + descanso de 5s entre andares** na Fenda Infinita. | Na Fenda, `ESPAÇO` coletava 1 item por vez e o intervalo entre andares era de apenas `2.4s` sem contagem visual destacada. | **Implementado (`v0.35`):** na Fenda, `ESPAÇO` agora cata **todos os drops do chão de uma vez** priorizando **Lendário > Épico > Raro > Incomum > Comum > Ouro**; ao concluir um andar, o intervalo passou para **5s** com **contador gigante vermelho em Pixel Art (5→1) translúcido** centralizado na tela. | Implementado (v0.35) |

---

## Como manter este documento
- Todo novo relato vindo de testes com amigos/jogadores entra automaticamente com o próximo ID (`FB-003`, `FB-004`...).
- Ao implementar um ajuste, atualizar a coluna **Decisão / Solução**, mudar o status para **Implementado** (indicando a versão `v0.XX`) e sincronizar `docs/MAIN_DOCUMENT.md`.
