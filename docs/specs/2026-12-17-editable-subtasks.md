# Subtarefas editáveis

Pedido do Rafael em 2026-12-17: as subtarefas não abriam e não dava para editar nem remover
(auditoria `[B-13]`).

## Na tarefa (`/tarefas/:id`, `TaskSubtasks`)

- As subtarefas aparecem **na ordem em que foram criadas** (`subtasksOf` em `domain/subtasks.ts`:
  `createdAt`, depois id). Antes saíam na ordem do id (UUID), ou seja, embaralhadas.
- Tocar no título abre a subtarefa (`/tarefas/<id>`). A caixa continua marcando e desmarcando.
- Cada linha tem a ação rápida "Excluir <título>" (lixeira em `text-secondary`, como as outras
  ações rápidas da `TaskRow`). Toast "Subtarefa excluída." com **Desfazer**.

## A subtarefa aberta (`SubtaskEditor`)

- Mostra só o que a subtarefa usa: caixa + título editável (rótulo "Título da subtarefa"), a linha
  "Subtarefa de <tarefa>" que leva à tarefa, Notas e "Excluir subtarefa" (com Desfazer).
- Não mostra Data, Horário, Lembrar, Projeto, Seção, Prioridade, Repetir, Focar nem Subtarefas:
  subtarefas nunca aparecem em Hoje, Agenda, Projetos ou Painel, e o projeto vem da tarefa.
  Uma subtarefa antiga com esses campos guarda os valores, só não os mostra.
- Voltar: para onde veio; aberta direto por link (primeira entrada do histórico), para a tarefa.

## Fora

Subtarefa de subtarefa, reordenar arrastando e transformar subtarefa em tarefa.
