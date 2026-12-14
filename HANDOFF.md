# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude Code, 2026-12-14

## Em andamento

- `feat/backup`: exportar/importar backup JSON e apagar todos os dados, com confirmação e desfazer. Checks verdes; fluxo completo testado no Chromium (exportar → apagar → importar). **Aguardando merge na `main`** (pedido do usuário).
- `main` tem as telas e a ligação com o banco. A branch remota `feat/ui-screens` já foi integrada e pode ser apagada.

## O que mudou

- Ajustes: exportar (baixa `foco-backup-AAAA-MM-DD.json`), importar (valida tudo antes; arquivo inválido não altera nada), apagar tudo. "Último backup" mostra a data real do último export neste aparelho.
- Ajustes é carregado sob demanda (o Zod só baixa ali); o bundle inicial continua com ~161 KB gzip.
- Ver `AGENTS.md` → _Camada de dados_ → Backup.

## Próximos passos

1. **UI (Antigravity):** criar/editar projeto, editar hábito, escolher repetição na tarefa, criar evento; toast com "Desfazer" para excluir tarefa (`restoreTasks` pronto). Na confirmação de ações destrutivas do `BottomSheet`, o foco inicial deveria ir para "Cancelar" (hoje vai para o botão principal).
2. **Claude Code:** lembretes de hábito (notificações), CI no GitHub Actions, deploy na Vercel.

## Sem validar no celular

- Backup no iPhone: download do JSON e escolha do arquivo no PWA instalado (testado só no Chromium do PC).
- PWA instalado: dados persistindo entre aberturas, virada da meia-noite com o app aberto, teclado sobre o bottom sheet, safe area.
