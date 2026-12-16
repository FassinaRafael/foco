# Notas: correções e ajustes de uso

Revisão da aba Notas (lista, editor e a seção de notas do projeto). Duas entregas nesta branch, sem mudar o banco. Transformar item de checklist em tarefa e a lixeira ficam para specs próprias.

## Objetivo

Fixar uma nota mexe na data de edição, links não abrem, não há desfazer no celular e a exclusão fica no fim da nota. A lista mostra datas ambíguas, "Sem título" quando a nota tem texto e filtros vazios. Corrigir isso e deixar a lista e o editor mais fáceis de usar.

## Entrega 1: correções

### A. Data de edição só muda com o texto

- `updateNote` grava `updatedAt` só quando o patch traz `title`, `content` ou `format`. Fixar/desafixar e trocar o projeto não mexem na data nem na ordem da lista.

### B. Links

- Botão **Link** na barra de formatação (ícone `Link`). Abre um `BottomSheet` "Link" com um campo de endereço:
  - com texto selecionado, o link vai no texto; sem seleção, o endereço é inserido como texto com link;
  - dentro de um link, o campo vem preenchido e aparece **Remover link** (botão `secondary`: tira o link, não apaga dados);
  - endereço sem protocolo ganha `https://`. Só `http:`, `https:` e `mailto:` são aceitos; outro protocolo mostra "Endereço inválido.".
- Cursor dentro de um link: abaixo da barra, uma linha com o endereço (truncado, `text-label text-secondary`) e **Abrir** (`<a target="_blank" rel="noopener noreferrer">`, 44px). Isso fecha o `[D-13]`.

### C. Desfazer e refazer

- Dois botões no começo da barra (`Undo2`, `Redo2`): "Desfazer" e "Refazer", desabilitados quando não há o que desfazer/refazer.

### D. Data do card

- `formatNoteCardDate(updatedAt, hoje)`: "Hoje, 10:30", "Ontem", "14 dez" (mesmo ano), "14 dez 2025" (outro ano). Vale na lista de Notas e no detalhe do projeto.

### E. Nota sem título

- No card, nota sem título usa a primeira linha do texto como título e as linhas seguintes como prévia (`noteCardText`). Sem título e sem texto: "Sem título".

### F. Filtros sem notas

- Chip de área com 0 notas some (fica visível só se for o filtro selecionado).

## Entrega 2: ajustes de uso

### G. Menu da nota

- O botão "Excluir nota" do fim da nota sai. No cabeçalho, ao lado do alfinete, um botão "Mais opções" (`Ellipsis`, 44px) abre o `BottomSheet` "Opções da nota", só para nota salva:
  - **Compartilhar:** `navigator.share({ title, text })` com o texto puro; sem a API, copia para a área de transferência e mostra "Texto copiado.". Cancelar o compartilhamento não mostra nada.
  - **Duplicar:** cria "<título> (cópia)" com o mesmo texto, projeto e sem fixar; abre a cópia; toast "Nota duplicada.".
  - **Excluir nota** (`danger-text`): mesma exclusão com Desfazer de hoje.

### H. Lista agrupada

- A lista vira seções (`Section` com contador): **Fixadas**, **Hoje**, **Últimos 7 dias**, **Últimos 30 dias**, **Mais antigas** (`groupNotesByRecency` em `domain/notes.ts`). Seção vazia não aparece. Dentro de cada seção, mais recente primeiro.
- O alfinete sai do card na lista de Notas (a seção "Fixadas" já diz isso). No detalhe do projeto, sem seções, ele continua.

### I. Progresso da checklist no card

- Nota com lista de tarefas mostra uma tag neutra com `ListChecks`: "3 de 5" (`noteChecklistProgress`). Sem itens, sem tag.

### J. Busca

- A busca também acha pelo nome do projeto.
- Com busca ativa, a prévia do card mostra o trecho em volta do primeiro resultado (`noteSnippet`, com "…" quando corta) e o termo em `<mark>` (`bg-accent-tint text-accent-text`, sem itálico ou negrito novo).

### K. Nova nota no projeto

- No detalhe do projeto, a seção "Notas do projeto" aparece sempre (projeto não arquivado), com a ação "Nova nota" (texto `accent-text`, 44px) e, vazia, "Nenhuma nota neste projeto.". Projeto arquivado: só aparece se houver notas, sem ação.
- "Nova nota" abre `/notas/nova?projeto=<id>`; o editor começa com o projeto escolhido (se existir e estiver ativo). Voltar vai para a tela de onde veio.

## Fora

- Transformar item de checklist em tarefa (spec própria).
- Lixeira com 30 dias (`deletedAt`, spec própria).
- Filtro por projeto, ordenação manual, notas com imagem.
