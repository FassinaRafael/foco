# Concluídas hoje — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** seção "Concluídas hoje" em Hoje e progresso que nunca encolhe ao concluir.

**Architecture:** função pura `splitTodayTasks` em `domain/todayTasks.ts`; `TodayPage` usa os grupos; a seção recolhível vira um componente genérico de página (`CollapsibleTasksSection`) usado por "Sem data" e "Concluídas hoje".

**Spec:** `docs/specs/2026-12-15-today-done.md`

## Global Constraints

- `domain/` puro e testado; datas por `toDateKey` (nunca `toISOString().slice`).
- Textos: "Concluídas hoje", "Mostrar (N)", "Ocultar".

## Review Focus

- Tarefa concluída perto da meia-noite: `doneAt` em UTC já no dia seguinte, mas local ainda hoje → conta hoje (Task 1: teste com 23:30 local).
- Tarefa de hoje concluída ontem (antes da data) → aparece em Concluídas hoje (Task 1).
- Desmarcar volta à lista certa (Task 2: teste de página).
- Só concluídas, nenhuma aberta → sem "Nada para hoje" (Task 2).
- Tarefa repetida: concluir cria a próxima; a concluída aparece em Concluídas hoje e a nova (futura) não aparece (Task 2, coberto pela regra de data).

---

### Task 1: Regra pura

**Files:** Create `src/domain/todayTasks.ts`, `src/domain/todayTasks.test.ts`

**Interfaces:** Produces `splitTodayTasks(tasks: readonly Task[], today: ISODate): { open: Task[]; doneToday: Task[]; undated: Task[] }` — `open` = atrasadas abertas e depois as de hoje abertas (ordem do array); `undated` = abertas sem data; `doneToday` conforme a spec.

- [ ] Testes que falham: atrasada aberta vem antes da de hoje; subtarefa fora de tudo; concluída hoje sem data, atrasada e futura entram em `doneToday`; concluída ontem com `dueDate` de ontem fica fora; `dueDate` hoje e `doneAt` ontem entra; `doneAt` 23:30 local (02:30Z do dia seguinte) conta hoje; ordem por `doneAt` desc, sem `doneAt` no fim.
- [ ] `npx vitest run src/domain/todayTasks.test.ts` → FAIL; implementar; → PASS.
- [ ] Commit `feat(today): split today tasks into open and done today`.

### Task 2: Seção e progresso em Hoje

**Files:** Create `src/pages/Today/CollapsibleTasksSection.tsx` (de `UndatedTasksSection.tsx`, com `label`); delete `UndatedTasksSection.tsx`; Modify `src/pages/Today/TodayPage.tsx`; Test `src/pages/pages.test.tsx` (`describe("Hoje done today")`).

- [ ] Testes que falham: concluir uma atrasada → some de Tarefas, "Concluídas hoje" aparece com "Mostrar (1)", progresso mantém o total e soma 1 em feitos; expandir mostra "Desmarcar <título>"; desmarcar volta para Tarefas; com todas concluídas, não aparece "Nada para hoje".
- [ ] Implementar; `npx vitest run src/pages` → PASS.
- [ ] Docs: `AGENTS.md` (Hoje: concluídas hoje), `DESIGN.md` (seção recolhida), `HANDOFF.md`.
- [ ] Gates (typecheck, lint, test, build); commit `feat(today): show tasks done today`.
