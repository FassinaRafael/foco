# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude Code, 2026-12-14

## Em andamento

- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`, deploy a cada push na `main`). CI do GitHub Actions verde na `main`.
- `main` tem telas, ligação com o banco e backup. A branch remota `feat/ui-screens` já foi integrada e pode ser apagada.

## O que mudou

- CI e deploy: ver `AGENTS.md` → _CI e deploy_.

## Próximos passos

1. **UI (Antigravity):** criar/editar projeto, editar hábito, escolher repetição na tarefa, criar evento; toast com "Desfazer" para excluir tarefa (`restoreTasks` pronto). Na confirmação de ações destrutivas do `BottomSheet`, o foco inicial deveria ir para "Cancelar" (hoje vai para o botão principal).
2. **Claude Code:** lembretes de hábito (notificações); ícones definitivos do PWA.

## Sem validar no celular (Android, Chrome)

- Instalar o PWA ("Instalar app") e abrir em tela cheia.
- Backup: download do JSON e escolha do arquivo no PWA instalado (testado só no Chromium do PC).
- Dados persistindo entre aberturas, virada da meia-noite com o app aberto, teclado sobre o bottom sheet, safe area.
- Atualização: depois de um deploy novo, o app instalado pega a versão nova ao reabrir.
