# Agenda: bugs, uma rolagem só, tarefas na grade e duplicar evento

Revisão da tela `/agenda`. Aprovado pelo Rafael em 2026-12-16 (itens 1–7, 9, 13 e 14 da lista de propostas; os números são os da lista).

## Entrega 1: bugs e etapa 8

- **1. A grade não volta sozinha.** A rolagem inicial roda só quando muda a vista ou o período (`scrollKey`). Hoje ela roda de novo a cada minuto (o `initialScrollMinute` de hoje é "agora − 1 h") e quando um evento novo começa mais cedo, jogando a grade de volta para cima.
- **2. Setas no seletor de vista.** ← → com o foco no seletor Dia · Semana · Mês trocam a vista e não andam a data. O atalho da página ignora teclas que um controle já tratou (`event.defaultPrevented`).
- **3. Blocos curtos na vista Dia.** Bloco com menos de 60 min vira uma linha só: título (cortado com reticências) e o horário ao lado, em `text-label`. A partir de 60 min, título em até 2 linhas e horário embaixo, como hoje. Antes, blocos de 30 e 45 min cortavam o título e escondiam o horário.
- **4. "Mais opções" leva o rascunho.** Do "Novo bloco", "Mais opções" abre o formulário com o título, o início e o fim já escolhidos (`/agenda/novo?data=…&inicio=HH:mm&fim=HH:mm&titulo=…`). Valores inválidos na URL são ignorados (data de hoje, próxima hora cheia, título vazio). Vale também para o "Novo bloco" de Hoje.
- **5. Pequenos.**
  - Mês: o leitor de tela lê "Quarta, 16 de dezembro, 1 evento" (antes: "2026-12-16, 1 eventos").
  - Excluir pelo painel de detalhes: toast "Evento excluído." e, se o desfazer falhar, "Não foi possível desfazer." (igual ao formulário).
  - Um título principal só: "Agenda" é o `h1` (no desktop fica só para leitor de tela); a data do período vira `h2`.
  - `?vista=` desconhecida (inclusive nomes como `toString`) volta para a vista padrão.
- **6. Etapa 8 do calendário.** `slotSelection(minute)` (bloco de 30 min no quarto de hora tocado + janela de 4 h começando 1 h antes) sai de `pages/Calendar/calendarViewModel.ts` para `domain/blocks.ts`, com testes. Novo `newBlockSelection(day, today, now)`: hoje usa o bloco a partir do próximo quarto de hora (como antes); outro dia começa às **09:00** (antes começava no horário de agora).

## Entrega 2: navegação e altura

- **7. Voltar do Android sai da Agenda.** ‹ ›, Hoje, a faixa da semana, o mês, o seletor de vista e o atalho de teclado **substituem** a entrada do histórico em vez de empilhar. O voltar sai da Agenda (ou volta para a tela de onde se veio, ex.: "Ver na agenda" do Painel). Recarregar continua abrindo o mesmo dia e vista.
- **9. Uma rolagem só.** Em `/agenda` a página tem a altura da tela (`h-dvh`) e só a grade rola, ocupando o espaço até a TabBar, no celular e no desktop. A vista Mês rola a área dela (grade + lista do dia). Em telas muito baixas (celular deitado) a grade tem altura mínima de 240px e a página volta a rolar. A lateral do desktop rola por dentro se passar da altura.

## Entrega 3: tarefas na grade e duplicar

- **13. Tarefas na grade.**
  - **Com hora:** tarefas do dia com `dueTime` (só as principais, `parentId` vazio) entram na grade no horário delas, ocupando 30 min para fins de colisão, dividindo colunas com os eventos. Visual de tarefa, diferente do evento: `bg-surface border border-border-subtle text-primary`, ícone de círculo (aberta) ou check (feita, `text-secondary line-through`). Na vista Dia o círculo é um botão de concluir (área de 44px) e o resto abre a tarefa (`/tarefas/:id`); na Semana o bloco todo abre a tarefa.
  - **Dia todo:** uma faixa entre o cabeçalho e as horas, com rótulo "Dia todo" na coluna das horas. Mostra os prazos de projetos ativos ("Prazo: Nome", ponto `milestone`, neutro; abre o projeto) e as tarefas do dia sem hora (com o mesmo círculo/check). Na Semana, até 2 itens por coluna e "+N" que abre o dia. Sem nada em nenhum dia visível, a faixa não aparece.
  - Concluir pela grade mostra o toast "<título> concluída." com "Desfazer" (mesma regra de Hoje: desfazer apaga a próxima ocorrência de tarefa repetida, se ainda não mexida). Reabrir não mostra toast.
  - Regras puras em `domain/calendarTasks.ts` (tarefas com e sem hora de um dia, ordem por hora e título) + testes. Mês, lateral e Hoje não mudam.
- **14. Duplicar evento.** No painel de detalhes, abaixo de Editar: "Duplicar para amanhã" e "Duplicar para a próxima semana" (mesmo horário e duração; `shiftEventDays` em `domain/events.ts`, com testes). Depois de duplicar, o painel fecha, a agenda vai para o dia da cópia e aparece o toast "Evento duplicado para <dia>." com "Desfazer" (apaga a cópia).

## Regras

- Componentes continuam burros: `TimeGrid` recebe os itens de tarefa e da faixa "Dia todo" já prontos; `CalendarPage` liga com os repositórios.
- Sem mudança no banco, no backup ou no service worker. Sem cor nova: tarefa usa `surface`/`border-subtle`, prazo usa o ponto `milestone`.
- Alvos de toque ≥ 44px; nada anima com `prefers-reduced-motion: reduce`.

## Fora

Deslizar para trocar o dia (8), resumo no topo da grade (10), lembrar a última vista (11), destaque do evento novo (12), eventos repetidos (15) e notas no evento (16). Arrastar tarefas ou eventos na grade.
