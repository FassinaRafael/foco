# Sessões de foco, blocos arrastáveis e microinterações

Inspiração: vídeo de conceito de app de produtividade (telas "Today" e "Schedule"), analisado em 2026-12-15. A gente aproveita as **interações** dele, não o visual: paleta, tipografia e tokens continuam os do `DESIGN.md`.

## Objetivo

Hoje o Foco mostra o que fazer, mas não ajuda a **fazer**. Esta feature adiciona:

1. **Sessão de foco** com timer, que começa em um toque a partir da próxima tarefa ou do evento atual e continua visível em Hoje como um card vivo.
2. **Arrastar para decidir tempo:** a duração do foco é escolhida arrastando o anel, e um evento rápido é criado arrastando e esticando um bloco numa mini linha do tempo.
3. **Microinterações:** o progresso do dia anima e mostra um "+1" ao concluir, o check é desenhado, o bottom sheet fecha ao ser arrastado para baixo e a transição do sheet para o card vivo é contínua.

## Telas e estados

### Card "A seguir" (Hoje, logo abaixo do card de progresso)

- **Sem sessão:** mostra o item sugerido por `pickUpNext` (ver Regras) com o título, um rótulo de contexto ("Agora · até 15:00", "13:00", "Tarefa de hoje") e o botão **Focar**. Se não houver sugestão, o card não aparece.
- **Sessão em andamento:** o mesmo card passa a mostrar "Em foco", o título, o tempo restante `mm:ss` (ou `h:mm:ss` a partir de 60 min) em `tabular-nums`, uma barra fina de progresso e os botões **Pausar/Retomar** e **Encerrar**. Tocar no card reabre o sheet de foco.
- **Sessão pausada:** o tempo fica parado e o rótulo muda para "Pausado".
- **Sessão concluída** (o tempo chegou a 0 com o app aberto): o card mostra "Sessão concluída", vibra uma vez (`navigator.vibrate(200)`, se houver) e oferece **Concluir tarefa** (só se a sessão veio de uma tarefa aberta), **+5 min** e **Fechar**.

### Sheet de foco (bottom sheet)

- Título do item, anel grande (ProgressRing ampliado, mesmo estilo) com a duração no centro.
- **Arrastar o anel** muda a duração: o ângulo é mapeado em minutos (volta completa = 60 min), com passo de 5 min, de 5 a 120 min. Passar de 60 continua na segunda volta.
- Chips **−5 min**, **+5 min**, **+15 min** ao lado.
- Botão primário **Começar foco** (ou **Atualizar** quando já existe sessão; nesse caso, a duração muda e o tempo já passado é mantido).
- Duração inicial: do evento atual, o que falta até o fim dele; de uma tarefa, 25 min; a última duração usada, se houver.

### Sheet "Novo bloco" (a partir de "Novo evento" na Agenda de Hoje)

- Campo de título e chips de sugestão com até 3 tarefas abertas de hoje (tocar preenche o título).
- **Mini linha do tempo** de 4 horas, começando na hora cheia anterior a agora, com marcações a cada hora, os eventos de hoje que caem na janela em cinza (`surface-dim`) e a linha de agora.
- O bloco começa no próximo quarto de hora depois de agora, com 30 min.
- **O bloco novo** (em `accent-tint` com borda `accent`) pode ser **arrastado** para mover e **esticado** pelas alças das pontas, com passo de 15 min, duração de 15 min a 4 h. Rótulo ao vivo "16:30–17:15 · 45 min".
- A janela não muda sozinha. As setas `‹ ›` andam 2 h para trás ou para frente, sem passar do dia de hoje.
- Se o bloco se sobrepõe a um evento, aparece o aviso "Choca com <título>" (só aviso, não impede).
- **Adicionar à agenda** cria o evento pelo `eventsRepo`. **Mais opções** abre a tela completa (`/agenda/novo?data=...`).
- O evento novo entra na lista da Agenda com animação de entrada e destaque breve.

## Regras

- **Uma sessão por aparelho.** Começar outra substitui a atual (o sheet avisa: "Substituir a sessão de <título>?").
- **O tempo sai de timestamps, nunca de contagem de ticks:** restante = duração − (agora − início − tempo pausado). Fechar o app, travar a tela ou recarregar não afeta o tempo.
- A sessão fica no `localStorage` (`foco_focus_v1`), como o tema: é estado efêmero do aparelho, **não entra no banco nem no backup**. Valor inválido ou corrompido é descartado sem erro.
- A última duração escolhida fica em `foco_focus_last_minutes_v1`.
- O tique de 1 s só roda enquanto há sessão em andamento e a página está visível. Ao voltar ao primeiro plano, o tempo é recalculado.
- Sessão concluída há mais de 12 h é descartada ao abrir o app.
- **`pickUpNext(tasks, events, now)`**, em ordem: (1) evento de hoje em andamento; (2) tarefa aberta de hoje com `dueTime` ainda não passado, a mais cedo; (3) primeiro evento de hoje que ainda não começou, se faltar ≤ 60 min; (4) tarefa atrasada mais antiga; (5) primeira tarefa aberta de hoje sem hora. Subtarefas (`parentId`) não entram.
- Sessão de uma tarefa que foi apagada ou concluída em outro lugar continua até o fim, mas sem o botão **Concluir tarefa**.

## Movimento e acessibilidade

- Sem dependências novas: Pointer Events, CSS e View Transitions API (`document.startViewTransition`, no Chrome Android). Onde ela não existe, a troca acontece sem animação.
- Toda animação nova respeita `prefers-reduced-motion: reduce` (some ou vira troca imediata), como as atuais.
- Durações curtas, no espírito do `DESIGN.md`: 150–250 ms, `ease-out`. Nada de mola exagerada.
- Arrastar sempre tem alternativa por teclado e leitor de tela:
  - anel: `role="slider"` com `aria-valuemin/max/now`, `aria-valuetext="45 minutos"`, setas ±5 e PageUp/PageDown ±15;
  - bloco: botão "mover" (setas ±15 min) e alças "início"/"fim" (setas ±15 min), cada um com `aria-label` e o horário em `aria-valuetext`.
- Alvos de toque ≥ 44px (alças incluídas, mesmo que o desenho seja mais fino).
- `touch-action: none` só nas áreas arrastáveis, para não travar a rolagem da página.

## Fora do escopo

- Notificação push no fim do foco com o app fechado (dá para reaproveitar a infra de lembretes depois).
- Histórico de sessões e minutos focados por tarefa ou projeto.
- Reordenar tarefas arrastando (precisa de campo de ordem e migração).
- Arrastar eventos já existentes na Agenda principal (só o bloco novo no sheet).
- Tela de agenda semanal.
