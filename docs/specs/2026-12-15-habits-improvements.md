# Hábitos: correções e ajustes de uso

Revisão da aba Hábitos (lista, detalhe e a seção de Hoje). Duas entregas nesta branch; os hábitos com quantidade têm spec própria (`2026-12-15-habit-quantity.md`).

## Objetivo

A aba mostra números que enganam (faixa da semana, "Sequência atual" sem dono), não deixa corrigir um dia esquecido e cobra hábitos semanais que já bateram a meta. Corrigir isso sem mudar o banco.

## Entrega 1: correções

### A. Faixa da semana com progresso real

- Cada dia mostra quantos hábitos foram feitos de quantos contavam naquele dia (`habitDayCounts`), com a mesma regra do Painel (`dayPlan`).
- Estados: **todos feitos** (círculo `accent` com check), **parcial** (anel com o arco `accent` proporcional sobre `track`), **nenhum** (`surface-tint`), **hoje sem nada feito** (borda `accent`, como antes), **futuro** e **sem hábitos no dia** (`surface-tint`).
- `aria-label`: "Segunda: 2 de 4 hábitos" / "Segunda: sem hábitos".

### B. Marcar dias passados

- No detalhe, os dias do calendário do mês até hoje viram botões: tocar marca ou desmarca o hábito naquele dia (`setHabitDone(habitId, dia, ...)`). Dias futuros não são tocáveis.
- Rótulo: "Marcar 12 de dezembro" / "Desmarcar 12 de dezembro".

### C. Ordem estável

- `useHabits()` lê em ordem de criação (`orderBy("createdAt")`); antes vinha pela ordem do UUID.
- Nas listas do dia (Hábitos e Hoje), `sortHabitsForDay`: pendentes primeiro, feitos no fim; dentro de cada grupo, por horário de lembrete (sem lembrete no fim) e depois por criação.

### D. "Maior sequência" com dono

- O card de resumo passa a se chamar **Maior sequência** e mostra o nome do hábito dono dela (`pickTopStreak`). O recorde exibido é o desse mesmo hábito.
- Prioriza hábitos por dia; só usa semanas quando todos os ativos são "vezes por semana" (regra atual).
- Sem nenhuma sequência ativa: "0 dias" e a legenda "Nenhuma sequência ativa" (ou "Marque um hábito para começar" sem histórico). Hábito arquivado: calendário só para leitura.

### E. Hábitos "vezes por semana"

- `isHabitDueOn(habit, logs, dia)`: um hábito semanal conta no dia se foi feito nele ou se a meta da semana ainda não tinha sido batida antes dele. Vale para Hábitos, Hoje e o Painel (`dayPlan`).
- Meta batida e não feito hoje: sai de "Hábitos de hoje" e vai para "Outros dias" com "Meta da semana batida (3 de 3)".
- A linha mostra o progresso da semana na legenda: "2 de 3 na semana · 1 semana".

## Entrega 2: ajustes de uso

- **Feitos descem:** consequência do `sortHabitsForDay`.
- **Navegação no mês do detalhe:** botões ‹ › no cabeçalho do calendário; não passa do mês atual nem volta antes do mês de criação ou do primeiro registro.
- **Folga ≠ falta** no calendário do mês (`habitDayStatus`): feito (`accent`), falta (dia programado já passado sem registro: `surface-tint`), folga (dia não programado ou antes da criação: número `text-secondary` com opacidade reduzida), aberto (hoje ou dia de hábito semanal: número normal), futuro. Sem legenda (o DESIGN.md proíbe legendas de bolinhas); uma linha abaixo diz "Toque num dia para marcar ou desmarcar."
- **Detalhe sem repetição:** sai o mapa de 12 semanas do detalhe (o mês navegável cobre). Fica na lista.
- **Botão em dia sem agenda:** acima do botão, "Hoje não está na agenda deste hábito." ou "Meta da semana já batida (3 de 3)." O botão continua funcionando.
- **Vibração curta ao marcar** (`navigator.vibrate(10)` quando existir), em Hábitos, Hoje e no detalhe.

## Fora

- Reordenar hábitos à mão (pediria campo `order` e arraste).
- Estatísticas por dia da semana, agrupar por período do dia, pausa/folga planejada, nota no registro.
