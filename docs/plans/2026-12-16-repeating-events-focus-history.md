# Plano: eventos que repetem e histórico de foco

1. Tipos, `db.version(5)` (`focusSessions`) e backup (campos novos de evento, `allDay`,
   seção `focusSessions`), com testes.
2. `domain/eventRepeat.ts`: `occursOn`, `expandEvents`, `findOccurrence`, `seriesIdOf`, com testes.
3. Expandir dentro de `eventsOnDay`, `upcomingEvents`, `eventsInRange` e `layoutDayEvents`, para
   todo leitor de eventos ver as ocorrências sem mudar.
4. `eventsRepo`: repetição ao criar/editar, `skipEventDay`/`unskipEventDay`.
5. Formulário: "Repetir" (RepeatPicker com título) e "Termina em"; Editar avisa que muda todos.
6. Agenda e Hoje: seleção por ocorrência, detalhes com repetição, excluir só o dia ou todos,
   links pelo id da série.
7. Foco: `focusStore.onFocusEnd`, `recordFocusSession` (com projeto da tarefa), registro no app.
8. `domain/focusHistory.ts` + cartão "Foco" no Painel, com testes.
9. AGENTS.md, HANDOFF.md, suíte completa, PR com preview.
