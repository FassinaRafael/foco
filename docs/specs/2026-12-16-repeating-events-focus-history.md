# Eventos que repetem e histórico de foco

Rodada 1 da lista de prioridades das ideias 3 a 9 (escolha do Rafael, 16/12/2026). As duas
entram juntas porque mudam o banco uma vez só (`db.version(5)`).

## Eventos que repetem

**Problema:** aulas e o horário do estágio precisam ser criados semana a semana. Sem eles na
agenda, os horários livres do Planejar o dia saem errados.

**Comportamento**

- O formulário de evento ganha "Repetir" (mesma folha das tarefas: diário, semanal com dias,
  mensal, a cada N) e, quando repete, "Termina em" (data opcional).
- Um evento que repete aparece em todos os dias da regra a partir da data dele, até o
  "Termina em", em toda a agenda (Dia, Semana, Mês, mini mês), em Hoje (agenda, próximos
  dias, "a seguir", cartão Amanhã), no Painel e nos horários livres do Planejar o dia.
- Semanal: os dias escolhidos, a cada N semanas contadas da semana da data do evento. Mensal: o
  mesmo dia do mês, ou o último dia num mês mais curto (igual às tarefas).
- Detalhes do evento mostram a repetição. Excluir um evento que repete pergunta: "Só neste
  dia" (o dia some, com Desfazer) ou "Todos os dias" (a série some, com Desfazer).
- Editar um evento que repete muda todos os dias. O formulário avisa isso.
- "Duplicar" num dia de evento que repete cria um evento avulso.
- Fica de fora nesta rodada: mudar só um dia (dá para excluir o dia e criar um avulso).

**Dados:** `CalendarEvent` ganha `repeat?: RepeatRule`, `repeatUntil?: ISODate` e
`skipDates?: ISODate[]` (não indexados). Os dias são calculados em `domain/eventRepeat.ts`, nunca
salvos. Cada dia vira uma ocorrência com `id` = `<id da série>~<data>` e `seriesId`; links e
gravações usam o id da série.

## Histórico de foco

**Problema:** a sessão de foco só existe enquanto roda (localStorage). Não dá para ver quanto
se focou.

**Comportamento**

- Toda sessão que termina com 1 minuto ou mais de foco é salva: ao encerrar, ao começar outra
  por cima, ao "+5" depois de acabar (a parte que acabou) e quando uma sessão acabada fica
  velha (12 h).
- Fica salvo o título, a tarefa ou evento, o projeto da tarefa, o início, o fim e os minutos
  focados (sem as pausas).
- O Painel ganha o cartão "Foco": total da semana (segunda a domingo), barras por dia e os
  projetos com mais foco na semana ("Sem projeto" para o resto).

**Dados:** tabela nova `focusSessions` (`id, startedAt`) na `db.version(5)`. Entra no backup
como seção opcional; backups antigos continuam importando.

## Backup

`events` passa a guardar `allDay`, `repeat`, `repeatUntil` e `skipDates` (o `allDay` já se
perdia ao restaurar). `focusSessions` entra como seção opcional.
