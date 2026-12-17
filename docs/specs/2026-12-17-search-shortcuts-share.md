# Busca geral, atalhos do ícone e compartilhar

Rodada 4 da lista de prioridades (ideias 8 e 9 de 2026-12-16). Não muda o banco: só lê, e o compartilhar cria uma tarefa ou nota como a captura já faz.

## Busca geral (`/busca`)

Um campo só que acha tarefas, notas, projetos, eventos e hábitos.

- Abre pelo botão de lupa no cabeçalho de Hoje (ao lado de Planejar e Ajustes). O campo já vem com o cursor.
- O texto fica no endereço (`/busca?q=…`), então voltar de um resultado mostra a mesma busca.
- Ignora maiúsculas e acentos ("reuniao" acha "Reunião"). Com várias palavras, o item precisa ter todas (em qualquer ordem).
- Onde procura:
  - **Tarefas:** título e anotações, abertas e concluídas, subtarefas incluídas.
  - **Notas:** título e texto.
  - **Projetos:** nome e descrição.
  - **Eventos:** título (uma linha por evento, mesmo se repetir).
  - **Hábitos:** nome.
- Resultados em grupos, nessa ordem: Tarefas, Notas, Projetos, Eventos, Hábitos. Em cada grupo, quem tem a palavra no título vem primeiro; tarefas abertas antes das concluídas. Cada grupo mostra 5 e um botão "Ver mais (N)".
- Cada linha tem o título com a parte achada em destaque e uma linha de apoio: projeto e data da tarefa (ou "Concluída"), trecho da nota em volta da palavra, prazo do projeto (ou "Arquivado"), dia do evento (e "Repete"), "Hábito".
- Tocar abre o item: `/tarefas/:id`, `/notas/:id`, `/projetos/:id`, `/agenda/:id`, `/habitos/:id`.
- Sem texto: "Busque por tarefas, notas, projetos, eventos e hábitos." Sem resultado: "Nada encontrado para "…"."

## Atalhos do ícone

No manifesto do PWA (`shortcuts`), segurando o ícone do app no celular:

- **Nova tarefa** → `/?novo=tarefa`: abre Hoje com a captura rápida na aba Tarefa.
- **Focar** → `/?focar=1`: abre Hoje com a folha de foco. Se já há um foco rodando, abre para ajustar; senão, para a sugestão "A seguir" (evento ou tarefa); sem sugestão, um foco livre chamado "Foco".
- **Nova nota** → `/notas/nova`.

O parâmetro sai do endereço depois de usado, para não reabrir ao recarregar. Com o banco vazio, o atalho pula a tela de boas-vindas.

O celular só lê os atalhos quando o app é instalado ou atualizado; pode levar um tempo para aparecerem.

## Compartilhar para o foco

No manifesto (`share_target`, GET, `/compartilhar` com `title`, `text` e `url`). Com o app instalado, o foco aparece na lista de compartilhar do celular (Android; o iPhone não oferece isso para PWAs).

Tela `/compartilhar`:

- Mostra o que chegou: título e texto, e o link (se houver). Muitos apps mandam o link dentro do texto: o primeiro link do texto vira o link.
- Título sugerido: o título recebido, senão a primeira linha do texto, senão o domínio do link. Editável.
- **Salvar como tarefa:** cria a tarefa sem data com esse título e, nas anotações, o texto e o link. Abre a tarefa.
- **Salvar como nota:** cria a nota com esse título e, no corpo, o texto e o link. Abre a nota.
- Sem nada recebido (endereço aberto à mão): "Nada foi compartilhado." com link para Hoje.

## Código

- Regras puras em `domain/search.ts` (`foldText`, `searchTerms`, `searchItems`, `highlightRanges`) e `domain/share.ts` (`parseSharedContent`, `sharedTaskNotes`, `sharedNoteContent`).
- Escolha do foco do atalho em `domain/upNext.ts` (`shortcutFocusTarget`).
- Telas `pages/Search/SearchPage.tsx` e `pages/Share/SharePage.tsx`; atalhos lidos em `pages/Today/useTodayShortcuts.ts`.
- Componente burro `components/search/SearchResultRow.tsx`.

## Fora

- Busca dentro de subtarefas de notas, histórico de foco e anotações de hábito.
- Atalho de teclado para a busca no computador.
- Receber arquivos e imagens pelo compartilhar (só texto e link).
