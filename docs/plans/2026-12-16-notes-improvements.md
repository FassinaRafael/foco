# Plano: Notas, correções e ajustes de uso

Spec: `docs/specs/2026-12-16-notes-improvements.md`. Um commit por passo; checks verdes antes de cada push.

## Entrega 1

1. **`updateNote` sem `updatedAt` para pin/projeto** (`notesRepo.ts`) + teste em `repositories.test.ts`.
2. **Texto do card** (`lib/noteText.ts`): `noteCardText(title, plainText)` → `{ title, preview }` + testes. `formatNoteCardDate(iso, today)` em `pages/formatters.ts` + testes. Usar nos cards de Notas e do detalhe do projeto.
3. **Chips sem notas somem** (`NotesPage.tsx`) + teste.
4. **Desfazer/Refazer na barra** (`NoteToolbar.tsx`): ações com `canRun` (desabilitado quando `can().undo()` falha) + teste.
5. **Links:** `normalizeLinkUrl(input)` em `lib/noteText.ts` (+ testes); `NoteLinkSheet.tsx` (componente burro: campo, Salvar, Remover link); botão Link na barra; `NoteLinkBar` com o endereço e "Abrir" quando o cursor está num link. Teste de página: adicionar link e ver "Abrir".

## Entrega 2

6. **Agrupamento** `domain/notes.ts`: `groupNotesByRecency(notes, today)` → seções em ordem, sem vazias + testes. Lista em `Section`s; alfinete do card opcional.
7. **Checklist e busca** (`lib/noteText.ts`): `noteChecklistProgress(note)`, `noteSnippet(text, query)` + testes. `NoteCard` ganha `checklist` e `highlight`. Busca pelo nome do projeto.
8. **Menu da nota:** `NoteOptionsSheet.tsx` (Compartilhar, Duplicar, Excluir); `ProjectPickerSheet` sai da página para `components/notes/`. `duplicateNote(id)` no repo + teste. Tira o "Excluir nota" do fim. Ajustar `NotesUxFixes.test.tsx`.
9. **Nova nota no projeto:** `/notas/nova?projeto=<id>` lido no `NoteEditorPage`; seção sempre visível no detalhe com "Nova nota". Testes de página.
10. **Docs:** `AGENTS.md` (notas), `DESIGN.md` (card, barra, menu), `HANDOFF.md`. Revisão do diff e `fix: address review of notes improvements`.
