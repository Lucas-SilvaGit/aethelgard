# Proposta de Design — Sistema de Talentos (Poderes & Árvore de Habilidades)

> **Status:** Em planejamento / Rascunho para decisão futura (registrado em `docs/BACKLOG_PENDENCIAS.md` #13).
> **Objetivo:** Transformar a progressão de nível em escolhas ativas de build, evoluindo os poderes de cada classe e preparando o terreno para pequenas árvores de talentos ramificadas.

---

## 1. Conceito Central

- **Início no Nível 1 (`Nv. 1`):** todas as habilidades ativas começam em **`Nv. 0` (bloqueadas)**. O personagem nasce com o ataque básico e **`1 Ponto de Talento`** inicial para desbloquear seu primeiro poder.
- **Ganho por Nível:** a cada nível ganho (`Nv. 2 → 60`), o jogador recebe **`+1 Ponto de Talento`** (total de **60 pontos** até o teto de nível).
- **Pontos Bônus de Endgame (opcional):** em vez de pontos de atributo após o level cap, o **Bestiário** e/ou a **Purificação dos 5 Núcleos Elementais** podem conceder pontos raros de talento (ex.: `+1` por Núcleo purificado = `+5` no total).

---

## 2. Evolução em 2 Etapas

### Etapa 1 — Níveis nos Poderes (`Nv. 0 → 10`) com Marcos Especiais
Cada habilidade sobe de `0` a `10` pontos investidos:
- **Cada ponto:** aumenta dano/cura/escudo e reduz levemente o tempo de recarga.
- **Marcos `Nv. 5` e `Nv. 10`:** desbloqueiam efeitos extras no comportamento da magia:
  - *Ex. Arqueiro — Chuva de Flechas (`A`):* `Nv. 5` amplia raio `+35%` + lentidão · `Nv. 10` aplica veneno em todos os atingidos.
  - *Ex. Arqueiro — Disparo Preciso (`W`):* `Nv. 5` perfura alvos em linha · `Nv. 10` crítico reduz cooldown em `-1s`.
  - *Ex. Guerreiro — Giro de Aço (`A`):* `Nv. 5` puxa inimigos próximos · `Nv. 10` cura `8%` do dano causado.
  - *Ex. Mago — Bola de Fogo (`A`):* `Nv. 5` deixa solo flamejante (`3s`) · `Nv. 10` explode 2 vezes.

### Etapa 2 — Mini Árvore de Talentos por Classe (2 Caminhos + Passivas + Ultimate)
Cada uma das 5 classes ganha uma árvore em **4 fileiras (*Tiers*)** desbloqueadas conforme o total de pontos investidos nas fileiras superiores:

```text
[Tier 1 · 0 pts]     Poder Base A (Ativo)          Poder Base B (Ativo)
                             │                              │
[Tier 2 · 5 pts]     Passiva de Sinergia A         Passiva de Sinergia B
                             │                              │
[Tier 3 · 15 pts]    Poder Avançado A (Ativo)      Poder Avançado B (Ativo)
                             └──────────────┬───────────────┘
[Tier 4 · 30 pts]             ★ PODER SUPREMO (ULTIMATE — tecla R) ★
```

- O jogador escolhe quais **4 habilidades ativas** equipar nos atalhos `W / A / S / D` (mais um slot opcional **`R`** para a Ultimate).
- **Respec:** reset de talentos por ouro no **Ancião Eldrin** (ou na própria aba de Talentos).
- **Migração de Saves Existentes:** personagens já criados (local e Supabase) recebem automaticamente pontos equivalentes ao seu nível atual sem quebrar o progresso.

---

## 3. Pontos em Aberto para Definir Antes de Implementar
1. **Atributos vs. Talentos:** manter ambos (**Híbrido**, estilo *Ragnarok / Diablo II*) ou tornar os atributos automáticos e focar 100% na Árvore de Talentos (*WoW*)?
2. **Escopo inicial:** lançar primeiro a **Etapa 1** (`0 → 10` nas 4 habilidades) ou já entrar com a **Etapa 2** (2 caminhos + passivas + Ultimate) para todas as 5 classes?
3. **Papel do Bestiário:** trocar os pontos de atributo do Bestiário por pontos bônus de Talento ou manter apenas os bônus de maestria da espécie?
