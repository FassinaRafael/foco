# Agora dentro do card (Hoje e lista da Agenda)

Aprovado pelo Rafael em 2026-12-17 (ideia A de três; esboço "Linha do agora no foco").

## Problema

Às 10:15, com a Academia das 09:30 às 10:30, a linha do agora aparecia **depois** do card da
Academia, como se o evento já tivesse acabado. Em Hoje, `buildTodayTimeline` punha a linha antes
do primeiro evento que ainda ia começar; na lista da Semana no celular, `buildDayAgenda` ordenava
o marcador pelo minuto atual, depois do início do evento. A grade de horas (Dia e Semana larga) é
proporcional e já estava certa.

## Regra

- Um evento está **acontecendo** quando tem fim próprio e `início <= agora < fim`
  (`eventProgress` em `domain/calendar.ts`). Evento de dia todo ou sem fim não conta.
- Enquanto algum evento do dia está acontecendo, a lista **não mostra a linha solta**. O card do
  evento mostra o agora: depois do horário, "faltam 15 min" (`formatRemaining`, arredondado para
  cima, mínimo "falta 1 min") em `accent-text` semibold, e uma barra de 3px na borda de baixo
  (`ProgressEdge`: `track` com preenchimento `accent` até agora). A pílula "agora"/"Agora" continua.
- Sem evento acontecendo, a linha fica onde já ficava: antes do próximo evento, ou no fim.
- Dois eventos ao mesmo tempo: cada um ganha a sua barra.
- Leitores de tela: o rótulo do card ganha ", em andamento, faltam 15 min"; a barra é `aria-hidden`.
- A barra atualiza a cada minuto (`useNow`). Sem animação.

## Fora

A grade de horas (`TimeGrid`, `CalendarNowLine`) e o Painel não mudam.
