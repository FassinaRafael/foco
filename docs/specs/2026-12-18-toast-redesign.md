# Toast embaixo, com X e linha de tempo (2026-12-18)

## Objetivo

O toast ficava no topo, na largura toda, e cobria o voltar, o título e as ações do cabeçalho por 6 s, sem jeito de fechar. Rafael escolheu a opção A entre três desenhadas: o mesmo cartão, embaixo.

## Como fica

- **Lugar:** embaixo, acima do que a tela já tem ali. `RootLayout` escolhe: abas + linha do FAB ou da pílula de foco (`above-tabbar-fab`), só abas (`above-tabbar`, Agenda), só a pílula (`above-fab`) ou a borda de baixo (`bottom`).
- **Folha ou diálogo aberto:** o toast vai para o topo (como antes), para não cobrir os botões da folha. `useModalOpen` observa o DOM (`[aria-modal="true"]`) só enquanto há toast na tela.
- **X:** botão "Fechar aviso" (44px) depois do Desfazer. Fecha sem rodar a ação.
- **Linha de tempo:** 3px `accent` na borda de baixo do cartão, esvazia da direita para a esquerda em 6 s (`animate-toast-life`, linear). Com o dedo ou o foco no toast, a linha para e o relógio também; ao soltar, continua com o tempo que faltava (antes recomeçava os 6 s). Escondida com movimento reduzido.
- **Entrada:** sobe com `animate-toast-in` embaixo; desce com `animate-toast-down` no topo.

## Fica igual

Um toast por vez, 6 s, Desfazer, região `role="status"` sempre montada, `z-50`.

## Fora

Fila de toasts, deslizar para fechar, toasts de tipos diferentes (erro, sucesso).

## Animação do Desfazer (ideia 4, escolhida em 18/12)

Ao tocar em Desfazer, a linha de tempo volta cheia, a mensagem vira um check com "Desfeito" (ou "Tarefa de volta" / "Subtarefa de volta"), os botões somem e o toast desce depois de 720 ms. Ao mesmo tempo, a tarefa ou subtarefa que voltou aparece na lista com o fundo índigo claro por cerca de um segundo. Se o desfazer falhar, o toast de erro substitui a confirmação.

Padronizado em todo Desfazer do app (pedido em 18/12, mesmo PR): notas, projetos, hábitos, áreas, eventos, anexos, concluir tarefa e subtarefas. O que voltou entra destacado, e o toast diz o que voltou ("Nota de volta", "Projeto de volta", "Evento de volta", "Tarefa reaberta" etc.). Desfazer de lote ou de mudança de data continua com "Desfeito".
