# Plano: Ideias de Projetos (10 a 14)

Spec: `docs/specs/2026-12-16-project-ideas.md`.

1. Domínio, com testes: `projectIcons.ts`, `projectSections.ts` (`groupTasksBySection`, `moveSection`, `cleanSectionName`, `validSectionId`), `projectTemplate.ts` (`copyProjectName`, `buildProjectCopy`).
2. Dados: tipos, `db.version(4)`, backup `.optional()`, teste de upgrade v3 → v4 e de backup antigo.
3. Repositórios, com testes: `createProject`/`updateProject` com descrição e ícone, `setProjectSections`, `duplicateProject`, `deleteProject`/`restoreProject`; `createTask`/`updateTask` com `sectionId`.
4. Telas: `ProjectForm` (descrição, `IconField`, `SectionsField`), Editar projeto (Duplicar, Excluir com `DeleteProjectSheet` e Desfazer), detalhe (ícone, descrição, seções), card com ícone, linha "Seção" na tarefa. Testes de página.
5. AGENTS.md, HANDOFF.md, PR com preview. Merge e versão 4 do banco só com o Rafael.
