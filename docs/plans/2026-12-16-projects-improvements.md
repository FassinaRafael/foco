# Plano: Projetos, correções e ajustes de uso

Spec: `docs/specs/2026-12-16-projects-improvements.md`. Checks verdes (typecheck, lint, testes, build) antes do push.

1. **Regras puras** em `domain/projectView.ts` (+ testes): `topLevelTasksByProject`, `projectProgress`, `compareProjectTasks`, `splitProjectTasks`, `nextProjectTask`, `countOverdueTasks`, `compareProjects`, `countSubtasks`. `dashboard.ts` passa a usá-las (o teste do Painel agora conta 6 tarefas, sem a subtarefa).
2. **Peças compartilhadas:** `useCalendarTaskToggle` vira `pages/useTaskToggleWithUndo.ts`; `CollapsibleTasksSection` vai para `components/tasks/`. `countSubtasks` sai de `TodayDashboard`.
3. **Formatação** (`pages/formatters.ts` + testes): `formatProjectTaskDue`, `formatOverdueCount`.
4. **Componentes:** `ProjectCard` com `overdueLabel` e `empty`; `Checkbox`/`TaskRow` com `disabled`/`readOnly`.
5. **Lista** (`ProjectsPage.tsx`): filtros via `pages/Projects/projectsUrl.ts` (+ testes), chips sem projetos somem, ordem por `compareProjects`, card com atraso e "Sem tarefas".
6. **Detalhe** (`ProjectDetailPage.tsx`): seta volta aos filtros, lista ordenada com Concluídas recolhidas, Desfazer, arquivado só leitura, "Arquivar projeto" a 100%, Hábitos/Notas vazios numa linha, notas fixadas primeiro.
7. **Testes de página** ajustados aos textos novos (`pages.test.tsx`, `NotesUxFixes.test.tsx`).
8. **Docs:** `AGENTS.md`, `HANDOFF.md`.
