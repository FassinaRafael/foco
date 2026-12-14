# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude Code, 2026-12-14

## Em andamento

- `feat/data-wiring`: todas as telas ligadas ao IndexedDB (Dexie). Checks verdes, testado também no navegador em 390px. **Aguardando merge na `main`** (pedido do usuário).
- `main` já tem as telas do Antigravity (`feat/ui-screens` foi integrada; a branch remota ainda existe e pode ser apagada).

## O que mudou

- Repositórios, hooks de dados, `useToday()`, recorrência de tarefas e dados de exemplo. Ver `AGENTS.md` → _Camada de dados_.
- Páginas não importam mais `src/mocks`; os mocks alimentam o seed e os testes.
- Ajustes: "Carregar dados de exemplo" (só com banco vazio); removido o "Último backup" falso.

## Próximos passos

1. **Backup:** exportar/importar JSON (Ajustes) e "Apagar todos os dados" com confirmação. Claude Code.
2. **Desfazer exclusão:** toast com "Desfazer" (UI, Antigravity); `deleteTask` já devolve o snapshot e `restoreTasks` restaura. Hoje "Excluir tarefa" apaga direto.
3. **Telas que faltam (UI):** criar/editar projeto (não há como criar projeto sem os dados de exemplo), editar hábito ("Editar" leva para Novo hábito), escolher repetição na tarefa, criar evento da agenda.
4. Lembretes de hábito (`reminderTime` é salvo, mas nada notifica ainda).

## Sem validar no celular

- PWA instalado: dados persistindo entre aberturas, virada da meia-noite com o app aberto, teclado sobre o bottom sheet, safe area.
