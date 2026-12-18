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
