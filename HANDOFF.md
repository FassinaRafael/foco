# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude Code, 2026-12-14

## Em andamento

- `feat/habit-reminders`: lembretes de hábito por Web Push (Vercel Schedules + Queues + VAPID). Checks verdes; chaves VAPID já estão na Vercel (Production e Preview). No preview, `PUT`/`DELETE /api/reminders` criam, atualizam e apagam agendamentos de verdade, e a fila chama `api/reminders-deliver` no horário (atraso real < 1 min).
  - **Bloqueio:** a fila desta branch entrega sempre para a implantação `dpl_5scm…` (commit `1d1e8f2`, ainda com o import quebrado do `web-push`), mesmo com implantações mais novas no alias da branch e com agendamentos criados depois. Por isso o envio do push ainda não foi visto funcionando. Próximo teste: apagar as implantações de preview antigas dessa branch ou validar direto em produção.
- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`, deploy a cada push na `main`). CI do GitHub Actions verde na `main`.

## O que mudou

- Ajustes → "Notificações": liga/desliga os lembretes neste aparelho. Ver `AGENTS.md` → _Camada de dados_ → Lembretes e _CI e deploy_.
- Novo `components/ui/Switch.tsx` (alvo de toque 44px), usado também em "Novo hábito".
- Service worker agora é próprio (`src/sw/sw.ts`).

## Próximos passos

1. **UI (Antigravity):** criar/editar projeto, **editar hábito (inclusive o horário do lembrete)**, escolher repetição na tarefa, criar evento; toast com "Desfazer" para excluir tarefa (`restoreTasks` pronto). Na confirmação de ações destrutivas do `BottomSheet`, o foco inicial deveria ir para "Cancelar".
2. **Claude Code:** ícones definitivos do PWA; botão "Feito" na notificação (marcar o hábito pelo service worker).

## Sem validar no celular (Android, Chrome)

- Instalar o PWA ("Instalar app") e abrir em tela cheia.
- Backup: download do JSON e escolha do arquivo no PWA instalado (testado só no Chromium do PC).
- Dados persistindo entre aberturas, virada da meia-noite com o app aberto, teclado sobre o bottom sheet, safe area.
- Atualização: depois de um deploy novo, o app instalado pega a versão nova ao reabrir.
- Lembretes: chegada com o app fechado, atraso real (até 15 min no plano Hobby), toque abre o hábito, hábito já feito não notifica.
