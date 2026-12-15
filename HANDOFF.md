# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude (spec do painel e prompt da paleta nova), 2026-12-15

## Em andamento

- **Na `main` (2026-12-15), falta validar no celular:**
  - **Focar a partir de qualquer tarefa** (spec `docs/specs/2026-12-15-focus-from-any-task.md`): botão "Focar"/"Ajustar foco" no detalhe da tarefa, painel único no layout (`FocusLauncherProvider`) com aviso de substituição e pílula de foco em toda tela menos Hoje.
  - **Concluídas hoje** (spec `docs/specs/2026-12-15-today-done.md`): "Tarefas" só com abertas, seção recolhida "Concluídas hoje", progresso que não encolhe ao concluir atrasada/sem data.
  - **Toast no topo e vermelho destrutivo** (spec `docs/specs/2026-12-15-toast-and-danger.md`): toast como card do app no topo (`z-50`); tokens `danger*`; `Button` com `danger` e `danger-text`.
- Fila depois do calendário: histórico de foco (tabela nova no Dexie + backup).
- **Sessões de foco, blocos arrastáveis e microinterações** na `main` (merge `fbc40f9`) e **validadas no celular** pelo Rafael em 2026-12-15. Spec `docs/specs/2026-12-15-focus-sessions.md`, plano `docs/plans/2026-12-15-focus-sessions.md`. Card "A seguir" com timer vivo em Hoje, anel de duração arrastável, sheet "Novo bloco" com linha do tempo arrastável, "+1" no progresso, check desenhado e bottom sheet que fecha arrastando. O visual ainda não está igual ao vídeo de referência: polimento fica para depois das próximas features.

- Upgrade de design mobile (baseado em `docs/ui-refinement.md` e nas decisões da proposta visual) integrado na `main` (publicado em produção pela Vercel).
- Lembretes de hábito em produção (`main`): backend validado em produção com inscrição falsa (`api/reminders*` + fila + FCM), **faltando o teste no celular** (notificação de verdade).
  - Atenção: no preview da branch, a fila ficou presa a uma implantação antiga (`dpl_5scm…`), mesmo com deploys novos. Em produção a primeira versão recebeu certo; depois de mudar `api/reminders-deliver.ts`, confira nos logs (`environment=production`) que a entrega vai para a implantação nova.
- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`, deploy a cada push na `main`). CI do GitHub Actions verde na `main`.

## O que mudou

- **Tokens, elevação e movimento (`src/styles/theme.css`, `src/styles/index.css`)**:
  - Novos tokens de cor (claro + `:root.dark`): `surface-dim`, `surface-glass`, `heat-1`, `heat-2`; `track` claro ajustado para `#E7EAF0`.
  - Novas utilidades de sombra: `shadow-hairline` (cards, linhas ativas, badges de contagem, opção ativa do `SegmentedControl`) e `shadow-fab` (highlight + sombra índigo no claro / mais profunda no escuro); `shadow-float` + `border-t border-border-subtle` nos bottom sheets.
  - Animações de entrada (`.animate-scrim-in`, `.animate-sheet-up`, `.animate-toast-in`) desativadas automaticamente com `prefers-reduced-motion: reduce`, além de ajuste de contraste dos pickers nativos `date`/`time` no claro e escuro.
- **Primitivos de UI (`src/components/ui/`)**:
  - Novo `SegmentedControl` (`tablist`/`radiogroup`, opção ativa com `bg-surface shadow-hairline`).
  - `TabBar` com `bg-surface-glass backdrop-blur-md` e pílula `accent-tint` no ícone ativo.
  - `ProgressBar` (segmentado para `1..12`) e `ProgressRing` (segmentado para `1..20`, próximo segmento em `accent-tint`).
  - `Section` (`count` em pílula fora do `<h2>`), `Chip` (`count` opcional + escala de toque), `Tag` (`dot` e `icon` opcionais) e `BottomSheet` rolável (`max-h-[85dvh] overflow-y-auto overscroll-contain`).
- **Telas e componentes de área**:
  - **Hoje & Agenda:** saudação por horário (`formatGreeting`), `ProgressRing` segmentado com resumo de tarefas/hábitos, `Section` com contagem, `TaskRow` concluída recuada (`bg-transparent border border-border-subtle`), `EventCard` com `surface-dim` para eventos passados + duração/countdown relativo, `NowLine` com pílula de horário, `Welcome` com ícone do app e `QuickCapture` refinado.
  - **Hábitos & Projetos:** `WeekStrip` com letra acima do círculo + `Check`, `HabitRow` com trilha de 7 dias, `Heatmap` com cabeçalho de meses, anel no dia atual e células futuras vazadas, `ProjectsPage` com `SegmentedControl` de status + contadores por área + `AreaGroup` com ícones e `ProjectCard` com `ProgressBar` segmentado.
  - **Notas & Ajustes:** `NoteCard` com badge de fixada e `shadow-hairline`, contadores por área em `NotesPage`, e `AppearanceSection` trocando o bottom sheet por `SegmentedControl` inline (`Sistema` / `Claro` / `Escuro`).
