# Momentos marcantes: animações com mais presença

Aprovado pelo Rafael em 2026-12-16, depois de comparar sutil e marcante na página de demonstração: **marcante nos 4 momentos**. O resto do app continua na regra de 150–250 ms.

## Regra

- Só estes momentos passam da regra do DESIGN.md §5: até **420 ms** por movimento, com impulso no fim (`cubic-bezier(0.34, 1.56, 0.64, 1)` ou `ease-out` com passo acima de 1) e saída suave (`cubic-bezier(0.22, 1, 0.36, 1)`).
- Tudo vive em `src/styles/moments.css`, com prefixo `moment-`. Com `prefers-reduced-motion: reduce`, nada se move: o estado final aparece direto (sem ripple, sem traços, sem cascata, sem contagem).
- Vibração curta só onde já existe (`tapFeedback`) e uma vibração dupla (`celebrateFeedback`) ao fechar o dia e ao bater a meta de um hábito. iOS não vibra.

## 1. Concluir tarefa e fechar o dia

- **Checkbox ("Mola", escolhida em 2026-12-16 na página de propostas):** a caixa encolhe e volta com impulso (380 ms), o `accent` enche a caixa a partir do centro com mola (300 ms, `moment-fill-spring`) e o check salta enquanto se desenha (320 ms, 140 ms depois, `moment-check-spring`). Vale para toda caixa que é marcada ali, não para as que já aparecem marcadas.
- **Linha que sai da lista** (`TaskList`): a tarefa marcada fica no lugar, riscada, por 650 ms e depois recolhe (240 ms, `moment-row-leave`) até Concluídas. Com movimento reduzido ela fica 300 ms parada e sai sem animar. Uma tarefa que sai da lista por outro motivo sai na hora.
- **Título:** o risco atravessa o texto da esquerda para a direita (280 ms), em vez de aparecer de uma vez. Tarefas e hábitos.
- **Anel (`ProgressRing` em segmentos):** o segmento que acabou de ser feito se preenche varrendo (320 ms, 120 ms depois). Hoje e projeto.
- **"+1":** sobe com impulso e some (320 ms + 200 ms).
- **Fechar o dia** (Hoje, último item feito): o anel pulsa (400 ms), 8 traços verdes (`positive`) saem dele (420 ms), o título e a frase de baixo sobem de novo, e o celular vibra duas vezes. O texto continua o mesmo ("4 de 4 feitos" / "Tudo feito por hoje").
- **Fechar um projeto** (detalhe do projeto, última tarefa aberta concluída ali): o mesmo do dia, no anel do projeto (`components/projects/ProjectProgressCard.tsx`).

## 2. Meta de hábito

- **Contador:** cada toque dá um aperto com impulso (280 ms) e o número novo sobe (220 ms).
- **Ao bater a meta:** o mesmo check "Mola" das tarefas (o círculo dá um pop, o `accent` cresce do centro com mola, o check entra quicando) e o celular vibra duas vezes. Desde 2026-12-16, para todo check do app ser igual.
- **Linha do hábito** (com contador ou caixa): o fundo fica `accent-tint` e volta (fade 320 ms), o ponto de hoje na trilha pulsa (360 ms) e a sequência ("6 dias") sobe com o novo valor.

## 3. Painel em cascata

- Os cartões entram em cascata, subindo 24px (420 ms cada, 80 ms entre eles).
- As barras da semana crescem com impulso (380 ms, 40 ms entre elas); as barras de progresso (foco do dia e projetos) se preenchem da esquerda (320 ms).
- Os números (% da semana, "4/6", % dos projetos) contam de 0 até o valor (520 ms) só ao abrir a tela. Mudança depois aparece direto.

## 4. Troca de abas

- Um único indicador `accent-tint` desliza até a aba nova com impulso (320 ms) e estica no meio do caminho.
- O ícone da aba nova dá um pulo (320 ms).
- A tela nova entra do lado da aba escolhida (18px, 240 ms), usando `left` e não `transform`, para não mexer em nada `fixed` (FAB, pílula de foco).

## Fora

- Outras telas e transições entre páginas que não são abas.
- Som.
