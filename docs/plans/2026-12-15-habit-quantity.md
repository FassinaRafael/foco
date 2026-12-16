# Plano: hábitos com quantidade

Spec: `docs/specs/2026-12-15-habit-quantity.md`. Mesma branch (`feat/habits-improvements`). Um commit por passo.

1. **Modelo:** `Habit.goal`, `HabitCount` em `types.ts`; `db.version(3)` com `habitCounts`; backup (`habitCounts` opcional, `goal` no schema, referências e dia repetido); `backupRepo` lê/grava/apaga a tabela. Testes de backup.
2. **Domínio:** `domain/habitGoal.ts` (`clampHabitCount`, `isGoalReached`, `nextCountOnTap`) com testes.
3. **Repositório:** `setHabitCount`; `setHabitDone` com meta; contagens no `deleteHabit`/`restoreHabit`. Hook `useHabitCounts`. Testes.
4. **Formulário:** cartão "Meta diária" no `HabitForm`; `HabitNew`/`HabitEdit` gravam e removem `goal`.
5. **Linhas:** `HabitCounterButton` + `HabitRow` com contador; Hábitos, Hoje e projeto ligados.
6. **Detalhe:** contador grande no lugar do botão de hoje.
7. Docs + revisão + checks + push.
