# Plano: captura que entende texto, Planejar o dia e backup sem esquecer

Spec: `docs/specs/2026-12-16-daily-capture-plan-backup.md`. Um commit por passo; checks verdes antes do push.

1. `domain/captureParse.ts` + testes (datas, hora, projeto, prioridade, preposições, casos que não podem ser lidos).
2. `QuickCaptureTaskOptions.tsx` (extração, sem mudar nada) + leitura do texto na `QuickCapture` (linha "Entendi", Ignorar, chip tocado vence). Testes de componente.
3. `domain/dayPlanning.ts` + testes; `planTasksForDay`/`undoPlanTasks` no `tasksRepo` + testes; `lib/dayPlanStore.ts`.
4. `PlanDayPage` em `/planejar` + cartão e ícone em Hoje. Testes de página.
5. `domain/backupReminder.ts` + testes; `pages/exportBackup.ts` (Ajustes passa a usar); `BackupReminderCard` em Hoje. Testes.
6. Docs: `AGENTS.md` (rotas, camada de dados), `HANDOFF.md`.
