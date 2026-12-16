# Hoje: ordem, atrasadas e fechamento do dia

Revisão da aba Hoje. Aprovado pelo Rafael em 2026-12-16 (itens 1–12, hábitos sobem no item 8).

## Entrega 1: ajustes

- **A. Ordem das tarefas.** Dentro de cada grupo (atrasadas, de hoje): com horário primeiro, por hora; depois prioridade alta; depois o resto, por criação. Atrasadas: data mais antiga primeiro, depois o mesmo critério. Regra pura em `domain/todayTasks.ts`.
- **B. Prioridade alta na linha.** Ícone `Flag` neutro (`text-secondary`) com "Prioridade alta" para o leitor de tela. Só alta; média e baixa não aparecem. Magenta continua só para urgência.
- **C. Há quanto tempo atrasou.** A tag `atrasada` vira "ontem" ou "há N dias" (`formatOverdueLabel(dueDate, today)`).
- **D. Desfazer ao concluir.** Marcar uma tarefa em Hoje mostra o toast "Tarefa concluída." com "Desfazer". Desfazer reabre a tarefa e, se ela era repetida, apaga a próxima ocorrência criada pela conclusão (se ainda estiver aberta). `setTaskDone` passa a devolver o id dessa ocorrência; `undoTaskDone(id, spawnedId)` no repo.
- **E. Repetição e subtarefas na linha.** Ícone `Repeat` (com "Repete" para o leitor de tela) e "2/5" das subtarefas (com " subtarefas feitas"), ambos neutros.
- **F. Cabeçalho.** A saudação sai da direita e entra na linha da data: "Terça, 16 dez · Boa tarde". À direita fica só Ajustes.
- **G. Agenda.** Sai o "Ver calendário" do fim; o título "Agenda ›" é o único link.

## Entrega 2: fluxos

- **H. Atrasadas em seção própria.** Acima de "Tarefas", com contagem e ação "Mover para hoje" (todas). Cada linha atrasada ganha um botão "Adiar para amanhã" (ícone, 44px). As duas ações mostram toast com "Desfazer", que volta as datas anteriores. Repo: `rescheduleTasks(ids, dueDate)` devolve as datas antigas; `restoreTaskDates(snapshot)`. Mover não mexe na hora.
- **I. Sem data → hoje.** Cada linha de "Sem data" ganha o botão "Fazer hoje" (ícone, 44px), com toast "Movida para hoje." e "Desfazer".
- **J. Ordem das seções.** Atrasadas, Tarefas, Concluídas hoje, **Hábitos**, Agenda, Sem data.
- **K. Dia vazio.** O botão vira "Adicionar tarefa" (abre a captura rápida). Com tarefas sem data, a mensagem convida a puxar uma de lá e "Sem data" já abre expandida.
- **L. Prévia de amanhã.** Com o dia vazio ou tudo feito, um cartão "Amanhã" mostra "N tarefas · N eventos · N hábitos" (só o que tem) e até 3 títulos de tarefas; link "Ver na agenda" para `/agenda?data=<amanhã>`. Contagens de `dayPlan(…, amanhã, hoje)` e `eventsOnDay`. Sem nada amanhã, o cartão não aparece.

## Regras

- `TaskRow` continua burro: recebe `highPriority`, `repeating`, `subtasks` (`{ done, total }`) e `action` (`{ label, icon, onClick }`) opcionais.
- Toasts com "Desfazer" seguem o padrão das exclusões; falha ao desfazer mostra "Não foi possível desfazer.".
- O aviso para leitor de tela ao concluir continua.

## Fora

Arrastar para reordenar, deslizar a linha, prioridade média/baixa visível, mudanças no banco.
