# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Antigravity (Painel `/painel` em PR no branch `feat/dashboard`, aguardando aprovação do preview), 2026-12-15

## Em andamento

- **Painel `/painel` (branch `feat/dashboard`, PR aberto para a `main`, aguardando aprovação do preview da Vercel):**
  - **Referências salvas do Stitch:** `docs/references/dashboard/painel-celular-claro.png` e `docs/references/dashboard/painel-celular-escuro.png`.
  - **Domínio novo:** `monthMarks` em `src/domain/dashboard.ts` e formatadores puros em `src/domain/dashboardFormat.ts` (reexportados em `src/pages/formatters.ts`), com testes em `dashboard.test.ts` e `dashboardFormat.test.ts`.
  - **Telas e componentes burros:** `DashboardPage` (`max-w-calendar` em 2 colunas no desktop `>= 1024px`, ordem empilhada no celular, fundo liso `bg-bg`), `DashboardCard`, `DailyFocusCard` (frase em `text-body-strong text-primary`, barra `bg-positive` + `bg-track-striped`), `WeekChart` (`animate-bar-grow` 250 ms desligada em movimento reduzido, eixos desktop), `ProjectTimeline` (linha de hoje unificada em `milestone`, faixa dupla `bg-accent`/`bg-accent-tint`, entregue em `positive`, atrasado em `urgent`), `ActiveProjectsSection` (fundos `bg-surface`), `MonthCard` reutilizando `MiniMonth` (pílula `bg-primary text-bg` para hoje, legenda Em dia / Prazo / Hoje, alvos 44 px, clique leva a `/agenda?data=AAAA-MM-DD`).
  - **Entrada em Hoje (sem alterar cálculo ou cores de Hoje):** botão `Painel` (`LayoutDashboard`) no cabeçalho e link `"Ver semana"` em `ProgressCard.tsx`. `dayPlan` **ainda não foi ligado em `TodayPage.tsx`** propositalmente.
  - **Sem validar no celular:** toques no `MiniMonth` e barras do `ProjectTimeline` em 390px, contraste no sol/escuro e altura do gráfico semanal.
- **Calendário `/agenda` integrado na `main` (2026-12-15, falta validar no celular):**
  - Etapas 2–7 e 9 na `main`; falta a etapa 8 do Claude Code (`TODO(domain)` `buildSlotSelection` em `calendarViewModel.ts` → `domain/blocks.ts`).
- **Paleta aprovada (Opção 2 — Esmeralda & Terracota) na `main`:**
  - Tokens `positive*`, `milestone*` e `bg-track-striped` ativos em `/agenda` e `/painel`. Ainda faltam as demais telas (incluindo checkboxes concluídos e anel 100% em Hoje).
- **Pendências da auditoria UX/UI (`P3` esforço `M`):** `[B-13]` subtarefas inline em `TaskEditor.tsx`, `[D-13]` links autolinked em `NoteEditor.tsx`, `[C-06]` (opcional `domain/habits.ts`).
- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`).

## Próximos passos

1. **Aprovação e merge do Painel `/painel`:** após o Rafael aprovar o preview da Vercel no PR de `feat/dashboard`, juntar na `main` e apagar a branch.
2. **Levar o visual novo e a paleta para todo o app + ligar `dayPlan` em Hoje** (próxima etapa combinada com o Rafael):
   - Ligar `dayPlan` em `TodayPage.tsx` no lugar do cálculo inline do `ProgressCard` (sem mudar os números).
   - Aplicar `positive` nos checkboxes concluídos de Hoje e no anel de progresso de Hoje **apenas em 100%** (ficando `accent` abaixo disso), além do refinamento visual de `docs/ui-refinement.md`.
3. **Calendário `/agenda` etapa 8 (`domain/blocks.ts`, Claude Code):** mover `buildSlotSelection` (`calendarViewModel.ts`) para `domain/blocks.ts` com testes.
4. Tratar os pendentes da auditoria UX/UI quando oportuno (`[B-13]`, `[D-13]`, `[C-06]`).
5. Fila depois do painel/visual: histórico de foco (tabela nova no Dexie + backup).
6. Rodar a validação real no Android Chrome listada abaixo.

## Sem validar no celular (Android, Chrome)

- **Painel `/painel`:** leitura de `Projetos no tempo` em 390px, barras da `Semana`, toque nas células do `Mês` (`44px`) e contraste de `positive-tint`/`milestone` no sol/escuro.
- **Calendário `/agenda`:** rolagem 24h, toque em blocos curtos, `QuickBlockSheet` pela grade e contraste da pílula `milestone`.
- **Toast no topo & `NoteToolbar`:** posição sob `safe-area-inset-top` e legibilidade de `danger`.
- **Pílula de foco & `TabBar`:** posicionamento com FAB/safe area e toque em `SegmentedControl`/`Chip` em 390px.
- **PWA instalado, modo escuro, ciclo do dia & push:** `theme-color`, sem flash claro, teclado sobre `BottomSheet`, virada da meia-noite com app aberto, backup JSON e entrega real de lembrete Web Push (conferir nos logs se `api/reminders-deliver.ts` vai para a implantação de produção).
