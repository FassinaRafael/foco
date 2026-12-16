# Ideias de Projetos (10 a 14)

Pedido do Rafael depois dos itens 1 a 9 (`2026-12-16-projects-improvements.md`): "ao final, talvez em outra branch, gostaria que fosse implementado as ideias novas 10-14 também". Branch `feat/projects-ideas`, em cima de `feat/projects-improvements`.

## 10. Excluir projeto

- "Excluir projeto" (texto vermelho) no fim de Editar projeto abre uma folha: "Excluir com as tarefas" ou "Excluir e manter as tarefas" (ficam sem projeto). Sem tarefas, só "Excluir projeto". "Cancelar" recebe o foco.
- Notas e hábitos do projeto nunca são apagados: ficam sem projeto.
- Depois, a lista de Projetos com o toast "Projeto excluído." e Desfazer, que devolve o projeto, as tarefas apagadas e os vínculos (menos o que já ganhou outro projeto).

## 11. Duplicar como modelo

- "Duplicar projeto" em Editar projeto cria "Nome (cópia)": ativo, sem prazo, mesma área, descrição, ícone e seções.
- As tarefas (e subtarefas) vêm abertas, sem data, hora nem repetição; mantêm prioridade, notas e seção. Abre a cópia.

## 12. Descrição

- Campo "Descrição (opcional)" no formulário; aparece sob o título do detalhe, em texto secundário, com as quebras de linha.

## 13. Ícone (sem cor)

- 12 ícones; tocar no escolhido de novo tira. Aparece no card da lista e ao lado do título do detalhe, sempre num quadrado `accent-tint` com ícone `accent-text`.
- Cor por projeto ficou de fora: quebraria o sistema de cores (indigo para ação, verde só a 100%, laranja só para prazo, rosa só para urgência).

## 14. Seções

- Card "Seções (opcional)" no formulário: renomear no lugar, ↑ / ↓ para ordenar (sem arrastar), remover, adicionar. Salva junto com o formulário (Descartar desfaz tudo).
- No detalhe, as abertas viram uma seção por grupo: primeiro as sem seção ("Tarefas"), depois cada seção com tarefas abertas. Concluídas continuam juntas.
- Na tarefa, a linha "Seção" (só em tarefa de topo de projeto com seções) troca a seção a cada toque, como "Projeto".
- Remover uma seção deixa as tarefas no projeto, sem seção. Trocar o projeto de uma tarefa tira a seção.

## Dados

- `db.version(4)`: índice `sectionId` em `tasks`. Campos novos são opcionais; backups antigos continuam importando (`description`, `icon`, `sections`, `sectionId` são `.optional()` no zod).
- **Produção:** o merge leva o banco para a versão 4 no aparelho do Rafael. Perguntar a ele antes.
