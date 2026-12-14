# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude Code, 2026-12-14

## Em andamento

- `feat/ui-screens`: telas e componentes do Antigravity revisados e corrigidos. Checks verdes. **Aguardando merge na `main`** (pedido do usuário).

## O que mudou na revisão da UI

- Token de espaçamento `screen` → `gutter` (`px-gutter`, `--spacing-gutter`, `--spacing-gutter-top`). `h-screen`/`min-h-screen` voltam a ser 100vh.
- Sequência e % de hábitos saíram de `pages/formatters.ts` e foram para `src/domain/habits.ts` (`computeHabitStats(habit, logs, today)`, `isHabitScheduledOn`). Agora respeitam a agenda do hábito (ex.: Academia seg/qua/sex = 5 dias seguidos). Para hábitos "X por semana", a sequência é contada em **semanas** (`streakUnit`).
- `formatters.ts` ficou só com texto: `formatStreak`, `formatStreakSuffix`, `formatMonthShort`.
- Datas: nada de `slice(0, 10)` em timestamps. Amanhã e início do mês derivam de `MOCK_TODAY` (`src/lib/dates.ts`).

## Próximos passos

1. Merge da `feat/ui-screens` na `main` (quando o usuário pedir).
2. Claude Code: repositórios + hooks em `src/data/`, trocar `src/mocks` por dados reais nas páginas, `useNow()` no lugar de `MOCK_TODAY`, seed opcional com os mocks.
3. Ainda sem lógica em `domain/`: heatmap/week strip/calendário (`buildHeatmapWeeks`, `buildWeekStripDays`, `buildMonthCalendarDays` em `formatters.ts`) são montagem de view e podem ficar em `pages/`, mas ganham teste ao ligar os dados.

## Sem validar no celular

- Todas as telas (só validadas em testes e build). Conferir em 390px: safe area, FAB acima da tab bar, bottom sheet com teclado aberto.
