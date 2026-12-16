# Plano: Hoje, ordem, atrasadas e fechamento do dia

Spec: `docs/specs/2026-12-16-today-improvements.md`. Um commit por passo; checks verdes antes de cada push.

## Entrega 1

1. **Ordem** (`domain/todayTasks.ts`): `compareTodayTasks` aplicado em `open` + testes.
2. **Atraso** `formatOverdueLabel` em `pages/formatters.ts` + testes.
3. **Linha** (`TaskRow`): `highPriority`, `repeating`, `subtasks`; `TodayPage` calcula as subtarefas. Testes de componente.
4. **Desfazer ao concluir:** `setTaskDone` devolve `{ spawnedId }`; `undoTaskDone` + testes no repo; toast em `TodayPage` + teste de página.
5. **Cabeçalho e Agenda:** saudação na linha da data; tira "Ver calendário" (ajustar `CalendarPage.test.tsx`).

## Entrega 2

6. **Repo:** `rescheduleTasks` / `restoreTaskDates` + testes. `splitTodayTasks` separa `overdue` de `open`.
7. **`TaskRow.action`** + seção Atrasadas ("Mover para hoje", "Adiar para amanhã") + "Fazer hoje" em Sem data, com toasts. Testes de página.
8. **Ordem das seções e dia vazio** ("Adicionar tarefa", Sem data expandida). Testes.
9. **Prévia de amanhã:** `tomorrowPreview` em `domain/` + testes; `TomorrowCard` em `pages/Today/`. Teste de página.
10. **Docs:** `AGENTS.md`, `DESIGN.md`, `HANDOFF.md`. Revisão do diff e correções.
