# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude Code (momentos marcantes na branch `feat/motion-moments`), 2026-12-16

## Em andamento

- **Momentos marcantes (branch `feat/motion-moments`; spec e plano em `docs/specs|plans/2026-12-16-motion-moments.md`):** o Rafael comparou sutil e marcante numa página de demonstração e escolheu marcante nos 4 momentos. Exceção nova no `DESIGN.md` §5 (até 420 ms com impulso, só em `src/styles/moments.css`, tudo parado com movimento reduzido). Concluir tarefa: caixa com pop e ripple, risco desenhado, segmento do anel varrendo, "+1" com impulso; fechar o dia: anel pulsa, 8 traços verdes, textos sobem, vibração dupla. Meta de hábito: aperto e número subindo a cada toque, círculo enchendo do centro, linha com fundo `accent-tint`, ponto de hoje pulsando. Painel em cascata com barras e números contando. Abas com indicador deslizante, ícone pulando e tela entrando pelo lado. Aguardando o Rafael ver o preview e pedir o merge.
- **Hoje (branch `feat/today-improvements`; spec e plano em `docs/specs|plans/2026-12-16-today-improvements.md`):** entregas 1 e 2 prontas. Tarefas em ordem de horário, prioridade alta e criação; bandeira de prioridade alta, ícone de repetição e "2/5" de subtarefas na linha; atraso como "ontem"/"há N dias". Concluir mostra "Desfazer" (que apaga a próxima ocorrência de tarefa repetida). Seção Atrasadas com "Mover para hoje" e "Adiar para amanhã"; "Fazer hoje" em Sem data. Hábitos logo depois das tarefas. Dia vazio com "Adicionar tarefa"; cartão "Amanhã" com o dia vazio ou fechado. Saudação na linha da data; sai o "Ver calendário". Aguardando PR.
- **Notas (na `main`, PR #6, merge `37d5c44`; spec e plano em `docs/specs|plans/2026-12-16-notes-improvements.md`):** entregas 1 e 2 prontas e revisadas. Fixar ou trocar o projeto não muda mais a data de edição. Card com "Hoje, 10:30"/"Ontem"/ano, primeira linha como título e progresso de checklist. Lista em seções (Fixadas, Hoje, 7 dias, 30 dias, Mais antigas), filtros vazios escondidos e busca também pelo projeto com o termo marcado. Barra com Desfazer/Refazer e Link (folha + linha "Abrir"; fecha o `[D-13]`). Menu "Mais opções" (Compartilhar, Duplicar, Excluir). "Nova nota" no detalhe do projeto, voltando ao projeto. Preview conferido pelo Rafael; itens de celular abaixo ainda sem checagem detalhada. Ficaram para specs próprias: item de checklist → tarefa e lixeira de 30 dias.
- **Hábitos (na `main`, merge `1f438ff`; spec e plano em `docs/specs|plans/2026-12-15-habits-improvements.md`):** entregas 1 e 2 prontas (faixa da semana com dias parciais, "Maior sequência" com o nome do hábito, ordem estável, hábitos semanais saem do dia ao bater a meta, dias passados marcáveis no calendário do detalhe, navegação por mês, folga ≠ falta, vibração ao marcar). Hábitos com quantidade também prontos (spec `2026-12-15-habit-quantity.md`; `db.version(3)` com `habitCounts`). Falta validar no celular (lista abaixo). Lembretes de hábito semanal com meta batida ainda disparam (`domain/reminders.ts` não olha a meta).
- **Sistema de cores (branch `claude/admiring-davinci-fngej7`; spec e plano em `docs/specs|plans/2026-12-16-color-system.md`):** o Rafael não gostou da paleta Esmeralda & Terracota do PR #4 (já na `main`): verde solto, linha do agora vermelha, pílulas pretas e bolinhas no Painel. Regra nova, igual em todas as telas:
  - Indigo para ação, seleção, progresso `< 100%`, **checks marcados**, **hoje** (número `text-accent-text font-semibold`, sem fundo) e **agora** (linha, ponto e hora em `accent-text`).
  - Verde (`positive`) **só a 100%** (o `ProgressBar` e o `ProgressRing` trocam sozinhos); terracota (`milestone`) **só no pontinho de prazo**; tags de prazo neutras ("Entregue" com check), atrasado em magenta.
  - Sem listras, sem `bg-primary` de destaque, % da Semana como texto, Mês sem "em dia" (o `onTrackDays` continua em `domain/`, sem uso na UI). Saíram do `theme.css`: `positive-tint/-text`, `milestone-tint/-text`, `bg-track-striped`. O ESLint barra essas classes e `bg-primary`/`text-bg` em `src/components|pages|app`.
  - Falta: prévia (capturas + preview da Vercel) aprovada pelo Rafael → PR para a `main` → merge quando ele pedir.
- **Branch do PR #4:** juntado na `main` (merge `38f29a0`); o mesmo nome de branch foi reaproveitado para o sistema de cores. A branch remota antiga não pôde ser apagada pela sessão (403).
- **Calendário `/agenda`:** falta a etapa 8 do Claude Code (`TODO(domain)` `buildSlotSelection` em `calendarViewModel.ts` → `domain/blocks.ts`).
- **Pendências da auditoria UX/UI (`P3` esforço `M`):** `[B-13]` subtarefas inline em `TaskEditor.tsx`, `[C-06]` (opcional `domain/habits.ts`). `[D-13]` resolvido em `feat/notes-improvements`.
- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`).

## Próximos passos

1. ~~**Aprovação e merge do Painel `/painel`.**~~ Feito: PR #3.
2. ~~**Visual novo em todo o app + `dayPlan` em Hoje.**~~ Feito: PR #4. A paleta foi substituída pelo sistema de cores (item seguinte).
   - **Sistema de cores:** aprovar a prévia, abrir o PR, juntar na `main`; depois validar no celular (lista abaixo).
3. **Calendário `/agenda` etapa 8 (`domain/blocks.ts`, Claude Code):** mover `buildSlotSelection` (`calendarViewModel.ts`) para `domain/blocks.ts` com testes.
4. Tratar os pendentes da auditoria UX/UI quando oportuno (`[B-13]`, `[C-06]`).
5. Fila depois do painel/visual: histórico de foco (tabela nova no Dexie + backup).
6. Rodar a validação real no Android Chrome listada abaixo.

## Sem validar no celular (Android, Chrome)

- **Momentos marcantes:** ripple e risco desenhado em títulos de 2 linhas, traços verdes ao fechar o dia (não podem ser cortados pelo cartão), vibração dupla, contador do hábito em toques rápidos, cascata do Painel sem tremer a rolagem, indicador das abas na posição certa após girar a tela, entrada da tela nova com o FAB parado, e tudo parado com "Remover animações" ligado no Android.
- **Hoje:** linha de tarefa em 390px com tag de atraso + área + hora + ícones + botão de ação (o título não pode sumir), toast "Desfazer" acima do FAB, linha da data com a saudação sem quebrar.
- **Notas:** "Compartilhar" abrindo o compartilhamento do Android (e a cópia, sem ele), "Abrir" do link em nova aba no PWA instalado, folha de link com o teclado aberto, cabeçalho do editor em 390px com projeto longo + alfinete + "⋯", `<mark>` da busca no claro/escuro.
- **Hábitos:** arco parcial da faixa da semana no claro/escuro, toque nos dias do calendário do mês (44px em 390px), vibração ao marcar, contador redondo nas linhas (toques seguidos) e o **Feito** da notificação num hábito com meta (deve encher a meta). Migração do banco para a v3 num PWA já instalado.
- **Sistema de cores:** linha do agora em `accent-text` sobre os blocos da `/agenda` no sol e no escuro, "hoje" só como número indigo (dá para achar sem a pílula?), checks indigo em Hoje e Hábitos, giro do "+" do FAB com a captura aberta.
- **Painel `/painel`:** leitura de `Projetos no tempo` em 390px, barras da `Semana`, toque nas células do `Mês` (`44px`) e o pontinho `milestone` de prazo no sol/escuro.
- **Calendário `/agenda`:** rolagem 24h, toque em blocos curtos, `QuickBlockSheet` pela grade.
- **Toast no topo & `NoteToolbar`:** posição sob `safe-area-inset-top` e legibilidade de `danger`.
- **Pílula de foco & `TabBar`:** posicionamento com FAB/safe area e toque em `SegmentedControl`/`Chip` em 390px.
- **PWA instalado, modo escuro, ciclo do dia & push:** `theme-color`, sem flash claro, teclado sobre `BottomSheet`, virada da meia-noite com app aberto, backup JSON e entrega real de lembrete Web Push (conferir nos logs se `api/reminders-deliver.ts` vai para a implantação de produção).
