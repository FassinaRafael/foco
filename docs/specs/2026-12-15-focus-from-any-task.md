# Focar a partir de qualquer tarefa

Continuação de `docs/specs/2026-12-15-focus-sessions.md`. Hoje o foco só começa pelo card "A seguir" de Hoje, que escolhe o item sozinho. O Rafael quer decidir no que focar: começar um foco a partir de qualquer tarefa e ver o tempo correndo em qualquer tela.

## Telas e estados

### Detalhe da tarefa (`/tarefas/:id`)

- Botão **▶ Focar** (secundário, largura total) logo abaixo do card com o checkbox e o título.
- Não aparece se a tarefa está concluída.
- Se a sessão atual já é desta tarefa, o botão vira **Ajustar foco** e abre o painel em modo **Atualizar** (muda a duração e mantém o tempo já passado, como no card).
- Tocar em **Focar** abre o mesmo painel do anel de Hoje (`FocusSheet`), com o título da tarefa.

### Painel do anel (`FocusSheet`)

- Duração inicial, como em Hoje: a última usada ou 25 min.
- **Substituição:** se já existe uma sessão (em andamento, pausada ou concluída) de outro item, o painel mostra "Substituir a sessão de <título>?" e o botão primário vira **Substituir foco**. Confirmar encerra a anterior e começa a nova. Fechar o painel não muda nada.

### Pílula de foco (todas as telas, menos Hoje)

- Aparece sempre que existe sessão e a tela atual não é Hoje (Hoje já tem o card).
- **Posição:** acima da barra de abas quando ela aparece; no rodapé (acima da área segura) quando não aparece. Nas telas com FAB (detalhe do projeto), fica à esquerda do FAB, na mesma linha, sem cobrir o botão. O conteúdo da página e o toast ganham espaço para não ficarem embaixo dela.
- **Conteúdo:** ícone, estado e tempo e o título, numa linha só, cortado com "…":
  - em andamento: "▶ 24:12 · Revisar PR" (relógio em `tabular-nums`, tique de 1 s só enquanto roda);
  - pausada: "⏸ Pausado · 24:12 · Revisar PR";
  - concluída: "✓ Concluída · Revisar PR".
- **Tocar** leva para Hoje, onde o card tem os controles (pausar, encerrar, concluir tarefa). A pílula não tem botões próprios.
- Visual: `bg-surface`, `shadow-float`, `rounded-pill`, altura `h-touch`, texto Label. Entra com a animação curta já usada (`animate-toast-in` ou equivalente, ≤ 250 ms, desligada com movimento reduzido).
- Acessibilidade: é um link com `aria-label` completo ("Foco em andamento: Revisar PR, 24 minutos restantes. Abrir Hoje").

## Regras

- Continua **uma sessão por aparelho**; nada muda em `domain/focus.ts` nem no `localStorage`.
- O tempo da pílula sai do mesmo relógio por timestamps do card.
- Tarefa apagada ou concluída em outro lugar: a sessão segue até o fim, como hoje.

## Abordagens consideradas

1. **Escolhida: um controlador de foco no layout do app.** Um provedor no `RootLayout` guarda o painel do anel (uma instância só) e a pílula. Telas pedem "focar nesta tarefa" por um hook (`useFocusLauncher().open({ title, taskId })`). O card de Hoje passa a usar o mesmo hook. A regra de substituição fica num lugar só.
2. Cada tela monta o próprio `FocusSheet` com um hook compartilhado. Mais simples de começar, mas duplica o painel e a lógica de substituição em cada tela.
3. Navegar para Hoje e abrir o painel lá (`/?focar=<id>`). Não precisa de provedor, mas tira o usuário da tela onde estava, que é o que a pílula quer evitar.

O "como" foi deixado comigo; escolhi a 1 porque é a única que mantém um painel só e a regra de substituição num lugar.

## Fora do escopo

- Focar a partir de um evento fora de Hoje (o card de Hoje já cobre evento em andamento ou próximo).
- Botão de focar na linha da tarefa (lista) ou por gesto; só no detalhe.
- Controles (pausar/encerrar) na própria pílula.
- Concluídas hoje e histórico de foco: próximas entregas, com spec própria.

## Decisões minhas (para conferir)

- Botão no detalhe, abaixo do título, secundário e largura total.
- Rótulo **Substituir foco** quando já há sessão de outro item.
- Pílula leva para Hoje em vez de abrir o painel no lugar.
- Pílula também aparece para sessão concluída, até você fechar ou concluir no card.
