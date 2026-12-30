# Regras do Projeto — Aethelgard RPG

## 1. Atualização Obrigatória do Main Document (`docs/MAIN_DOCUMENT.md`)
- O arquivo `docs/MAIN_DOCUMENT.md` é o **documento mãe do projeto** e deve refletir sempre o estado real de todas as funcionalidades, regras e mecânicas implementadas.
- **Regra obrigatória:** sempre que o usuário pedir uma nova funcionalidade, alteração de regra ou mudança de mecânica, **após implementar e validar** (build e/ou teste visual), você DEVE atualizar `docs/MAIN_DOCUMENT.md` (tanto na seção correspondente quanto no **Registro de Funcionalidades Validadas** ao final do documento).

## 2. Sincronização Automática de Raridades e Drops (`docs/LOOT_E_RARIDADES.md`)
- Sempre que houver qualquer alteração em raridades (`ItemRarity` em `src/types/game.ts`), itens (`src/data/items.ts`), taxas de drop de monstros (`src/data/monsters.ts`), baús, drops iniciais ou loja (`src/data/maps.ts`) ou regras de sorteio de loot (`src/engine/gameEngine.ts`), o documento `docs/LOOT_E_RARIDADES.md` **DEVE** ser atualizado automaticamente executando `npm run docs:loot` (ou via build/dev server do Vite).
- Caso a mecânica de sorteio de drops ou empilhamento mude em `src/engine/gameEngine.ts`, atualize também a seção de mecânica em `scripts/sync-loot-doc.mjs` antes de rodar `npm run docs:loot`.

## 3. Registro Automático de Decisões Pendentes (`docs/BACKLOG_PENDENCIAS.md`)
- Sempre que o usuário definir algo como provisório (*"por enquanto"*, *"depois a gente define/muda"*, *"no futuro vamos fazer X"*), você **DEVE** registrar o item imediatamente em `docs/BACKLOG_PENDENCIAS.md` com o estado atual e o que ficou combinado para revisar depois.
- Quando um item do backlog for decidido/concluído, atualize seu status ou mova-o para concluído e registre a versão validada em `docs/MAIN_DOCUMENT.md`.

## 4. Manutenção do Documento de História e Progressão (`docs/HISTORIA_E_PROGRESSAO.md`)
- O arquivo `docs/HISTORIA_E_PROGRESSAO.md` guarda a narrativa oficial (*A Fratura dos 5 Cristais*), a tabela dos 5 biomas, criaturas, chefes, pós-jogo e o checklist de fases do roadmap.
- Sempre que um bioma, chefe, núcleo elemental ou fase do roadmap for implementado ou ajustado, atualize o status e marque o item correspondente em `docs/HISTORIA_E_PROGRESSAO.md`.

## 5. Registro de Feedbacks de Testes (`docs/FEEDBACK_TESTES.md`)
- Sempre que o usuário trouxer relatos, bugs, sugestões de melhoria ou balanceamento vindos de jogadores/testadores, você **DEVE** registrar o item imediatamente em `docs/FEEDBACK_TESTES.md` com ID sequencial (`FB-XXX`), data, relato, diagnóstico técnico e status.
- Ao concluir e validar a correção/melhoria, atualize o status para **Implementado** em `docs/FEEDBACK_TESTES.md` e registre no `docs/MAIN_DOCUMENT.md`.
