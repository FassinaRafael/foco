# Concluídas hoje

Hoje, uma tarefa concluída tem destinos diferentes: a que vence hoje fica riscada no meio de "Tarefas"; a atrasada ou sem data some da tela, e o total do progresso encolhe em vez de "feitos" subir. Parece que nada aconteceu. Aprovado pelo Rafael em 2026-12-15.

## Telas e estados (Hoje)

- **Tarefas** mostra só o que está aberto: atrasadas e de hoje (subtarefas fora, como hoje).
- **Concluídas hoje · N**: seção recolhida logo abaixo de "Tarefas" (mesmo padrão de "Sem data": contagem no título e "Mostrar" / "Ocultar"; o leitor de tela ouve "Mostrar concluídas hoje (N)"). Lista riscada do que foi concluído hoje, mais recente primeiro. Desmarcar devolve a tarefa à lista de origem (Tarefas ou Sem data); uma tarefa com data futura volta só para o projeto, fora de Hoje. Como a linha sai da lista na hora, um aviso para leitor de tela diz para onde foi ("<título> concluída. Está em Concluídas hoje." / "<título> reaberta.").
- Sem nenhuma aberta e com concluídas, a tela não mostra "Nada para hoje": mostra o progresso ("Tudo feito por hoje") e a seção.

## Regras

- **Concluída hoje** = tarefa de topo (`!parentId`), `done`, e (`doneAt` cai hoje no fuso local **ou** `dueDate` é hoje). Ordem: `doneAt` mais recente primeiro (comparando instantes); sem `doneAt` no fim. Uma tarefa concluída antes da data aparece em Concluídas hoje no dia da conclusão e de novo no dia da data: é intencional, a tarefa era do plano daquele dia.
- **Progresso de tarefas** = abertas (atrasadas + de hoje) + concluídas hoje. Concluir qualquer tarefa faz "feitos" subir; nunca encolhe o total.
- Regra pura em `domain/todayTasks.ts` com teste.

## Abordagens

1. **Escolhida:** seção própria em Hoje, calculada das tarefas já carregadas por uma função pura.
2. Manter concluídas riscadas no meio da lista e incluir atrasadas/sem data: é a bagunça de hoje.
3. Tela de histórico: outra entrega.

## Fora do escopo

Histórico de dias anteriores, concluídas de subtarefas, mudanças no banco (o `doneAt` já existe).
