# Plano: Telas do calendário (`/agenda`)

Implementação das telas e componentes de `/agenda` no branch `feat/calendar-redesign` (etapas 2 a 7 e 9 de [`docs/specs/2026-12-15-calendar.md`](../specs/2026-12-15-calendar.md)), usando integralmente as regras puras de `src/domain/calendar.ts` (etapa 1, do Claude Code) e a paleta Esmeralda & Terracota (`positive*`, `milestone*`) aprovada no `DESIGN.md`.

## Etapas e commits

1. **Tokens, `Dialog`, formatadores e "agora" em `milestone`:**
   - Tokens de grade e largura em `src/styles/theme.css` (`hour`, `hour-lg`, `time-gutter`, `calendar-sidebar`, `container-calendar`).
   - `RootLayout` abrindo `max-w-calendar` na rota `/agenda`.
   - `useMediaQuery` (`src/lib/useMediaQuery.ts`) e primitivo `Dialog` (`src/components/ui/Dialog.tsx`) para desktop, com foco preso, `Esc` e retorno de foco.
   - Formatadores de calendário em `src/pages/formatters.ts` + testes em `formatters.test.ts` (`formatCalendarDayTitle`, `formatCalendarMonthTitle`, `formatCalendarDayColumn`, `formatTimezoneOffset`, `formatEventDetailsDate`).
   - Unificação de `NowLine` e `BlockTimeline` para `milestone` / `milestone-tint` / `milestone-text`.
2. **Cabeçalho, faixa semanal e grade de horas (`src/components/calendar/`):**
   - `CalendarHeader`, `WeekDayStrip`, `EventBlock`, `CalendarNowLine` e `TimeGrid` (1 coluna no Dia, 7 na Semana; sobreposição em `lane/lanes`; cabeçalho sticky; rolagem inicial sem animação; alvos >= 44px; `milestone` para agora).
3. **Mini-calendário, lista do dia, vista Mês e painel de detalhes:**
   - `MiniMonth` (reaproveitável por `/painel`, com semana em foco em faixa, dia com anel, dias com evento/prazo), `DayEventList` (eventos passados riscados), `MonthGrid` (mensal desktop e pontos + lista no mobile), `EventDetails` (Focar, Editar, Excluir) e extensão retrocompatível de `QuickBlockSheet` para dia/hora tocados.
4. **Página `/agenda`, lateral desktop, rota e entrada em Hoje:**
   - `CalendarPage`, `CalendarSidebar` e `calendarUrl.ts` (`?data`, `?vista`, atalhos `←` / `→` / `t`, toast Desfazer na exclusão, Focar via `useFocusLauncher()`, clique em slot vazio no `QuickBlockSheet`).
   - Rota `/agenda` em `src/app/routes.tsx` e link "Agenda" / "Ver calendário" em `src/pages/Today/AgendaSection.tsx`.
5. **Testes e documentação:**
   - `src/app/routes.test.tsx` + `src/pages/Calendar/CalendarPage.test.tsx`.
   - Atualização de `DESIGN.md`, `AGENTS.md` e `HANDOFF.md` (incluindo o TODO da etapa 8 para `domain/blocks.ts`).

## Critérios de verificação

- `npm run typecheck`, `npm run lint`, `npm run test` e `npm run build` verdes.
- Inspeção visual no preview da Vercel em 390×844 e 1280×800, claro e escuro, cobrindo Dia, Semana, Mês, lateral desktop e painel de detalhes.
