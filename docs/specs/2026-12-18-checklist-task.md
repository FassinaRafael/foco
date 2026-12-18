# Item de checklist da nota vira tarefa

## Objetivo

Transformar uma linha de checklist de uma nota numa tarefa do foco sem copiar e colar, e manter as duas marcadas juntas.

## Telas e estados

- **Editor da nota (celular primeiro):** quando o cursor está numa linha de checklist com texto e ainda sem tarefa, aparece no fim dessa linha só a pílula "+ Tarefa" (fundo indigo, texto branco, 28px de altura e 44px de área de toque, nome acessível "Virar tarefa"). Nada de passar o mouse nem segurar: basta tocar na linha para digitar. Linha marcada não oferece a pílula.
- **Tocar em "+ Tarefa":** cria a tarefa com o texto da linha, no projeto da nota, sem data e com prioridade Normal. Toast "Tarefa criada." com Desfazer (apaga a tarefa).
- **Linha ligada:** mostra a tag "↗ Tarefa" (fundo `accent-tint`), que abre `/tarefas/<id>`. A tag e a pílula são decorações do editor: não entram no texto, na busca nem na prévia.
- **Detalhe da tarefa:** logo abaixo do título, a linha "Da nota · <título>" (ícone de nota e seta) abre a nota. Some se a nota foi apagada ou está na lixeira.

## Regras

- O item guarda `data-task-id` no HTML da nota (`LinkedTaskItem` em `components/notes/noteTaskItem.ts`). Enter numa linha ligada cria uma linha comum (o id não é copiado).
- `Task.noteId?` (sem índice, sem `db.version` nova) aponta para a nota. O backup leva o campo.
- **Ida e volta:** marcar a linha na nota conclui a tarefa (`setTaskDone`), e desmarcar reabre. Concluir ou reabrir a tarefa em qualquer lugar (Hoje, detalhe, Agenda, notificação) marca ou desmarca a linha na nota (`setLinkedItemChecked` em `lib/noteTaskLinks.ts`, sem DOM, para funcionar no service worker), sem mudar o `updatedAt` da nota.
- Tarefa apagada: a linha volta a ser comum (sem tag) e pode virar tarefa de novo.
- Uma tarefa que repete cria a próxima com o mesmo `noteId`; a linha continua ligada à que foi concluída.

## Fora

- Transformar várias linhas de uma vez.
- Levar a data ou a prioridade escritas na linha (a tarefa nasce sem data).
- Mudar o título da tarefa quando o texto da linha muda (e o contrário).
