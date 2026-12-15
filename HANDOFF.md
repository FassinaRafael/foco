# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Antigravity (telas da `/agenda` no branch `feat/calendar-redesign`, PR para `main`, aguardando aprovação do preview da Vercel), 2026-12-15

## Em andamento

- **Calendário `/agenda` (etapas 2–7 e 9) pronto no branch `feat/calendar-redesign` (PR para `main`, sem merge):**
  - **Telas e componentes:** `CalendarPage`, `CalendarSidebar`, `CalendarHeader`, `WeekDayStrip`, `TimeGrid` (1 ou 7 colunas, sobreposição por `lane/lanes`, cabeçalho sticky), `EventBlock`, `CalendarNowLine` (`milestone`), `MonthGrid`, `MiniMonth` (pronto para reuso em `/painel`), `DayEventList`, `EventDetails` (Focar, Editar, Excluir + Desfazer) e `Dialog` em `src/components/ui/Dialog.tsx`.
  - **Regras consumidas de `src/domain/calendar.ts`:** `weekDays`, `monthGrid`, `shiftPeriod`, `visibleDays`, `isDayVisible`, `eventsByDay`, `layoutDayEvents`, `nowLinePosition` e `initialScrollMinute` com `useNow()`. `NowLine` e `BlockTimeline` unificados em `milestone`.
  - **Entrada em Hoje:** título `"Agenda"` (com chevron) e link `"Ver calendário"` em `AgendaSection.tsx`.
  - **Pendente para etapa 8 (Claude Code em `domain/blocks.ts`):** `calendarViewModel.ts` marca `// TODO(domain): move slot window helper to domain/blocks.ts (etapa 8 of calendar spec)` (`buildSlotSelection`) para mover a função de janela por minuto tocado para `domain/blocks.ts` com testes.
  - **Sem validar no celular:** rolagem 24h, toques em blocos curtos, `QuickBlockSheet` tocando na grade e contraste da pílula `milestone` no sol/escuro.
- **Paleta aprovada e integrada na `main` (Opção 2 — Esmeralda & Terracota, 2026-12-15):**
  - Tokens `positive*` (`#127A5E` / `#E0F4EE` / `#0C5A45` no claro; `#158063` / `#132F28` / `#7ADCC0` no escuro), `milestone*` (`#C05418` / `#FDEEE5` / `#913B0E` no claro; `#C05418` / `#382014` / `#F8B58F` no escuro) e utilidade `bg-track-striped` em `src/styles/theme.css`. Contraste AA validado em claro e escuro.
  - Regras em `DESIGN.md` e `AGENTS.md`: `milestone` unifica o **"agora"** (`NowLine` de Hoje, `/agenda` e linha de hoje da timeline de `/painel`) e os prazos; `positive` entra nos checkboxes concluídos de Hoje, no Painel/Calendário e no anel de progresso de Hoje **apenas em 100%** (enquanto `< 100%` segue em `accent`); listras diagonais (`bg-track-striped`) só nas partes vazias de barras de progresso e da timeline (fora disso, `bg-track` liso).
  - Capturas de referência em `docs/references/palette/` (`dashboard-mobile-light.png`, `dashboard-mobile-dark.png`, `dashboard-desktop-light.png`, `today-mobile-light.png`, `today-mobile-dark.png`). Falta ainda aplicar `positive` aos checkboxes concluídos de Hoje e anel 100% (`NowLine` e `BlockTimeline` já usam `milestone` em `feat/calendar-redesign`).

- **Integrado na `main` (2026-12-15), falta validar no celular:**
  - **Correções da auditoria UX/UI** (55 achados corrigidos em 5 áreas + 404/tema escuro/contraste AA/alvos `>= 44px`, 46 arquivos / 356 testes verdes): ver `docs/audits/2026-12-15-ux-audit.md`.
  - **Focar a partir de qualquer tarefa** (spec `docs/specs/2026-12-15-focus-from-any-task.md`): botão "Focar"/"Ajustar foco" no detalhe da tarefa, painel único no layout (`FocusLauncherProvider`) com aviso de substituição e pílula de foco em toda tela menos Hoje.
  - **Concluídas hoje** (spec `docs/specs/2026-12-15-today-done.md`): "Tarefas" só com abertas, seção recolhida "Concluídas hoje", progresso que não encolhe ao concluir atrasada/sem data.
  - **Toast no topo e vermelho destrutivo** (spec `docs/specs/2026-12-15-toast-and-danger.md`): toast como card do app no topo (`z-50`); tokens `danger*`; `Button` com `danger` e `danger-text`.
  - **Lembretes de hábito em produção (`main`):** backend validado com inscrição falsa (`api/reminders*` + fila + FCM), faltando teste real de push no aparelho.
    - Atenção: no preview da branch, a fila ficou presa a uma implantação antiga (`dpl_5scm…`), mesmo com deploys novos. Em produção a primeira versão recebeu certo; depois de mudar `api/reminders-deliver.ts`, confira nos logs (`environment=production`) que a entrega vai para a implantação nova.
- **Pendências da auditoria UX/UI (`P3` esforço `M`, não implementadas nesta rodada):**
  - **`[B-13]`** Subtarefas em `TaskEditor.tsx` (`/tarefas/:taskId`) ainda não têm link (`/tarefas/:id`) nem ação para editar/remover inline.
  - **`[D-13]`** Links autolinked em `NoteEditor.tsx` permanecem com `openOnClick: false` e sem controle contextual de abertura segura.
  - **Dispensado (`[A-08]`):** título `"Novo bloco"` em `QuickBlockSheet.tsx` mantido conforme o `DESIGN.md`.
