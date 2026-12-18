# Focar mostra o que fazer agora ("E agora?")

**Data:** 2026-12-18 · **Status:** implementado em `feat/focar-e-agora`

## Problema

O Rafael abre o foco e ainda tem que decidir o que fazer. A ideia era uma tela nova "E agora?", mas ele preferiu que o próprio Focar virasse isso, sem botão, link ou atalho novo (mockups no canvas "Modo E agora? no foco").

## O que muda

- **Folha do Focar aberta pelo card "A seguir" ou pelo atalho Focar do ícone** (`launcher.focusNow()` → `app/FocusNowSheet.tsx`): abre na sugestão do que fazer agora, com o motivo ("Encaixada para agora · 17:50 às 18:20", "Vence hoje · cabe agora", "Acontecendo agora · 19:00 às 20:40"), o tempo livre até o próximo compromisso ("40 min livres até Academia, às 18:30") e "Depois: …" no fim.
- **Já concluí** (só tarefa): conclui a tarefa e a folha mostra a próxima, com "X concluída · Desfazer" no topo.
- **Agora não:** passa para a próxima só nesta abertura da folha. Não muda data, hora nem encaixe.
- **Sem nada para agora:** foco livre ("Foco") com "Planejar o dia".
- Duração inicial: o resto do horário da tarefa; senão a duração dela cortada no tempo livre; evento acontecendo termina junto com ele.
- Folha aberta de outros lugares (detalhe da tarefa, evento, painel) e com foco rodando: igual a antes.

## Concluir a tarefa em foco (pedido do Rafael depois de testar a prévia, 2026-12-18)

- **Concluir pelo foco:** com o foco rodando ou pausado numa tarefa aberta, o card de Hoje ganha o botão "Concluir tarefa" (check, cheio, à direita de Encerrar) e a folha de ajuste do foco ganha "Concluir tarefa". Conclui a tarefa e encerra o foco. O "Concluir tarefa" do foco que acabou o tempo faz o mesmo.
- **Concluir em outro lugar encerra o foco:** marcar como feita a tarefa do foco em qualquer tela (lista de Hoje, detalhe, agenda, notificação) encerra o foco (`FocusLauncherProvider`). Só conta se a tarefa estava aberta durante a sessão: um foco numa tarefa já feita não acaba sozinho.
- **Aviso:** toast "X concluída. Foco encerrado." com Desfazer, que reabre a tarefa e devolve o mesmo foco (`focusActions.restore`). Vibra duas vezes (`celebrateFeedback`).
- **Animação:** o card de Hoje mostra "Foco concluído" por 1,8 s com o momento 1 de DESIGN.md (preenchimento em mola, check que salta e 8 traços), depois volta para "A seguir". Se era a última tarefa do dia, quem comemora é o fechamento do dia.

## Regra (`domain/upNext.ts` → `pickUpNext`)

1. Evento de hoje acontecendo agora.
2. Tarefa cujo horário (próprio ou encaixado) cobre agora (`dueTime` até `dueTime + minutes`, padrão 30).
3. Tarefa solta mais urgente que cabe no tempo livre: atrasadas (dias antes, depois hora de hoje que passou), depois as de hoje sem hora; dentro de cada grupo, `compareTodayTasks` (prioridade, criação). Se nenhuma cabe, a mais urgente.
4. Evento que começa em até 60 min.
5. Próxima tarefa com hora hoje.

Tempo livre (`freeTimeNow`): de agora até o próximo evento ou tarefa com hora de hoje que ainda não começou, ou até 22:00. O card "A seguir" de Hoje e o Painel usam a mesma regra.
