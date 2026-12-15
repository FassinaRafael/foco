# Calendário (`/agenda`) — regras de datas — plano de implementação

**Goal:** etapa 1 da spec (`docs/specs/2026-12-15-calendar.md`): funções puras para montar as vistas Dia, Semana e Mês a partir dos eventos, sem telas. O Antigravity consome o módulo no branch `feat/calendar-redesign`.

**Architecture:** um módulo só, `src/domain/calendar.ts`, sem React e sem Dexie. Datas como date keys locais (`src/lib/dates.ts`); instantes comparados em milissegundos; minutos do dia pelo relógio local (o que a grade mostra). `now` sempre por parâmetro.

## Global Constraints

- Semana começa na segunda (`WEEK_STARTS_ON = 1`), com parâmetro para domingo.
- Nunca `toISOString().slice(0, 10)`; testes no fuso `America/Sao_Paulo` (fixo no `vite.config.ts`).
- Fora daqui: telas, formatadores de texto (`pages/formatters.ts`) e o ajuste do `QuickBlockSheet`/`blocks.ts` (etapa 8).

## Review Focus

- Evento que passa da meia-noite aparece nos dois dias, cortado em `[0, 1440]`, com `continuesBefore`/`continuesAfter`.
- Evento sem fim (ou com fim ≤ início) vale 30 min e não invade o dia seguinte.
- Sobreposição: grupos que se tocam dividem a largura com o mesmo `lanes`; eventos que só encostam (fim = início do outro) não se sobrepõem; blocos curtos colidem pela altura mínima.
- Dia com horário de verão antigo (2018-11-04 em São Paulo: meia-noite não existe) continua com 1440 minutos de grade.
- Mês: dia 31 → último dia do mês seguinte; grade com 4 a 6 semanas (ou 6 fixas).

### Task 1: períodos

`startOfWeek`, `weekDays`, `monthGrid`, `shiftPeriod`, `visibleDays`, `isDayVisible`, com testes.

### Task 2: eventos por período

`eventInterval`, `eventsInRange` (eventos que tocam o intervalo, em ordem real de horário), `eventsByDay`, com testes.

### Task 3: layout do dia e linha de agora

`layoutDayEvents` (posição, colunas, passado/em andamento), `nowLinePosition`, `initialScrollMinute`, com testes.

### Task 4: documentação

`AGENTS.md` (camada de dados) e `HANDOFF.md`.
