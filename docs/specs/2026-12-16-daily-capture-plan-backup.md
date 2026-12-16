# Dia a dia: captura que entende texto, Planejar o dia e backup sem esquecer

Rodada de feats gerais. O Rafael escolheu as ideias 1, 2 e 10 da lista de 2026-12-16 (as outras viram uma lista de prioridades depois). Nenhuma mexe no banco.

## 1. Captura que entende texto

Na aba **Tarefa** da captura rápida, o texto é lido enquanto se escreve. O que o leitor reconhece sai do título e vira o valor do chip:

- **Data:** `hoje`, `amanhã`, `depois de amanhã`, dia da semana (`segunda`…`domingo`, com ou sem `-feira`, aceita `próxima sexta`), `dia 20` e `20/12` (ou `20/12/2027`). Dia da semana e `dia N` caem na próxima ocorrência a partir de hoje (hoje conta: "sexta" numa sexta é hoje). `20/12` sem ano: este ano, ou o próximo se já passou.
- **Hora:** `15h`, `15h30`, `15:30`, `às 15`. Horas de 0 a 23.
- **Projeto:** `#nome`, comparando sem acento, sem maiúsculas e sem espaços com os projetos ativos; também aceita o começo do nome quando só um projeto bate. Sem projeto que bata, `#nome` fica no título.
- **Prioridade alta:** `!` sozinho.
- Preposição colada ao que foi reconhecido sai junto (`na sexta`, `às 15h`, `dia 20`, `para amanhã`). Cada campo pega só a primeira ocorrência.

Na tela: abaixo do texto, uma linha "Entendi: sex, 18 dez · 15:00 · Pessoal · Alta" com o botão **Ignorar** (desliga a leitura até fechar a captura; tudo volta ao título). Os chips mostram o valor lido. Tocar num chip de data, hora, projeto ou prioridade passa a valer sobre o texto para aquele campo. Hábito e Nota não são lidos.

Regra pura em `domain/captureParse.ts` (`parseCapture(text, today, projects)`), com testes. `QuickCapture` passa de 300 linhas: as opções da tarefa vão para `QuickCaptureTaskOptions.tsx`.

## 2. Planejar o dia

Tela `/planejar` (sem abas, seta para Hoje). Mostra:

- **Atrasadas** (abertas, de topo, antes de hoje), **Próximos dias** (abertas com data de amanhã até 7 dias) e **Sem data** (abertas, sem projeto), na ordem de Hoje. Cada linha tem uma caixa "Entra hoje" (marcada por padrão nas atrasadas).
- **Horários livres** de hoje: de agora (arredondado para 15 min) até 22:00, tirando eventos com hora e tarefas de hoje com hora (30 min cada); só faixas de 30 min ou mais. Uma linha marcada ganha chips "Sem horário" e o início de até 4 faixas livres, para dar hora à tarefa.
- Botão **Planejar · N tarefas** (ou **Pronto** sem nada marcado): leva as marcadas para hoje com a hora escolhida, volta para Hoje e mostra "N tarefas no seu dia" com **Desfazer** (volta data e hora, sem sobrescrever o que mudou depois em outro lugar).

Em Hoje, um cartão **Planejar o dia** aparece no topo quando ainda não planejou hoje e há atrasadas, próximas ou sem data: "N atrasadas · N sem data · N nos próximos dias" com **Planejar** e **Agora não**. Planejar ou "Agora não" marca o dia como planejado (`localStorage` `foco_day_planned_v1`, por aparelho, fora do backup). A tela também fica no cabeçalho de Hoje (ícone ao lado de Ajustes).

Regras em `domain/dayPlanning.ts` (`planningCandidates`, `freeSlots`, `shouldOfferPlanning`); repo `planTasksForDay` / `undoPlanTasks`.

## 10. Backup sem esquecer

Os dados ficam só no aparelho. Em Hoje, no fim (antes de Sem data), um cartão aparece quando há dados e:

- nunca houve backup neste aparelho: "Você ainda não fez backup neste aparelho.";
- o último foi há mais de 7 dias: "Seu último backup foi há N dias.".

Botões **Fazer backup** (baixa o mesmo JSON de Ajustes num toque, atualiza a data e some) e **Depois** (some por 3 dias, `foco_backup_snooze_v1`). Regra em `domain/backupReminder.ts`; a exportação sai de Ajustes para `pages/exportBackup.ts`, usada pelos dois.

## Fora

Revisão da semana, lembretes de tarefa, busca, atalhos e as outras ideias (lista de prioridades depois). Linguagem natural para hábitos e notas. Backup automático sem toque (o navegador não deixa gravar arquivo sozinho).
