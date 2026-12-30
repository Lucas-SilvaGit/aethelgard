# Backlog de Decisões e Pendências — Aethelgard RPG

> **Memória viva de decisões futuras.**
> Tudo o que o criador do projeto marcar como *"definimos depois"*, *"por enquanto"* ou *"vamos mudar/expandir no futuro"* é anotado aqui automaticamente para nunca ser esquecido e poder ser revisado a qualquer momento.

---

## Decisões Pendentes para Revisar Depois

| # | Tema | Estado Atual ("por enquanto") | O que precisa ser definido / ajustado depois | Status |
|---|---|---|---|---|
| **1** | **Missões Principais vs. Secundárias** | Floresta: *Purificação do Bosque* e *A Queda do Colosso* = **Principal** (`★`); *Encomenda de Esporos* = **Secundária**. Fogo: *Batismo nas Cinzas* e *Domando o Ignitauro* = **Principal** (`★`); *Ferrões de Magma* = **Secundária**. | Revisar e definir exatamente quais missões (e novas linhas de história) serão **Principais** (obrigatórias para liberar o próximo portal) e quais serão **Secundárias** (opcionais). | Pendente |
| **2** | **Requisitos do Portal (Floresta → Fogo)** | **Nível 15** + **Missões Principais da Floresta concluídas** + **5.000 Ouro** (desbloqueio permanente por personagem). | Reavaliar nível mínimo e custo em ouro conforme o ritmo real de farm e XP nos testes. | Pendente |
| **3** | **Teto de Nível (`MAX_PLAYER_LEVEL`)** | **Nível 50** (com faixas de itens de 5 em 5: `1, 5, 10 ... 50`). | Confirmar se o cap inicial fica em 50 ou se expandimos para faixas maiores no futuro. | Pendente |
| **4** | **Novas Raridades de Itens** | Liberadas: **Comum**, **Incomum**, **Raro**, **Épico** *(25 peças: 10 Normal + 15 Heroicas)* e **Lendário** *(25 Relíquias: 10 Normal + 15 Heroicas)* — 5 sets completos de bioma + 5 armas de classe Nulívoro Nv. 100 sincronizados em `LOOT_E_RARIDADES.md`. | Avaliar futuramente raridade **Mítico** ou bônus de conjunto (2/5 e 5/5 peças) nos sets Heroicos. | Concluído |
| **5** | **Vínculo fino de Drops por Nível / Dificuldade** | Todos os 5 biomas (`Nv. 1–50`), os 6 Chefes e a Fenda Infinita já vinculados às suas faixas e raridades. | Ajustar taxas finas conforme o feedback de gameplay. | Concluído |
| **6** | **Próximos Biomas Elementais** | Todos os **5 Biomas** (*Floresta, Fogo, Água, Gelo e Ar*) + **A Fenda Infinita** estão implementados e jogáveis! | Expandir no futuro para biomas extras da Seção 6 de `HISTORIA_E_PROGRESSAO.md` (*Deserto, Pântano, Terras Sombrias, Steampunk...*) se decidirmos subir o teto acima do Nv. 50. | Concluído |
| **7** | **Login Social Real (Google / Apple) + Save em Nuvem** | **Integrado ao Supabase** (`src/systems/cloud.ts` + `supabase/schema.sql`): E-mail/Senha + **Google OAuth**, sync na nuvem dos 5 personagens com RLS e importação de heróis locais + fallback offline. | Opcional no futuro: adicionar Apple Sign-In ou Steam Auth no lançamento na Steam. | Concluído |
| **8** | **Balanceamento Geral de Ouro, XP e Custos** | Expansão de mochila (`250 → 1750`), Respec (`150 → 1500`) e preços da loja proporcionais à raridade. | Revisar curva de economia entre os biomas (Floresta → Fogo → Água...) após sessões mais longas de gameplay. | Pendente |
| **9** | **Pacotes Definitivos de Sprites (Heróis, Monstros e NPCs)** | Todas as **5 classes (`112×96`)**, os **21 monstros/chefes (`48×48`, `64×64`, `80×80`)**, os **10 NPCs (`48×48`)** e os **30 equipamentos/armas Heroicos (`32×32 PNG` únicos)** já rodam em arquitetura modular e estão documentados em `/sprites.html`. | Substituir qualquer pacote por arte externa definitiva em 1 linha de configuração se desejar no futuro. | Concluído |
| **10** | **Ranking Global de Tempos (Leaderboard Online)** | **Integrado ao Supabase** (`campaign_runs` e `rift_records`): Top 20 global online no Lobby (`🏆 Ranking`) com 4 abas (*Campanha Normal*, *🔥 Heroico*, *Fenda Cronometrada*, *Fenda Highlander*) + Top 5 pessoal. | Avaliar futuramente filtros por Classe e temporadas sazonais de Ranking. | Concluído |
| **11** | **Masmorras de Verdade (Dungeons Temáticas)** | **A Fenda Infinita** funciona como nossa primeira masmorra por tempo (`30s`/andar, faixas de 10 em 10 níveis, drops progressivos + *Pity*, modos Cronometrado e Highlander). | Criar posteriormente masmorras temáticas completas por bioma/endgame com múltiplas salas, armadilhas, mecânicas exclusivas e chefes próprios de masmorra. | Planejado |
| **12** | **Nome Oficial do Jogo (Marca / Steam / Domínio)** | Usando temporariamente **Aethelgard** (*"Reino Nobre / Fortaleza Ancestral"*). | Escolher o nome oficial definitivo antes do lançamento público/Steam (lista de 30 sugestões já gerada) e atualizar título, textos, domínio e loja. | Pendente |
| **13** | **Sistema de Pontos de Talento & Árvore de Habilidades** | Habilidades (`W/A/S/D`) já nascem desbloqueadas com poder fixo por classe; pontos de nível/Bestiário vão para Atributos. | Definir modelo de **Pontos de Talento** (começar Nv. 1 com habilidades zeradas + 1 pt inicial, +1 pt/nível, evolução `0→10` com marcos e mini árvore de 2 caminhos + Ultimate). Proposta detalhada em [`docs/ARVORE_DE_TALENTOS.md`](./ARVORE_DE_TALENTOS.md). | Planejado |
| **14** | **Escala da Fenda Infinita no Modo Heroico** | O **Modo Heroico** (ativado no Lobby após zerar o Normal) tem campanha própria com monstros `+10 Nv.`, Chefes **Nv. 80** (sets completos) e **Nulívoro Nv. 100** (armas de classe), exige zerar o Heroico para liberar a Fenda, mas **não altera a dificuldade interna da Fenda Infinita**. | Avaliar e definir depois se a Fenda Infinita terá variante Heroica (dificuldade/drops extras) ou continuará independente da dificuldade do mundo. | Pendente |

---

## Como usar este documento
- Sempre que você disser *"por enquanto deixa assim, depois a gente define X"*, o item entra automaticamente nesta tabela.
- Você pode pedir a qualquer momento: **"me lembra o que deixamos para definir depois"** que eu consulto este arquivo e revisamos ponto a ponto!
