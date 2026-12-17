# Horário de hábito na Agenda

Rafael quer separar um horário na Agenda para um hábito que já existe (ex.: "Academia") e hoje não dá: evento e hábito não se ligam. Pedido de 2026-12-17.

## Como fica

- **Criar a partir do hábito:** no detalhe do hábito, o botão **Reservar horário na Agenda** abre `/agenda/novo?habito=<id>` com o nome do hábito, o hábito escolhido e a repetição nos dias do hábito (todo dia, ou os dias da semana dele; "N vezes por semana" não tem dias fixos e fica sem repetição). Tudo pode ser mudado antes de salvar.
- **Criar ou editar pelo formulário do evento:** um cartão **Hábito** com chips ("Nenhum" + hábitos ativos). Escolher um hábito põe o nome dele no evento quando o nome está vazio (ou ainda é o do hábito anterior) e oferece os dias do hábito quando o evento ainda não repete. Um hábito arquivado continua aparecendo só no evento que já estava ligado a ele.
- **Na Agenda:** o bloco (grade da semana/dia e lista do dia no celular) mostra uma chama antes do nome; quando o hábito foi feito naquele dia, um check. Na lista do celular, a linha da hora diz "Hábito" ou "Hábito feito".
- **No detalhe do evento:** uma linha "Hábito · Academia" (toque abre o hábito) com o botão **Marcar como feito**, que marca o hábito no **dia do evento**. Tocando de novo ("Feito") desmarca. Hábito com meta enche a meta, como o "Feito" da notificação. Num dia que ainda não chegou, aparece "Marca no dia"; num hábito arquivado, "Arquivado".

## Dados

`CalendarEvent.habitId?: ID`, sem índice. **Não muda a versão do banco** (continua v5): o Dexie guarda campos sem índice sem migração, como `repeatUntil`. O backup aceita o campo como opcional, então backups antigos continuam válidos. Duplicar o evento leva o hábito junto. Hábito excluído: o evento fica como um evento comum (a ligação é ignorada).

## Fora desta rodada

- Marcar o hábito direto no bloco, sem abrir o detalhe.
- Marca de hábito na Agenda de Hoje, no Mês e na faixa "Dia todo".
- Concluir o hábito sozinho ao terminar uma sessão de foco no bloco.
