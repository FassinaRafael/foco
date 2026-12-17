# Lembrete de tarefa com hora

## Objetivo

Notificação no celular no horário de uma tarefa (ou um pouco antes), mesmo com o app fechado, pelo mesmo servidor dos lembretes de hábito.

## Como funciona

- A tarefa ganha o campo opcional `remindBefore` (minutos antes do horário; `0` = na hora). Campo sem índice: não muda `db.version`.
- Só lembra tarefa não concluída, com data, horário e `remindBefore`. O momento do lembrete é `dueDate dueTime − remindBefore`, no fuso do aparelho.
- O app manda, junto com o plano dos hábitos, a lista `tasks: [{ taskId, at: "YYYY-MM-DDTHH:mm" }]` com os lembretes ainda no futuro (no máximo 50, os mais próximos).
- O servidor cria um agendamento de **uma vez só** (`expression: { type: "single", at }`) por tarefa, com o nome `task-<id>`, no namespace do aparelho. O payload leva só o id da tarefa, o fuso e a inscrição de push. Título e notas da tarefa não saem do celular.
- Na hora, a mesma fila (`habit-reminders`) entrega; a função manda o push `{ type: "task-reminder", taskId }`.
- O service worker busca a tarefa no IndexedDB e mostra o título, com "Às 15:00" no corpo. Tarefa apagada ou concluída: não mostra nada. Toque abre a tarefa; o botão "Concluir" marca como feita (a repetição cria a próxima, como no app).

## Regras

- Tarefa nova com horário (captura ou "Horário" no detalhe pela primeira vez) já vem com lembrete na hora. No detalhe, a linha "Lembrar" troca entre: Não lembrar, Na hora, 10 min antes, 30 min antes, 1 h antes.
- A próxima ocorrência de uma tarefa que repete herda o lembrete.
- "Planejar o dia" muda horários mas não liga lembrete sozinho.
- O servidor descarta lembretes de tarefa que já passaram no fuso do aparelho (o agendamento de uma vez só não aceita hora passada).
- Sem notificações ligadas em Ajustes, a linha "Lembrar" avisa que elas estão desligadas.

## Limites aceitos

- No plano Hobby da Vercel o aviso pode chegar até 15 min depois.
- Sem rede ao concluir a tarefa, o push ainda pode chegar; o service worker confere e não mostra.
