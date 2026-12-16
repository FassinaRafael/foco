# Plano: sistema de cores (indigo + verde só no 100%, sem listras)

Spec: [`docs/specs/2026-12-16-color-system.md`](../specs/2026-12-16-color-system.md). Um commit por passo; cada passo tem teste ou captura que o confirma. Nenhuma mudança em `domain/`, `data/` ou rotas.

1. **Progresso e check com uma regra só** — `Checkbox` volta a `accent`. `ProgressBar` ganha o mesmo comportamento do `ProgressRing` (`accent`, verde só quando completo) e perde a prop `striped`/`tone="positive"`; `ProjectCard`, `DailyFocusCard` e `ActiveProjectsSection` deixam de passar listras e verde. Teste: barra a 50% sem verde, a 100% verde, sem `bg-track-striped`; check marcado em `bg-accent`.
2. **"Agora" em indigo** — `NowLine`, `CalendarNowLine`, cabeçalho "Agora · hh:mm" do `TimeGrid`, linha do `BlockTimeline` e linha vertical do `ProjectTimeline` passam de `milestone*` para `accent-text` (linha, ponto e hora em texto, sem pílula nem halo). Ajustar os testes que procuram `bg-milestone-tint` no agora.
3. **"Hoje" com um estilo** — número `text-accent-text font-semibold` sem fundo em `WeekChart`, eixo do `ProjectTimeline`, `MiniMonth` (sai `todayStyle="solid"`), `MonthGrid` e `WeekDayStrip`. Sai todo `bg-primary text-bg`. Teste de componente para o hoje sem fundo.
4. **Semana do Painel** — passados em `accent-tint`, hoje em `accent`, % como texto, sem pílulas coloridas e sem legenda de bolinhas.
5. **Mês e prazos** — sai o "em dia" do `MiniMonth` (`positiveDays`), do `MonthCard` e da `CalendarSidebar`; legenda só "Prazo"; prazo só pontinho `milestone`; chips terracota de `DayEventList` e `MonthGrid` viram `Tag` neutra com o pontinho; `EventDetails`: "Agora" `accent`, "Concluído" neutro.
6. **Hábitos** — `WeekStrip`, `HabitRow` (trilha) e `MonthCalendar` voltam a `accent`; "Feito hoje" em `accent-tint`; chip de recorde neutro.
7. **Projetos** — `PROJECT_DEADLINE_TONE`: `upcoming` e `delivered` neutros (ícones `Calendar` e `Check`), `urgent` magenta. `Tag` perde os tons `milestone` e `positive`.
8. **Limpeza de tokens e trava no lint** — remover `positive-tint`, `positive-text`, `milestone-tint`, `milestone-text` e a listra do `theme.css`; regra no `eslint.config.js` contra `bg-track-striped` e `bg-primary` em `src/components`/`src/pages`; conferir `h-screen`/`w-full`/`max-w-md` no build.
9. **Documentar** — reescrever a seção 2 (cores) e as partes de Painel/Calendário/Hábitos do `DESIGN.md`; resumo de design e tabela de tokens do `AGENTS.md`; `HANDOFF.md`.
10. **Prévia e aprovação** — capturas de Hoje, Hábitos, Projetos, detalhe do projeto, `/agenda` (dia e mês) e `/painel`, claro e escuro, 390px e desktop; push do branch para gerar o preview da Vercel. **Só depois da aprovação do Rafael:** PR para a `main`, merge quando ele pedir.

Antes de cada push: `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` e revisão do diff.
