# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Rodada de auditoria e correções UX/UI (55 achados corrigidos em 5 branches + validação combinada local), 2026-12-15

## Em andamento

- **Branches prontas aguardando revisão/merge (validadas localmente em conjunto com 0 conflitos, 46 arquivos / 356 testes verdes):**
  - `fix/ux-today` (Hoje, `QuickCapture`, `QuickBlockSheet`, `EventForm`, `TaskRow`, `EventCard`, `UpNextCard`, `FocusSheet`)
  - `fix/ux-projects` (Projetos e Tarefas, `ProjectForm`, `ProjectDetailPage`, `ProjectsPage`, `TaskEditor`)
  - `fix/ux-habits` (Hábitos, `HabitForm`, `HabitRow`, `HabitDetailPage`, `HabitEditPage`, `HabitsPage`, `WeekStrip`, `MonthCalendar`, `Heatmap`)
  - `fix/ux-notes` (Notas, `NoteEditor`, `NoteEditorPage`, `NoteToolbar`, `NoteCard`, `NotesPage`, `noteContent.css`, `notesRepo`)
  - `fix/ux-transversal` (Transversal: 404 `NotFoundPage`, contraste `accent` escuro, `TabBar`/`RootLayout`, `FocusPill`, `ToastProvider` em `SettingsPage`, hit-areas `>= 44px`, `formatters.ts` e `backup.ts`)
  - `docs/ux-audit-handoff` (Relatório consolidado `docs/audits/2026-12-15-ux-audit.md` + este `HANDOFF.md`)
- **Itens pendentes da auditoria UX/UI (P3 esforço M):**
  - **`[B-13]`** Subtarefas em `TaskEditor.tsx` ainda não têm link (`/tarefas/:id`) nem ação para editar/remover inline.
  - **`[D-13]`** Links autolinked em `NoteEditor.tsx` permanecem com `openOnClick: false` e sem controle contextual de abertura segura.
- **Tarefa em `domain/` para o Claude Code:**
  - **`[C-06]` (opcional futuro):** Avaliar cálculo unificado de sequência no resumo de `/habitos` em `domain/habits.ts` caso se deseje combinar hábitos diários e semanais (`timesPerWeek`) numa única métrica sem perder a unidade.
- **Na `main` (2026-12-15), aguardando validação no celular:**
  - **Focar a partir de qualquer tarefa**, **Concluídas hoje** e **Toast no topo + vermelho destrutivo** (`FocusLauncherProvider`, `FocusPill`, `CollapsibleTasksSection`, `danger*`).
  - **Lembretes de hábito em produção (`main`):** backend validado com inscrição falsa (`api/reminders*` + fila + FCM), faltando teste real de push no aparelho.
- Fila depois do calendário: histórico de foco (tabela nova no Dexie + backup).
- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`).

## O que mudou (Rodada UX/UI 2026-12-15)

- **Relatório completo:** `docs/audits/2026-12-15-ux-audit.md` (58 achados únicos: 55 corrigidos, 1 dispensado `[A-08]`, 2 pendentes `[B-13]`/`[D-13]`).
- **Transversal & Tema:** página 404 (`NotFoundPage`), contraste AA no modo escuro (`--color-accent: #5e6ad2` para `4.70:1` em botões primários), `TabBar` oculta em `/projetos/novo`, padding/largura de `FocusPill` sem reserva de FAB em `Welcome`/`/ajustes`, desfazer de backup/limpeza migrado para `ToastProvider` com `markWelcomeSeen()`, erros em `text-danger`, alvos `>= 44px` em `Chip`/`SegmentedControl` + setas do teclado, `prefers-reduced-motion: reduce` em transições e pluralização/ordenação Segunda→Domingo em `backup.ts` e `formatters.ts`.
- **Hoje, Projetos, Hábitos e Notas:** contenção de títulos/chips contínuos em `390px`, `QuickCapture` resetando aba + envio com `Enter` + trava de duplo toque, `QuickBlockSheet` com foco seguro sem abrir teclado virtual, `TaskEditor` com título multilinha sem salvar vazio, fallback de deep link, picker de data sem corte e subtarefa com `Esc`/cancelar, exclusão de nota com `Toast` Desfazer, seletor de projeto em `BottomSheet`, `NoteToolbar` com indicador de overflow e `safe-area-inset-top`, checkbox de lista `>= 44px`, estado vazio limpo em `/habitos` e `/notas`, e acessibilidade ARIA em calendário/tira semanal de hábitos.

## Próximos passos

1. Revisar e aprovar os PRs das 5 branches `fix/ux-*` + `docs/ux-audit-handoff` para merge na `main`.
2. **Próxima feature: tela de calendário `/agenda`** (spec em `docs/specs/2026-12-15-calendar.md`, referências em `docs/references/calendar/`). **Antigravity** faz as telas em `feat/calendar-redesign` (etapas 2–7 e 9); **Claude Code** faz `domain/calendar.ts` e ajuste em `blocks.ts` (etapas 1 e 8).
3. Depois das features: polimento visual do foco e da agenda conforme vídeo de referência.
4. Rodar a validação real no Android Chrome listada abaixo e anotar eventuais ajustes finos de uso.

## Sem validar no celular (Android, Chrome)

- **Toast no topo:** posição abaixo do entalhe/status bar (`safe-area-inset-top`) e leitura de `danger` no claro e no escuro.
- **`NoteToolbar` sticky:** alinhamento real com `top-[env(safe-area-inset-top)]` ao rolar uma nota longa no aparelho com entalhe.
- **Pílula de foco e `TabBar`:** posição acima das abas ao lado do FAB (e largura total em `/ajustes`), rodapé com safe area nas telas sem abas, legibilidade do `TabBar` (`bg-surface-glass` + `backdrop-blur-md`) e toque em `SegmentedControl` e `Chip` em `390px`.
- **PWA instalado e modo escuro:** instalar o PWA, conferir `theme-color`, ausência de flash claro ao abrir, respeito a `prefers-reduced-motion` no aparelho e contraste dos inputs nativos de data/hora.
- **Layout móvel e ciclo do dia:** teclado virtual sobre o `BottomSheet` rolável (`max-h-[85dvh]`), safe area inferior, persistência após fechar o app e virada da meia-noite com o app aberto.
- **Backup e atualização:** exportação/importação de JSON no PWA instalado e recebimento de novo deploy ao reabrir (conferir commit em Ajustes → Sobre).
- **Lembretes de hábito (Web Push):** chegada com o app fechado, atraso real (até 15 min no plano Hobby), toque abrindo o hábito, botão "Feito" marcando sem abrir o app e supressão quando já feito.