- **Tarefa em `domain/` para o Claude Code:**
  - **`[C-06]` (opcional futuro):** Avaliar cálculo unificado de sequência no resumo de `/habitos` em `domain/habits.ts` caso se deseje combinar hábitos diários e semanais (`timesPerWeek`) numa única métrica sem perder a unidade (atualmente `HabitsPage.tsx` usa fallback semanal quando não há sequência diária).
- Fila depois do calendário: histórico de foco (tabela nova no Dexie + backup).
- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`).

## O que mudou (Rodada UX/UI 2026-12-15)

- **Relatório completo:** `docs/audits/2026-12-15-ux-audit.md` (58 achados únicos: 55 corrigidos, 1 dispensado `[A-08]`, 2 pendentes `[B-13]`/`[D-13]`).
- **Transversal & Tema:** página 404 (`NotFoundPage`), contraste AA no modo escuro (`--color-accent: #5e6ad2` para `4.70:1` em botões primários), `TabBar` oculta em `/projetos/novo`, padding/largura de `FocusPill` sem reserva de FAB em `Welcome`/`/ajustes`, desfazer de backup/limpeza migrado para `ToastProvider` com `markWelcomeSeen()`, erros em `text-danger`, alvos `>= 44px` em `Chip`/`SegmentedControl` + setas do teclado, `prefers-reduced-motion: reduce` em transições e pluralização/ordenação Segunda→Domingo em `backup.ts` e `formatters.ts`.
- **Hoje, Projetos, Hábitos e Notas:** contenção de títulos/chips contínuos em `390px`, `QuickCapture` resetando aba + envio com `Enter` + trava de duplo toque, `QuickBlockSheet` com foco seguro sem abrir teclado virtual, `TaskEditor` com título multilinha sem salvar vazio, fallback de deep link, picker de data sem corte e subtarefa com `Esc`/cancelar, exclusão de nota com `Toast` Desfazer, seletor de projeto em `BottomSheet`, `NoteToolbar` com indicador de overflow e `safe-area-inset-top`, checkbox de lista `>= 44px`, estado vazio limpo em `/habitos` e `/notas`, e acessibilidade ARIA em calendário/tira semanal de hábitos.

## Próximos passos

1. **Features primeiro, visual depois** (decisão do Rafael, 2026-12-15).
2. **Calendário `/agenda` (`feat/calendar-redesign`):** etapas 2–7 e 9 prontas aguardando aprovação do Rafael no preview da Vercel e a etapa 8 (`domain/blocks.ts`, Claude Code) antes ou depois do merge.
3. **Aplicar o restante da paleta em Hoje:** levar `positive` para os checkboxes concluídos e o anel de progresso apenas em 100% em Hoje (`NowLine` já mudou para `milestone` em `feat/calendar-redesign`).
4. **Painel `/painel`** (pedido do Rafael, 2026-12-15). Spec em `docs/specs/2026-12-15-dashboard.md`, imagem em `docs/references/dashboard/`. Ordem: (a) paleta já na `main`; (b) **Claude Code** faz `domain/dashboard.ts` e liga `dayPlan` em Hoje sem mudar o resultado; (c) **Antigravity** faz as telas num branch `feat/dashboard` (etapas 2 a 7), aplicando a Opção 2 (`positive*`, `milestone*`, `bg-track-striped`). Merge só depois do Rafael aprovar o preview.
   - **Relação com o calendário:** a paleta já está na `main`; o `MiniMonth` é um só para `/agenda` e `/painel` (quem chegar primeiro cria, o outro reaproveita). A linha de agora de `/agenda` e os marcos de prazo usam `milestone` (junto com a `NowLine` de Hoje e a linha de hoje de `/painel`).
5. Tratar os pendentes da auditoria UX/UI quando oportuno (`[B-13]`, `[D-13]` e eventual métrica `[C-06]` em `domain/habits.ts`).
6. Depois das features: aproximar o visual do foco e da agenda do vídeo de referência.
7. Rodar a validação real no Android Chrome listada abaixo e anotar eventuais ajustes finos de uso.

## Sem validar no celular (Android, Chrome)

- **Toast no topo:** posição abaixo do entalhe/status bar (`safe-area-inset-top`) e leitura de `danger` no claro e no escuro.
- **`NoteToolbar` sticky:** alinhamento real com `top-[env(safe-area-inset-top)]` ao rolar uma nota longa no aparelho com entalhe.
- **Pílula de foco e `TabBar`:** posição acima das abas ao lado do FAB (e largura total em `/ajustes`), rodapé com safe area nas telas sem abas, legibilidade do `TabBar` (`bg-surface-glass` + `backdrop-blur-md`) e toque em `SegmentedControl` e `Chip` em `390px`.
- **PWA instalado e modo escuro:** instalar o PWA, conferir `theme-color`, ausência de flash claro ao abrir, respeito a `prefers-reduced-motion` no aparelho e contraste dos inputs nativos de data/hora.
- **Layout móvel e ciclo do dia:** teclado virtual sobre o `BottomSheet` rolável (`max-h-[85dvh]`), safe area inferior, persistência após fechar o app e virada da meia-noite com o app aberto.
- **Backup e atualização:** exportação/importação de JSON no PWA instalado e recebimento de novo deploy ao reabrir (conferir commit em Ajustes → Sobre).
- **Lembretes de hábito (Web Push):** chegada com o app fechado, atraso real (até 15 min no plano Hobby), toque abrindo o hábito, botão "Feito" marcando sem abrir o app e supressão quando já feito.
