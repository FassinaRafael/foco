# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude Code, 2026-12-15

## Em andamento

- **Para o Antigravity: refinamento visual** aprovado pelo Rafael em 2026-12-15. Especificação completa em `docs/ui-refinement.md`: mesmo design (paleta, Geist, telas), só acabamento: progresso em segmentos, trilha de 7 dias nos hábitos, sombra hairline, pílulas e contadores, estados vazios e microinterações. Faça num branch `feat/ui-refinement`.
- Lembretes de hábito em produção (`main`). Verificado em produção com inscrição falsa: agendamento criado pela API, fila disparou no horário (< 1 min), função chamou o FCM e, com a inscrição inválida, apagou o agendamento do aparelho. **Falta o teste no celular** (notificação de verdade).
  - Atenção: no preview da branch, a fila ficou presa a uma implantação antiga (`dpl_5scm…`), mesmo com deploys novos. Em produção a primeira versão recebeu certo; depois de mudar `api/reminders-deliver.ts`, confira nos logs (`environment=production`) que a entrega vai para a implantação nova.
- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`, deploy a cada push na `main`). CI do GitHub Actions verde na `main`.

## O que mudou

- **Modo escuro**: tokens de cor em `src/styles/theme.css` (`:root.dark` + novos tokens `accent-text`, `scrim`, `track`, `toast-bg`, `toast-text`, `toast-action`), script anti-FOUC e `<meta name="theme-color">` dinâmico em `index.html`, gerenciador reativo em `src/lib/theme.ts` (`foco_theme_v1`), ajustes de contraste nos componentes (`BottomSheet`, `Toast`, `Switch`, `ProgressRing`, `TabBar` e textos/ícones `accent-text`) e seção **Aparência → Tema** (`Sistema / Claro / Escuro`) em `pages/Settings/AppearanceSection.tsx`.
- Pedidos de uso real (`feat/user-feedback`, na `main`):
  - Tarefas sem data ("Sem data" na captura e no detalhe; seção recolhida em Hoje).
  - Hábito dentro de projeto (formulário, detalhe do hábito e seção "Hábitos" no projeto).
  - Áreas de projeto personalizadas (Dexie v2, backup formato 2, "Nova área" no formulário, Ajustes → Áreas dos projetos).
  - Notas ricas com TipTap (negrito, itálico, sublinhado, tachado, 3 títulos, listas, tarefas, citação, código, bloco de código). Mudar a fonte ficou de fora (DESIGN.md: só Geist). O CSS das notas usa só variáveis de token e segue o tema escuro.
- Boas-vindas na primeira abertura (banco vazio): explica as quatro áreas e que os dados ficam no aparelho; "Começar", "Explorar com dados de exemplo" ou "Tenho um backup".
- Ajustes: saíram os itens de mentira (Tema e Google Calendar). "Sobre" mostra a versão de verdade: `package.json` + commit + data do build (`src/lib/buildInfo.ts`, injetado pelo `define` do `vite.config.ts`). Serve para conferir se o app instalado pegou o deploy novo.
- Lembrete de hábito com botão **Feito**: marca o hábito no dia do lembrete sem abrir o app (decisão pura em `src/sw/reminderNotification.ts`, testada).
- Confirmações destrutivas (`BottomSheet` de importar/apagar nos Ajustes) abrem com o foco em "Cancelar" (`initialFocusRef`).
- Ajustes virou a 5ª aba da barra inferior (saiu a engrenagem do topo de Hoje e o "voltar" dos Ajustes).
- Hábitos: "Excluir hábito" na tela de edição apaga o hábito e o histórico, com **Desfazer** no toast. O lembrete do hábito sai do servidor na próxima sincronização (o plano muda).
- Eventos: criar (`/agenda/novo`, link "Novo evento" na Agenda de Hoje), editar e excluir com desfazer (`/agenda/:id`, tocando no evento). Hoje mostra a agenda sempre (com "Nenhum evento hoje.") e "Próximos dias" (7 dias). Eventos que atravessam a meia-noite e eventos de dia inteiro ficaram fora.
- Tarefa: "Repetir" abre um bottom sheet (`components/tasks/RepeatPicker.tsx`) com não repetir / diário / semanal (dias da semana) / mensal e "a cada N". Sem data, a repetição começa hoje. `TaskDetailPage` foi dividida: o editor está em `pages/TaskDetail/TaskEditor.tsx` e as linhas de propriedade em `components/tasks/TaskPropertyRow.tsx`.
- Excluir tarefa mostra um toast "Tarefa excluída." com **Desfazer** (restaura a tarefa e as subtarefas). Toast global: `ToastProvider` no `RootLayout` + `useToast()`; regra visual no `DESIGN.md`.
- Projetos: criar (`/projetos/novo`, pelo FAB da lista, que antes abria a captura rápida) e editar (`/projetos/:id/editar`, botão "Editar" no detalhe): nome, área e prazo opcional, com arquivar/reativar no rodapé. Formulário compartilhado em `components/projects/ProjectForm.tsx`.
- Hábitos: editar (`/habitos/:id/editar`, formulário compartilhado `components/habits/HabitForm.tsx`), arquivar e reativar. A lista mostra também "Outros dias" (hábitos fora da agenda de hoje) e "Arquivados"; faixa da semana e mapa de calor contam só hábitos ativos.
- Lembretes de hábito por Web Push (ver `AGENTS.md` → _Camada de dados_ → Lembretes).

## Próximos passos

1. **Próximo (Antigravity):** refinamento visual de `docs/ui-refinement.md`, na ordem de lá.
2. Polimento no celular (rodada de uso real no Android e lista do que incomoda), de preferência depois do refinamento.

## Sem validar no celular (Android, Chrome)

- Instalar o PWA ("Instalar app") e abrir em tela cheia (conferir também o modo escuro: `theme-color`, contraste dos inputs nativos de data/hora e ausência de flash claro ao abrir).
- Backup: download do JSON e escolha do arquivo no PWA instalado (testado só no Chromium do PC).
- Dados persistindo entre aberturas, virada da meia-noite com o app aberto, teclado sobre o bottom sheet, safe area.
- Atualização: depois de um deploy novo, o app instalado pega a versão nova ao reabrir (conferir o commit em Ajustes → Sobre).
- Botão "Feito" na notificação: marca o hábito com o app fechado e, com o app aberto, a tela atualiza sozinha.
- Lembretes: chegada com o app fechado, atraso real (até 15 min no plano Hobby), toque abre o hábito, hábito já feito não notifica.
