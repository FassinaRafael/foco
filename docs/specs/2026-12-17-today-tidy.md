# Arrumação de Hoje

Hoje estava acumulando cartões acima das listas (Planejar o dia, Revisão da semana, progresso, A seguir) e outros abaixo (backup, Sem data, Próximos dias). Rafael escolheu, em 2026-12-17, as opções A, B e C da proposta, e mais duas mudanças: Sem data vai para Planejar o dia e o backup vai para Ajustes. A ordem das listas aprovada em 16/12 não muda. Não mexe no banco.

## Ordem de Hoje

Cabeçalho, uma faixa de aviso, o cartão do dia, Atrasadas, Tarefas, Concluídas hoje, Hábitos, Agenda e, por último, a linha Sem data.

## A: uma faixa de aviso

`TodayNotice` mostra **um** aviso por vez, em `NoticeStrip` (ícone, título, resumo de uma linha, ação e "Agora não"):

1. **Revisão da semana** (domingo, mesma regra de antes), ação **Revisar**.
2. **Planejar o dia** (uma vez por dia, mesma regra de antes), ação **Planejar**.

Dispensar ou usar um aviso marca como antes (`foco_week_reviewed_v1`, `foco_day_planned_v1`), e o próximo aviso pode aparecer.

## B: cartão do dia

Progresso e A seguir viram um cartão só. Em cima, o anel com "X de Y feitos", "Ver semana", o subtítulo e uma linha "2 de 5 tarefas · 1 de 3 hábitos" (no lugar dos dois blocos). Embaixo, separado por uma linha fina, o A seguir ou a sessão de foco. O lugar do A seguir é sempre o mesmo, para a sessão não reiniciar. O cartão some só quando não há progresso nem nada a seguir.

## C: Agenda só de hoje

A Agenda de Hoje mostra os eventos de hoje. Os próximos 7 dias viram uma linha "Próximos 7 dias · N eventos", que abre a Agenda na semana a partir de amanhã. A linha não aparece sem eventos nesses dias.

## Sem data vai para Planejar o dia

Planejar o dia passa a listar **todas** as tarefas abertas de topo sem data, com ou sem projeto (a linha mostra o nome do projeto, ou "Sem data"). Em Hoje, a seção recolhida "Sem data" e o botão "Fazer hoje" saem. No lugar, uma linha "Sem data · N tarefas" com "Planejar" abre `/planejar`. Com o dia vazio, a mensagem passa a ser "Nada para hoje. Puxe uma tarefa em Planejar o dia ou crie uma nova."

## Backup vai para Ajustes

O cartão de backup sai de Hoje, e o "Depois" (adiar por 3 dias) deixa de existir. Em Ajustes, a linha do backup mostra o aviso em `text-primary` quando nunca houve backup neste aparelho ou o último tem mais de 7 dias ("Seu último backup foi há 9 dias. Seus dados ficam só aqui, então vale exportar uma cópia."). Com um backup recente, mostra "Último backup: 10 dez" como antes.

## Fora desta rodada

Recolher os hábitos já feitos (opção D) não foi escolhido.
