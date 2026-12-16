# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude Code (paleta em todo o app + `dayPlan` em Hoje, PR aberto para a `main` no branch `claude/admiring-davinci-fngej7`, aguardando aprovação do preview), 2026-12-16

## Em andamento

- **Paleta Esmeralda & Terracota em todo o app + `dayPlan` em Hoje (branch `claude/admiring-davinci-fngej7`, PR aberto, aguardando o Rafael aprovar o preview da Vercel):**
  - **Hoje:** `TodayPage` usa `dayPlan` no `ProgressCard`; `pages/Today/TodayProgress.test.tsx` compara com o cálculo antigo (atrasadas, concluídas hoje, `doneAt` de madrugada, subtarefas, hábitos fora da agenda e arquivados). Anel `accent` abaixo de 100% e `positive` em 100% (vale também no detalhe do projeto). Checkboxes concluídos em `positive` em todo o app.
  - **Hábitos:** dias feitos da semana, trilha de 7 dias, mês do detalhe, "Feito hoje" e chip "Igual ao recorde" em `positive`. Heatmap continua na escala indigo.
  - **Projetos:** regra nova `domain/projectDeadline.ts` (com teste); prazo futuro em `milestone`, entregue (100%) em `positive` com "Entregue", atrasado/vence hoje em `urgent`; barras com `bg-track-striped` e verdes quando entregues. `Tag` ganhou os tons `milestone` e `positive`.
  - **`/agenda`:** `CalendarSidebar` (desktop) marca os dias em dia com `monthMarks`, como o Painel.
  - **Refinamento:** `EmptyState` com ícone num círculo `accent-tint` de 40px; o "+" do `Fab` gira 45° com a captura aberta (só com movimento permitido).
  - **Fora desta rodada:** risco animado da esquerda para a direita (pede pseudo-elemento por linha ou degradê, que o `DESIGN.md` proíbe).
- **Calendário `/agenda`:** falta a etapa 8 do Claude Code (`TODO(domain)` `buildSlotSelection` em `calendarViewModel.ts` → `domain/blocks.ts`).
- **Pendências da auditoria UX/UI (`P3` esforço `M`):** `[B-13]` subtarefas inline em `TaskEditor.tsx`, `[D-13]` links autolinked em `NoteEditor.tsx`, `[C-06]` (opcional `domain/habits.ts`).
- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`).

## Próximos passos

1. ~~**Aprovação e merge do Painel `/painel`.**~~ Feito: juntado na `main` no PR #3.
2. **Levar o visual novo e a paleta para todo o app + ligar `dayPlan` em Hoje:** implementado no branch `claude/admiring-davinci-fngej7` (ver "Em andamento"). Falta o Rafael aprovar o preview da Vercel, juntar na `main` e apagar a branch; depois, validar no celular (lista abaixo).
3. **Calendário `/agenda` etapa 8 (`domain/blocks.ts`, Claude Code):** mover `buildSlotSelection` (`calendarViewModel.ts`) para `domain/blocks.ts` com testes.
4. Tratar os pendentes da auditoria UX/UI quando oportuno (`[B-13]`, `[D-13]`, `[C-06]`).
5. Fila depois do painel/visual: histórico de foco (tabela nova no Dexie + backup).
6. Rodar a validação real no Android Chrome listada abaixo.

## Sem validar no celular (Android, Chrome)

- **Paleta em todo o app:** verde dos checkboxes e do anel 100% de Hoje no sol e no escuro, tags `milestone`/`positive` em Projetos e barras listradas em 390px, giro do "+" do FAB com a captura aberta.

- **Painel `/painel`:** leitura de `Projetos no tempo` em 390px, barras da `Semana`, toque nas células do `Mês` (`44px`) e contraste de `positive-tint`/`milestone` no sol/escuro.
- **Calendário `/agenda`:** rolagem 24h, toque em blocos curtos, `QuickBlockSheet` pela grade e contraste da pílula `milestone`.
- **Toast no topo & `NoteToolbar`:** posição sob `safe-area-inset-top` e legibilidade de `danger`.
- **Pílula de foco & `TabBar`:** posicionamento com FAB/safe area e toque em `SegmentedControl`/`Chip` em 390px.
- **PWA instalado, modo escuro, ciclo do dia & push:** `theme-color`, sem flash claro, teclado sobre `BottomSheet`, virada da meia-noite com app aberto, backup JSON e entrega real de lembrete Web Push (conferir nos logs se `api/reminders-deliver.ts` vai para a implantação de produção).
