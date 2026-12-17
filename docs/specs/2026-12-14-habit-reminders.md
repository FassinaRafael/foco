# Lembretes de hábito

## Objetivo

Notificação no celular (Android, PWA instalado) no horário do lembrete de cada hábito, mesmo com o app fechado.

## Como funciona

- Navegador sem servidor não notifica em horário marcado com o app fechado. Por isso há um servidor mínimo na Vercel, que **não guarda dados do app**.
- Cada hábito com `reminderTime` vira um agendamento dinâmico da **Vercel Schedules** (cron no fuso do aparelho). O agendamento guarda só: a inscrição de push do aparelho, o id do hábito, o fuso e até quando pular (`skipUntil`). Nome do hábito, logs, tarefas e notas não saem do celular.
- Na hora, o agendamento publica numa fila (**Vercel Queues**, tópico `habit-reminders`); a função consumidora manda um Web Push assinado com VAPID.
- O service worker recebe o push, busca o nome do hábito no IndexedDB e mostra "Hora de: <nome>". Toque abre o detalhe do hábito.

## Regras

- Lembrete só em hábito não arquivado, com `reminderTime`, nos dias da agenda (diário, dias da semana; "x vezes por semana" lembra todo dia).
- Hábito concluído hoje não lembra hoje (`skipUntil = hoje`). "x vezes por semana" com a meta da semana batida não lembra até domingo.
- O app sincroniza o plano inteiro (`PUT /api/reminders`) quando ele muda: hábito criado/editado/arquivado, conclusão marcada ou desmarcada, troca de inscrição. Sem rede, tenta de novo na próxima abertura.
- O servidor reconcilia: cria, atualiza e apaga agendamentos do namespace do aparelho (`device-<id>`). Push respondido com 404/410 (inscrição morta) apaga os agendamentos do aparelho.
- Ocorrência atrasada mais de 1 hora (ex.: fila parada) é descartada.
- Ativar/desativar em Ajustes → "Notificações". Pede permissão só ao tocar. Desativar apaga os agendamentos e cancela a inscrição.

## Limites aceitos

- No plano Hobby da Vercel o agendamento pode chegar até 15 min depois do horário (jitter).
- A API é pública e sem login (o app não tem contas). Mitigações: validação com Zod, inscrição só de serviços de push conhecidos, no máximo 30 lembretes por aparelho.
- Sem rede no momento de concluir o hábito, o lembrete do dia pode chegar mesmo assim; o service worker confere o IndexedDB e não mostra se já estiver feito.

## Fora do escopo

- Lembrete de tarefa (veio depois, em `2026-12-17-task-reminders.md`), botão "Concluir" na notificação, iPhone (não testado), edição do horário fora da criação do hábito (tela de edição é da UI).
