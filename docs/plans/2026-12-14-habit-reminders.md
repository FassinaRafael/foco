# Plano: lembretes de hábito

1. `domain/reminders.ts`: `buildReminderPlan(habits, logs, today)` → cron e `skipUntil` por hábito. Testes.
2. `api/_lib/`: contrato Zod, `reconcileSchedules` (cria/atualiza/apaga, com cliente falso nos testes), `shouldDeliver`. Testes em ambiente Node.
3. `api/reminders.ts` (GET chave pública, PUT sincroniza, DELETE apaga) e `api/reminders-deliver.ts` (consumidor da fila, Web Push). `vercel.json` com o gatilho da fila.
4. Service worker próprio (`injectManifest`) em `src/sw/`: precache igual ao de antes + `push` + `notificationclick`. Decisão da notificação em função pura testada.
5. Cliente: `src/lib/push.ts` (permissão, inscrição), `useReminderSync` no `RootLayout`, seção "Notificações" em Ajustes. Testes.
6. Chaves VAPID nas variáveis da Vercel, deploy de preview, teste no Android, docs (`AGENTS.md`, `HANDOFF.md`).
