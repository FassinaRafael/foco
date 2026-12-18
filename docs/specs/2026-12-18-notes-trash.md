# Lixeira de notas (30 dias)

## Objetivo

Excluir uma nota pelo menu não apaga mais de vez: ela vai para a lixeira, de onde dá para restaurar por 30 dias. Depois disso, ela some sozinha.

## Telas e estados

- **Editor da nota, "⋯":** a opção "Excluir nota" (vermelha) virou a linha neutra "Mover para a lixeira" (ícone de lixeira). O toast diz "Nota movida para a lixeira." com Desfazer, e a tela volta para onde estava. A nota vazia que é descartada ao voltar continua sendo apagada de vez ("Nota vazia removida.").
- **Notas:** no fim da lista, a linha "Lixeira · N notas" com uma seta, só quando a lixeira não está vazia (aparece também abaixo do estado vazio). Notas na lixeira não aparecem na lista, nos chips, na busca da aba, na busca geral nem no projeto.
- **Lixeira (`/notas/lixeira`):** voltar para Notas, título "Lixeira" e a legenda "As notas ficam aqui por 30 dias e depois são apagadas de vez." Cada linha mostra o título, o começo do texto e "Apaga em N dias" ("Apaga amanhã" no último dia, com a tag de urgência). A que foi para a lixeira por último vem primeiro. No fim, "Esvaziar lixeira" (texto vermelho) com confirmação. Vazia: "A lixeira está vazia." com "Voltar para Notas".
- **Folha da nota na lixeira:** título, "Na lixeira há X dias · apaga em N dias", o texto, "Restaurar" (volta ao mesmo lugar, com o projeto e o alfinete) e "Apagar de vez" (vermelho, com confirmação; o foco começa em "Cancelar").
- **Nota na lixeira aberta pelo endereço:** "Esta nota está na lixeira." com "Abrir a lixeira" (não abre o editor, para não editar uma nota apagada).

## Regras

- `Note.deletedAt?` marca a hora em que a nota foi para a lixeira. Sem índice e sem `db.version` nova (registros antigos não têm o campo). Ir e voltar da lixeira não muda o `updatedAt`.
- O prazo conta em dias locais: a nota é apagada no 30º dia depois do dia em que foi para a lixeira (`domain/noteTrash.ts`, `TRASH_DAYS`). Data no futuro (relógio mudado) conta como hoje.
- A limpeza (`purgeExpiredNotes`) roda ao abrir o app (`useNoteTrashPurge` no `RootLayout`) e ao abrir a lixeira.
- O backup leva as notas da lixeira com o `deletedAt`; ao restaurar um backup, elas voltam para a lixeira.

## Fora

- Lixeira para tarefas, projetos ou hábitos (eles continuam com Desfazer).
- Desfazer depois de "Apagar de vez" ou "Esvaziar lixeira" (tem confirmação antes).
