# Plano: lixeira de notas

1. `Note.deletedAt?` em `types.ts`, no backup (`noteSchema`) e no modelo do `AGENTS.md`. Teste: backup leva uma nota da lixeira.
2. `domain/noteTrash.ts` (`TRASH_DAYS`, `trashExpiryDay`, `trashDaysLeft`, `daysInTrash`, `isTrashExpired`, `sortTrashedNotes`, textos). Testes de dia local e dos textos.
3. `notesRepo`: `moveNoteToTrash`, `restoreNoteFromTrash`, `emptyNoteTrash`, `purgeExpiredNotes`. Testes no `repositories.test.ts`.
4. `useNotes` sem as notas da lixeira; `useTrashedNotes`; `useNoteTrashPurge` no `RootLayout`.
5. Editor: "Mover para a lixeira" na folha de opções, toast com Desfazer, e a tela de nota na lixeira.
6. Notas: linha "Lixeira · N notas". Rota `/notas/lixeira` com `NotesTrashPage`, `TrashNoteRow`, `TrashNoteSheet`, `TrashConfirmSheet`. Testes de página.
7. `HANDOFF.md`, typecheck, lint, test, build; PR com preview.
