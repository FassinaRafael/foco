# Revisão da semana

Rodada 3 da lista de prioridades (ideia 3 de 2026-12-16). Não muda o banco: só lê tarefas, projetos e o histórico de foco, e mexe em data e hora de tarefas que já existem.

## A semana

Segunda a domingo (como o Painel, `WEEK_STARTS_ON`). A revisão olha a semana de hoje e a semana seguinte. No domingo, "semana que vem" começa amanhã.

## Tela `/semana`

Sem abas, seta para Hoje. Título "Revisão da semana", com as datas da semana ("14 – 20 dez").

1. **Resumo:** três números lado a lado: tarefas feitas na semana, tempo de foco na semana (histórico de foco) e tarefas que ficaram para trás.
2. **Feitas na semana:** tarefas de topo concluídas de segunda até hoje (pela data local de `doneAt`), a mais recente primeiro, com o dia em que foram feitas. Mostra 5 e um botão "Ver todas (N)".
3. **Ficou para trás:** tarefas abertas de topo com data antes de hoje (as mesmas atrasadas de Hoje). Cada uma tem chips:
   - **Manter** (padrão): fica como está.
   - **Segunda:** vai para a segunda da semana que vem, com a mesma hora.
   - **Sem data:** perde data e hora.
   - **Largar:** apaga a tarefa e as subtarefas.
     Tarefas que repetem só têm Manter e Segunda (sem data ou apagar quebraria a série).
4. **Semana que vem:** tarefas abertas de topo com data na semana seguinte e prazos de projetos ativos nessa semana, por data e hora. Só leitura; tocar abre a tarefa ou o projeto.

Botão fixo embaixo: **Concluir revisão** quando nada foi escolhido, ou **Revisar · N tarefas**. Aplica tudo de uma vez, marca a semana como revisada, volta para Hoje e mostra "N tarefas revisadas" com **Desfazer** (devolve data e hora a quem não mudou depois, e recria as apagadas).

Sem nada em nenhuma lista: "Semana tranquila: nada feito para mostrar, nada para trás e nada marcado para a semana que vem."

## Convite em Hoje

No domingo, um cartão **Revisão da semana** aparece no topo de Hoje (depois do Planejar o dia) enquanto a semana não foi revisada neste aparelho e há algo para mostrar: "5 feitas · 2 para trás · 3 na semana que vem", com **Revisar** e **Agora não**. Revisar ou "Agora não" marca a semana como revisada (`localStorage` `foco_week_reviewed_v1`, com a segunda da semana, por aparelho, fora do backup).

Nos outros dias a tela abre pelo Painel (botão no cabeçalho) ou pelo endereço.

## Código

- Regras puras em `domain/weekReview.ts`: `reviewWeekRange`, `weekDoneTasks`, `nextWeekItems`, `reviewChoicesFor`, `weekReviewCounts`, `shouldOfferWeekReview`, `weekReviewSummary`.
- Repo: `applyWeekReview(items, monday)` e `undoWeekReview(snapshot)` em `tasksRepo`, numa transação.
- `lib/weekReviewStore.ts` para o `localStorage`.
- Componentes burros: `components/review/ReviewTaskRow.tsx`, `components/review/WeekReviewCard.tsx`.

## Fora

Hábitos na revisão (o Painel já mostra), escolher outro dia além da segunda, revisão de semanas passadas, notificação no domingo.
