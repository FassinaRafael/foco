# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude Code, 2026-12-14

## Em andamento

- `feat/ui-screens`: Antigravity implementando as telas com mocks (ver `docs/ui-handoff.md`).
- `docs/auto-commit-rule`: regras de commit automático, lições do medflow, `HANDOFF.md` e correção do token `screen` → `gutter`. Aguardando merge na `main`.

## Atenção

- O token de espaçamento `screen` foi renomeado para `gutter` (`px-gutter`), porque fazia `h-screen`/`w-screen`/`min-h-screen` valerem 16px. Depois do merge, a `feat/ui-screens` precisa trazer a `main` e trocar qualquer `px-screen` ou `--spacing-screen` por `gutter`.

## Próximos passos

1. Merge de `docs/auto-commit-rule` na `main` (quando o usuário pedir).
2. Antigravity: trazer a `main` para a `feat/ui-screens` e seguir com as telas.
3. Claude Code, depois das telas: repositórios, hooks de dados e ligar as páginas ao Dexie.

## Sem validar no celular

- Nada ainda (só placeholders).