- **Base funcional já presente na `main`**: modo escuro (`foco_theme_v1` + anti-FOUC), notas ricas (TipTap), tarefas sem data, hábitos vinculados a projetos, áreas personalizadas (Dexie v2 / backup v2), onboarding `Welcome`, desfazer em exclusões (`ToastProvider`), eventos locais e lembretes de hábito por Web Push.

## Próximos passos

1. **Features primeiro, visual depois** (decisão do Rafael, 2026-12-15).
2. **Próxima feature: tela de calendário `/agenda`** (pedido do Rafael, 2026-12-15). Spec em `docs/specs/2026-12-15-calendar.md`, imagens de referência em `docs/references/calendar/` (abra as 3 antes de começar). **Antigravity** faz as telas num branch `feat/calendar-redesign` (etapas 2 a 7 e 9 da spec); **Claude Code** faz `domain/calendar.ts` e o ajuste do `blocks.ts` (etapas 1 e 8), de preferência antes das telas. Escrever o plano em `docs/plans/` antes de codar. Merge na `main` só depois do Rafael aprovar o preview da Vercel.
3. **Paleta nova: 2 cores além do indigo** (pedido do Rafael, 2026-12-15). **Antigravity** segue `docs/prompts/stitch-palette.md`: propõe 2 ou 3 opções no Stitch (verde para concluído/em dia, laranja para prazos e talvez o "agora") e **para até o Rafael escolher**. Antes da aprovação, nada muda em `theme.css`, `DESIGN.md` ou `AGENTS.md`. Depois dela, num branch `feat/palette`: só tokens, documentação e capturas em `docs/references/palette/`. Pode correr em paralelo ao calendário, porque até a aprovação é só Stitch.
4. **Painel `/painel`** (pedido do Rafael, 2026-12-15). Spec em `docs/specs/2026-12-15-dashboard.md`, imagem em `docs/references/dashboard/`. Ordem: (a) paleta aprovada e no `main`; (b) **Claude Code** faz `domain/dashboard.ts` (pode começar antes da paleta) e liga `dayPlan` em Hoje sem mudar o resultado; (c) **Antigravity** faz as telas num branch `feat/dashboard` (etapas 2 a 7). Merge só depois do Rafael aprovar o preview.
   - **Relação com o calendário:** a spec do calendário continua valendo como está, sem as cores novas. O `MiniMonth` é um só para os dois (quem chegar primeiro cria, o outro reaproveita). Depois da paleta, uma rodada curta leva ao calendário os marcos de prazo em laranja e, se o Rafael aprovar, a linha de agora em laranja (junto com a `NowLine` de Hoje).
5. Depois das features: aproximar o visual do foco e da agenda do vídeo de referência.
6. Rodar a validação real no Android Chrome listada abaixo e anotar eventuais ajustes finos de uso.

## Sem validar no celular (Android, Chrome)

- **Toast no topo:** posição abaixo do entalhe/status bar (safe area de cima) e leitura do vermelho `danger` no claro e no escuro.
- **Pílula de foco:** posição acima das abas ao lado do FAB, no rodapé com safe area nas telas sem abas (detalhe da tarefa) e título longo cortado.
- **Polimento visual:** legibilidade e desempenho do `TabBar` (`bg-surface-glass` + `backdrop-blur-md`) sobre conteúdo em rolagem, alinhamento e toque do `SegmentedControl` (em Ajustes e Projetos) em viewport de 390px, e respeito a `prefers-reduced-motion` no aparelho.
- **PWA instalado e modo escuro:** instalar o PWA ("Instalar app"), abrir em tela cheia, conferir `theme-color`, ausência de flash claro ao abrir e contraste dos inputs nativos de data/hora.
- **Layout móvel e ciclo do dia:** teclado virtual sobre o `BottomSheet` rolável (`max-h-[85dvh]`), safe area inferior, persistência após fechar o app e virada da meia-noite com o app aberto.
- **Backup e atualização:** exportação/importação de JSON no PWA instalado e recebimento de novo deploy ao reabrir (conferir commit em Ajustes → Sobre).
- **Lembretes de hábito (Web Push):** chegada com o app fechado, atraso real (até 15 min no plano Hobby), toque abrindo o hábito, botão "Feito" marcando sem abrir o app (e atualizando se estiver aberto) e supressão quando já feito.
