# Plano: item de checklist vira tarefa

1. `Task.noteId?` em `types.ts`, no backup e no `AGENTS.md`; `createTask` aceita `id` e `noteId`.
2. `lib/noteTaskLinks.ts` (`setLinkedItemChecked`, sem DOM) com testes.
3. `setTaskDone`/`undoTaskDone` com `db.notes` na transação: marcam a linha na nota. Teste no `repositories.test.ts`.
4. `components/notes/noteTaskItem.ts`: `LinkedTaskItem` (atributo `taskId`) e a extensão `TaskLinks` (pílula na linha do cursor, tag nas linhas ligadas). Estilos em `noteContent.css` só com tokens.
5. `NoteEditor`: ids das tarefas que existem, criar, abrir e marcar pela nota. `NoteEditorPage` cria a tarefa (toast com Desfazer).
6. Detalhe da tarefa: `TaskNoteLink` ("Da nota · título").
7. Testes de página, `HANDOFF.md`, typecheck, lint, test, build; PR com preview.
