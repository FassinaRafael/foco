# Plano: Agenda, bugs, uma rolagem só, tarefas na grade e duplicar

Spec: `docs/specs/2026-12-16-agenda-improvements.md`. Branch `feat/agenda-improvements`. Um commit por passo; `typecheck`, `lint`, `test` e `build` verdes antes de cada push.

## Entrega 1

1. **Rolagem inicial** (`TimeGrid`): o efeito depende só de `scrollKey`; o minuto vai por ref. Teste de componente (re-render com outro minuto não mexe no `scrollTop`).
2. **Teclado** (`CalendarPage`): ignorar `event.defaultPrevented`. Teste de página (← → no seletor troca a vista e mantém a data).
3. **Blocos curtos** (`EventBlock`): layout de uma linha abaixo de 60 min na vista Dia (`data-layout="inline"`). Teste de componente.
4. **Rascunho do "Mais opções"**: `onMoreOptions({ title, block })` no `QuickBlockSheet`; `eventDraftSearch` / `parseEventDraft` em `pages/eventFormHelpers.ts` + testes; `EventNewPage` lê `inicio`, `fim`, `titulo`. Ajustar Hoje (`AgendaSection`).
5. **Pequenos**: `formatEventCount` em `pages/formatters.ts` + teste; `MonthGrid.formatDayAriaLabel`; toast de exclusão com `catch`; `h1`/`h2` no `CalendarHeader`; `Object.hasOwn` em `parseCalendarView` + teste.
6. **Etapa 8** (`domain/blocks.ts`): `slotSelection` e `newBlockSelection` + testes; remover `buildSlotSelection` e o `TODO(domain)`.

## Entrega 2

7. **Histórico**: `setSearchParams(…, { replace: true })` em toda navegação interna. Teste de página (`router.state.historyAction === "REPLACE"` e voltar sai da Agenda).
8. **Altura** (`RootLayout`, `CalendarPage`, `TimeGrid`, `CalendarSidebar`): `h-dvh` + `min-h-0` em `/agenda`, grade `flex-1 min-h-60`, Mês com rolagem própria. Conferir no preview em 390px e no desktop.

## Entrega 3

9. **Domínio**: `domain/calendarTasks.ts` (`timedTasksOn`, `untimedTasksOn`) + testes.
10. **Grade**: `TimeGrid` com `allDay` por dia e blocos de tarefa (`TaskBlock`); `CalendarPage` monta os itens e concluir com Desfazer. Testes de componente e de página.
11. **Duplicar**: `shiftEventDays` em `domain/events.ts` + testes; ações no `EventDetails`; toast com Desfazer. Teste de página.
12. **Docs**: `DESIGN.md` (calendário), `AGENTS.md` (`domain/calendarTasks.ts`, parâmetros de `/agenda/novo`), `HANDOFF.md`. Revisão do diff.
