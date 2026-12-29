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
| **4** | **Novas Raridades de Itens** | Liberadas: **Comum**, **Incomum**, **Raro**, **Épico** *(10 peças Nv. 50)* e **Lendário** *(10 Relíquias Nv. 50)* — sincronizadas em `LOOT_E_RARIDADES.md`. | Avaliar futuramente raridade **Mítico** ou efeitos passivos especiais em armas Lendárias. | Concluído |
| **5** | **Vínculo fino de Drops por Nível / Dificuldade** | Todos os 5 biomas (`Nv. 1–50`), os 6 Chefes e a Fenda Infinita já vinculados às suas faixas e raridades. | Ajustar taxas finas conforme o feedback de gameplay. | Concluído |
| **6** | **Próximos Biomas Elementais** | Todos os **5 Biomas** (*Floresta, Fogo, Água, Gelo e Ar*) + **A Fenda Infinita** estão implementados e jogáveis! | Expandir no futuro para biomas extras da Seção 6 de `HISTORIA_E_PROGRESSAO.md` (*Deserto, Pântano, Terras Sombrias, Steampunk...*) se decidirmos subir o teto acima do Nv. 50. | Concluído |
| **7** | **Login Social Real (Google / Apple) + Save em Nuvem** | Login E-mail/Google/Apple funcionando localmente em `localStorage` (`src/systems/accounts.ts`). | Plugar provedor real de Auth + banco em nuvem (ex.: Supabase ou Firebase) com Google OAuth / Apple Sign-In para sincronizar contas entre dispositivos antes de publicar. | Planejado |
| **8** | **Balanceamento Geral de Ouro, XP e Custos** | Expansão de mochila (`250 → 1750`), Respec (`150 → 1500`) e preços da loja proporcionais à raridade. | Revisar curva de economia entre os biomas (Floresta → Fogo → Água...) após sessões mais longas de gameplay. | Pendente |
| **9** | **Pacotes Definitivos de Sprites (Heróis, Monstros e NPCs)** | Todas as **5 classes (`112×96`)**, os **21 monstros/chefes (`48×48`, `64×64`, `80×80`)** e os **10 NPCs (`48×48`)** já rodam em arquitetura modular de spritesheets PNG animados. | Substituir qualquer pacote por arte externa definitiva em 1 linha de configuração se desejar no futuro. | Concluído |
| **10** | **Ranking Global de Tempos (Leaderboard Online)** | Registro silencioso de tempos de jornada, splits de fases/missões e **Top 5 Melhores Tempos da Conta** (`CampaignRunRecord` em `AccountRecord`) exibidos ao derrotar Nulívoro e no Lobby. | Expandir futuramente para um **Ranking Global Online** entre todos os jogadores (separado por Modo Normal / Modo Desperto e por Classe) quando plugarmos o backend em nuvem. | Planejado |
| **11** | **Masmorras de Verdade (Dungeons Temáticas)** | **A Fenda Infinita** funciona como nossa primeira masmorra por tempo (`30s`/andar, faixas de 20 níveis, expulsão ao morrer ou estourar o tempo). | Criar posteriormente masmorras temáticas completas por bioma/endgame com múltiplas salas, armadilhas, mecânicas exclusivas e chefes próprios de masmorra. | Planejado |
| **12** | **Nome Oficial do Jogo (Marca / Steam / Domínio)** | Usando temporariamente **Aethelgard** (*"Reino Nobre / Fortaleza Ancestral"*). | Escolher o nome oficial definitivo antes do lançamento público/Steam (lista de 30 sugestões já gerada) e atualizar título, textos, domínio e loja. | Pendente |

---

## Como usar este documento
- Sempre que você disser *"por enquanto deixa assim, depois a gente define X"*, o item entra automaticamente nesta tabela.
- Você pode pedir a qualquer momento: **"me lembra o que deixamos para definir depois"** que eu consulto este arquivo e revisamos ponto a ponto!
