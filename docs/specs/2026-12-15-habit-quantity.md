# Hábitos com quantidade

## Objetivo

Hábitos que se medem por número no dia ("8 copos de água", "20 páginas"). O dia conta como feito quando a contagem chega à meta. Até lá, a linha mostra o progresso e cada toque soma 1.

## Modelo

- `Habit.goal?: { amount: number; unit?: string }`: meta diária (2 a 999) e unidade opcional ("copos"). Sem `goal`, o hábito é de marcar, como hoje.
- Tabela nova `habitCounts` (`db.version(3)`): `{ id, habitId, date, count }`, um registro por hábito por dia (`&[habitId+date]`). Guarda a contagem do dia, inclusive a parcial.
- **O `HabitLog` continua sendo "dia feito".** O repositório mantém a regra: existe log ⇔ `count >= goal.amount`. Por isso sequência, taxa, faixa da semana, mapa, Painel, lembretes e o botão **Feito** da notificação não mudam.
- Backup: `habitCounts` opcional no formato 2 (backups antigos valem com `[]`), com referência ao hábito e sem dia repetido. `Habit.goal` opcional no schema.

## Repositório

- `setHabitCount(habitId, dia, count)`: limita a `[0, 999]`; `0` apaga o registro de contagem; cria ou apaga o log conforme a meta. Numa transação.
- `setHabitDone(habitId, dia, done)` em hábito com meta: marcar sobe a contagem até a meta (não reduz se já passou); desmarcar zera o dia (apaga contagem e log). Vale para o calendário do detalhe e para a notificação.
- `deleteHabit`/`restoreHabit` levam as contagens no snapshot.
- Editar a meta não reescreve dias passados: o que estava feito continua feito.

## Telas

- **Formulário:** cartão "Meta diária" com o switch "Contar quantidade". Ligado, mostra um contador `− N +` (padrão 8) e o campo "Unidade (opcional)".
- **Linha (Hábitos, Hoje, projeto):** no lugar do checkbox, um botão redondo de 36px dentro de uma área de toque de 44px. Sem meta batida: anel `accent` proporcional sobre `track` com o número no centro, e o toque soma 1 ("Adicionar 1 em Água, 3 de 8 copos"). Meta batida: círculo `accent` com check, e o toque volta 1 ("Desfazer 1 em Água, 8 de 8 copos"). Legenda: "3 de 8 copos · 5 dias".
- **Detalhe:** no lugar do botão "Marcar como feito hoje", um contador grande `−  3 de 8 copos  +`. O `+` passa da meta, para quem bebeu 10 copos. O calendário continua marcando ou desmarcando o dia inteiro.

## Fora

- Meta por semana em quantidade (ex.: "100 km por semana").
- Histórico de contagens no calendário (o mês mostra só feito / não feito).
- Lembrete com a contagem do dia no texto.
