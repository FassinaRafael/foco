# Anexos em projetos e notas

## Objetivo

Levar os anexos das tarefas (spec `2026-12-18-task-attachments.md`) para projetos e notas, com a mesma base: arquivos só no aparelho, fotos menores ao salvar, limite de 10 MB, backup em `.zip`. Telas aprovadas pelo Rafael no canvas "Anexos no foco: projetos e notas" (2026-12-18), com Duplicar copiando os anexos e Compartilhar mandando só o texto.

## Como funciona

- Banco v7: `attachments` ganha os índices `projectId` e `noteId`. Cada anexo tem exatamente um dono (`taskId`, `projectId` ou `noteId`). Os antigos já têm `taskId`, então não há migração de dados.
- **Projeto:** o bloco Anexos fica depois de "Notas do projeto" e só aparece quando há arquivos. Sem arquivos, a linha do fim ganha "Anexar" ("Sem hábitos, notas nem anexos."). Projeto arquivado mostra os arquivos para abrir, sem Anexar nem Excluir. Os arquivos das tarefas continuam nas tarefas.
- **Nota:** "Opções da nota" ganha "Anexar arquivo" em primeiro. O bloco Anexos aparece embaixo do editor quando há arquivos. O card da nota em Notas e no projeto mostra o clipe com o número de arquivos.
- A folha "Anexar", o visualizador, o "Anexo excluído." com Desfazer e as mensagens de limite e de espaço são os mesmos das tarefas.

## Regras

- Excluir projeto apaga os arquivos do próprio projeto nos dois modos (com ou sem as tarefas); a folha avisa ("Os 2 arquivos do projeto saem junto.") e o Desfazer devolve.
- Mover nota para a lixeira mantém os arquivos. Apagar de vez (Apagar de vez, Esvaziar lixeira, 30 dias) apaga os arquivos junto.
- Nota sem texto mas com arquivos não é apagada ao voltar: os arquivos são o conteúdo dela.
- Duplicar nota copia os arquivos (ids novos). Compartilhar continua mandando só o texto.
- Backup `.zip` formato 2: cada entrada tem um dono (`taskId`, `projectId` ou `noteId`). Backups do formato 1 importam normalmente.
- Ajustes → Anexos resume por tipo de dono ("12 arquivos em 7 tarefas, 2 notas e 1 projeto").

## Limites aceitos

- A nota nova ganha "Anexar arquivo" só depois de salva (com título ou texto), como as outras opções.
- Desfazer "Nota vazia removida." traz o texto; esse caminho nunca apaga nota com arquivos.
