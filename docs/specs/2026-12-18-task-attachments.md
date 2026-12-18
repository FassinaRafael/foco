# Anexos em tarefas e subtarefas

## Objetivo

Guardar fotos e arquivos junto da tarefa ou da subtarefa (foto do quadro, PDF do modelo, comprovante), no próprio aparelho, sem servidor. Telas aprovadas pelo Rafael no canvas "Anexos no foco" (8 telas, 2026-12-18).

## Escolhas aprovadas

- **Fotos menores ao salvar:** JPEG, PNG e WebP com mais de 1 MB ou mais de 2000 px no lado maior são redesenhadas com no máximo 2000 px, em JPEG qualidade 0,82 (cerca de 1 MB). Se o navegador não conseguir redesenhar, ou o resultado ficar maior, guarda o original. GIF e HEIC ficam como vieram.
- **Limite de 10 MB por arquivo**, contado depois de reduzir a foto.
- **Backup à parte:** o JSON continua sem arquivos. Ajustes → Anexos exporta um `.zip` (`foco-anexos-AAAA-MM-DD.zip`) com `arquivos/<id>/<nome>` e `foco-anexos.json` dizendo a tarefa de cada um. Importar o `.zip` soma (ou troca, pelo mesmo id) e não apaga nada. Biblioteca nova: `fflate` (zip pequeno, sem dependências).
- **Armazenamento persistente:** ao salvar o primeiro anexo, o app pede `navigator.storage.persist()`. Nada aparece na tela; o Chrome decide sozinho (app instalado costuma ganhar).

## Como funciona

- Banco v6: `attachments` (descrição: id, taskId, nome, tipo, tamanho, data) e `attachmentFiles` (bytes como `ArrayBuffer`). As listas contam anexos sem ler os arquivos.
- Tarefa e subtarefa ganham o bloco **Anexos** entre Subtarefas e Notas (na subtarefa, depois de "Subtarefa de"). Fotos em miniaturas de 3 colunas; outros arquivos em linhas com tipo e tamanho ("PDF · 1,4 MB") e a lixeira.
- **Anexar arquivo** abre a folha "Anexar": Tirar foto (câmera traseira), Escolher da galeria (várias fotos) e Escolher arquivo (qualquer tipo, vários).
- Toque na foto abre em tela cheia (fundo escuro nos dois temas, token `viewer`), com "1 de 2", Compartilhar (onde o celular compartilha arquivos) e Excluir. Toque num arquivo baixa o arquivo, e o Android oferece abrir.
- Excluir um anexo mostra "Anexo excluído." com Desfazer.
- Arquivo acima do limite: linha vermelha sob o bloco ("Aula gravada.mp4 tem 48 MB e não foi anexado. O limite é 10 MB por arquivo."), e os outros do mesmo envio entram ("Os outros 2 arquivos foram anexados.").
- Sem espaço no navegador: linha vermelha "Não deu para salvar: o navegador está sem espaço. Libere espaço no celular ou exclua anexos antigos."
- Linhas de tarefa (Hoje, projeto, subtarefas) mostram um clipe com o número de anexos da tarefa e das suas subtarefas.
- Ajustes → Anexos: espaço usado pelos anexos, "12 arquivos em 7 tarefas", barra do espaço que o foco ocupa (quando o navegador informa), Exportar anexos (.zip) e Importar anexos.

## Regras

- Excluir uma tarefa leva os anexos dela e das subtarefas; o Desfazer devolve tudo. O mesmo vale para excluir projeto com as tarefas e cortar tarefa na revisão da semana.
- "Apagar todos os dados" apaga os anexos também, e o Desfazer devolve.
- Importar o backup JSON não mexe nos anexos.

## Limites aceitos

- Anexos que pertenciam a tarefas que não existem mais depois de importar um JSON ficam guardados (contam no espaço) até "Apagar todos os dados".
- Sem miniatura de PDF; o arquivo aparece como linha.
- Projetos e notas ainda não têm anexos (o modelo aceita, por `taskId`, só tarefas).
