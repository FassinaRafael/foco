# Plano: hábitos, correções e ajustes de uso

Spec: `docs/specs/2026-12-15-habits-improvements.md`. Branch `feat/habits-improvements`. Um commit por passo; checks verdes antes de cada push.

1. **`domain/habits.ts`** + testes: `weekProgress`, `isHabitDueOn`, `habitsDueOn`, `habitDayCounts`, `pickTopStreak`, `sortHabitsForDay`, `habitDayStatus`. `dashboard.ts` passa a usar `habitsDueOn`.
2. **Ordem estável:** `useHabits()` por `createdAt`.
3. **Faixa da semana (A):** `buildWeekStripDays(habits, logs, today)` com contagens; `WeekStrip` com estado parcial.
4. **Lista e Hoje (C, D, E):** card "Maior sequência", hábitos de hoje pela nova regra e ordenados, legenda semanal, "Outros dias" com meta batida. Mesmo filtro em `TodayPage`.
5. **Detalhe (B + entrega 2):** `MonthCalendar` com dias tocáveis, estados folga/falta e navegação ‹ ›; sai o mapa de 12 semanas; aviso acima do botão.
6. **Vibração:** `lib/haptics.ts` chamada nos handlers das páginas.
7. Docs (`AGENTS.md`, `DESIGN.md`, `HANDOFF.md`) + revisão do diff.
