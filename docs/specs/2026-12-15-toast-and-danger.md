# Toast no topo e vermelho para ações destrutivas

Pedido do Rafael (2026-12-15): o toast de exclusão é "um retângulo preto fora da paleta" logo acima do "+", e os botões de excluir não mostram o peso do que fazem. Aprovado no mesmo dia.

## Toast

- Sai do rodapé e aparece no **topo**, abaixo da área segura (`top: safe-area + gutter`), largura do app menos as margens, `z-50` (acima dos bottom sheets, para um erro vindo de um painel aberto ficar legível).
- Visual de card do app: `bg-surface`, `border border-border-subtle`, `shadow-float`, `rounded-card`; mensagem em Body `text-primary`; ação ("Desfazer") em `text-accent-text` com `hover:bg-accent-tint`.
- Entra descendo (`animate-toast-down`, 180 ms, desligada com movimento reduzido).
- Sem posição por tela: some `aboveTabBar`/`aboveFocusPill`, e os tokens `toast-*` saem do tema.
- Comportamento igual: 6 s, pausa ao tocar ou focar, um por vez.

## Vermelho destrutivo

- Tokens novos: `danger` (texto/ícone: claro `#B42318`, escuro `#F97066`: AA também sobre `surface-tint` e sobre o próprio hover), `danger-tint` (fundo do hover: claro `#FEE4E2`, escuro `#3D1A18`), `danger-fill` (botão cheio, `#D92D20` nos dois temas, para o branco manter contraste AA) e `danger-fill-pressed` (`#912018`).
- `Button` ganha `danger` (cheio, texto branco) e `danger-text` (texto `danger`, hover `danger-tint`).
- Onde entra: "Excluir tarefa", "Excluir evento", "Excluir hábito", "Apagar todos os dados" (`danger-text`); lixeira das áreas (ícone `danger`); "Apagar tudo" na confirmação (`danger`). "Substituir dados" (importar) continua azul.
- `DESIGN.md`: o vermelho é a única exceção à regra de um destaque, e só para destruir dados. "Arquivar hábito" não é destrutivo e continua como está.

## Abordagens

1. **Escolhida:** variantes no `Button` + tokens próprios; telas só trocam a variante.
2. Reusar `urgent-*` (magenta): mistura urgência com perigo e quebra a regra do magenta.
3. Classes soltas em cada tela: espalha a decisão e foge dos tokens.
