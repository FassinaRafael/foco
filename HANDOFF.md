# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Swarm (`feat/design-upgrade`), 2026-12-15

## Em andamento

- Branch `feat/design-upgrade` (a partir da `main`): polimento visual completo do app implementado e validado nos checks automatizados; aguardando verificação final, commit/push na branch e revisão para merge na `main`.
- Lembretes de hábito em produção (`main`): backend validado em produção com inscrição falsa (`api/reminders*` + fila + FCM), faltando apenas o teste real no celular.
- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`, deploy na `main`). CI do GitHub Actions verde na `main`.

## O que mudou (`feat/design-upgrade` e base recente da `main`)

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

1. Finalizar verificação, commit/push na `feat/design-upgrade` e abrir/revisar PR para `main`.
2. Rodar a validação real no Android Chrome listada abaixo.

## Sem validar no celular (Android, Chrome)

- **Polimento visual (`feat/design-upgrade`):** legibilidade e desempenho do `TabBar` (`bg-surface-glass` + `backdrop-blur-md`) sobre conteúdo em rolagem, alinhamento e toque do `SegmentedControl` (em Ajustes e Projetos) em viewport de 390px, e respeito a `prefers-reduced-motion` no aparelho.
- **PWA instalado e modo escuro:** instalar o PWA ("Instalar app"), abrir em tela cheia, conferir `theme-color`, ausência de flash claro ao abrir e contraste dos inputs nativos de data/hora.
- **Layout móvel e ciclo do dia:** teclado virtual sobre o `BottomSheet` rolável (`max-h-[85dvh]`), safe area inferior, persistência após fechar o app e virada da meia-noite com o app aberto.
- **Backup e atualização:** exportação/importação de JSON no PWA instalado e recebimento de novo deploy ao reabrir (conferir commit em Ajustes → Sobre).
- **Lembretes de hábito (Web Push):** chegada com o app fechado, atraso real (até 15 min no plano Hobby), toque abrindo o hábito, botão "Feito" marcando sem abrir o app (e atualizando se estiver aberto) e supressão quando já feito.
