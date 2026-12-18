# Mudar o dia de um hábito só desta vez

Pedido do Rafael (2026-12-18): a academia é seg, ter, qui e sex; numa sexta sem academia, mandar
a de sexta para sábado só daquela vez, levando junto o evento da Agenda ligado ao hábito. Depois:
mudar pelo hábito ou pela Agenda move o outro lado também.

Desenho aprovado: canvas "Mover um hábito para outro dia no foco" (Entrada, Folha, Depois,
Calendário, claro e escuro).

## Regras (`domain/habitMoves.ts`)

- Só para hábitos de dias da semana (`weekdays`). "Todo dia" não tem para onde ir e "N vezes por
  semana" já é livre.
- `Habit.moves?: { from, to }[]`, sem índice e sem `db.version` nova. `from` é o dia da agenda que
  saiu; `to` é o dia que recebeu.
- Dia efetivo: (dia da semana do hábito e não movido de) ou movido para. `isHabitScheduledOn` e o
  `isScheduledDay` das estatísticas usam isso, então Hoje, a sequência, a taxa e o calendário
  seguem sozinhos.
- O dia que saiu nunca é falta (`habitDayStatus` = `moved`). O dia que recebeu conta como dia
  normal: feito soma, sem fazer quebra.
- Destino: os 6 dias seguintes ao dia que sai, hoje ou depois, sem o hábito ("já tem").
- Origem: um dia efetivo não feito, de 6 dias atrás (um dia da semana que passou sem fazer) até 6
  dias à frente. A folha começa em hoje se ainda falta; senão no último dia perdido; senão no
  próximo.
- Mover de novo um dia que veio de outro muda o destino da mesma mudança; voltar para o dia de
  origem apaga a mudança ("Voltar para sexta").

## Evento da Agenda (`data/repositories/habitMovesRepo.ts`)

- `moveHabitDay(habitId, from, to, { moveEvents, shiftMinutes })`, numa transação, com retrato
  para Desfazer (`undoHabitMove`).
- Evento de um dia só: muda de dia (mesmo horário, ajustável em passos de 15 min) e guarda
  `habitMove.from`.
- Evento que repete: o dia sai da série (`skipDates`) e uma cópia de um dia vai para o destino com
  `habitMove { from, seriesId }`. A cópia que volta para o dia da série é apagada e o dia volta à
  série.
- Editar a data de um evento de um dia só ligado ao hábito (`EventEditPage`) leva o hábito junto
  (`planEventHabitMove` + `saveEventMovingHabit`). Dia que já tem o hábito: o formulário não salva.
  Dia feito, dia no passado ou dia fora da agenda do hábito: o evento muda sozinho.
- Editar um evento que repete continua mudando a série toda sem mexer nos dias do hábito.
  Excluir o evento não desfaz a mudança do hábito.

## Lembrete

- `buildReminderPlan`: o cron ganha o dia da semana de um dia recebido nos próximos 6 dias; o dia
  que saiu ganha `skipUntil` no próprio dia.
- O service worker fica quieto num dia que não é efetivo (`buildReminderNotification`), o que
  cobre o dia que saiu e o mesmo dia da semana nas semanas seguintes, até o próximo sync.
- Sem mudança no contrato da API.

## Telas

- Detalhe do hábito: "Mudar o dia desta vez" (texto, ícone `CalendarSync`) acima de "Reservar
  horário na Agenda"; cartão com as mudanças pendentes e "Voltar para sexta"; aviso "Hoje foi para
  amanhã." no lugar de "Hoje não está na agenda".
- Agenda: "Mover para outro dia" no detalhe do evento quando o hábito pode mudar aquele dia.
- Folha `HabitMoveSheet` (`pages/HabitMove/`): chips "Qual dia sai" quando há mais de uma origem,
  grade de 6 dias, "Levar o evento da Agenda" com Início −/+, nota do lembrete e da sequência,
  botão "Mover para sábado". Toast "Academia foi para sábado." + Desfazer.
- Hoje: o hábito movido aparece numa linha tracejada "Movida para sábado", fora da contagem; no
  dia que recebeu, a legenda começa com "Vinda de sexta".
- Calendário do hábito: o dia que saiu com borda tracejada (`moved`), sem toque.

## Backup

`moves` e `habitMove` são opcionais no schema; backups antigos continuam válidos.
