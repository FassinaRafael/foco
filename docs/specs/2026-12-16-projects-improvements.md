# Projetos: correções e ajustes de uso

Revisão da aba Projetos (lista e detalhe). Itens 1 a 9 escolhidos pelo Rafael, sem mudar o banco. As ideias 10 a 14 (excluir, duplicar, descrição, cor/ícone e seções) ficam para uma branch e um PR separados.

## Objetivo

A ordem dos projetos e das tarefas muda a cada visita, a "Próxima" do card não bate com a do Painel, subtarefas aparecem soltas e entram no progresso, e concluir no detalhe não tem Desfazer. Corrigir isso e deixar a lista e o detalhe tão legíveis quanto Hoje.

## Correções

1. **Ordem estável.** O Dexie devolve `toArray()` na ordem do id (UUID). Projetos, tarefas e notas passam a ser ordenados na tela. A "Próxima" do card e do Painel saem da mesma função (`nextProjectTask`).
2. **Subtarefas.** Só tarefas de topo aparecem na lista do projeto e contam no progresso (card, detalhe e Painel). A subtarefa aparece como "2/5" na linha do pai.
3. **Desfazer.** Concluir uma tarefa no detalhe mostra o toast com Desfazer (mesmo hook da Agenda, `useTaskToggleWithUndo`).

## Melhorias

4. **Lista do detalhe como a de Hoje.** Abertas ordenadas por data, hora, prioridade e criação; linha com bandeira de prioridade alta, ícone de repetição, "2/5", "hoje"/"amanhã"/"20 dez" e atraso como "ontem"/"há N dias". Concluídas recolhidas em "Concluídas" (abertas por padrão quando não há nada aberto).
5. **Card.** "N atrasada(s)" em `urgent` ao lado da "Próxima"; projeto sem tarefas mostra "Sem tarefas" em vez de barra 0/0. Na aba Arquivados não aparece a tag "Arquivado" nem atraso.
6. **Filtros na URL.** `?status=arquivados&area=<id>`, com `replace` no histórico; a seta do detalhe volta à lista com os mesmos filtros (`sessionStorage`). Chips de área sem projetos no status atual somem (o selecionado fica). Valores desconhecidos caem no padrão.
7. **Ordem dos projetos.** Prazo mais perto primeiro, sem prazo no fim, empate pelo nome (`pt-BR`).
8. **Detalhe mais limpo.** Sai a tag "Ativo". Hábitos e Notas vazios viram uma linha ("Sem hábitos nem notas.", com "Novo hábito" e "Nova nota"). Projeto arquivado é só leitura: checkbox desabilitado, sem captura, com o cartão "Projeto arquivado" e "Reativar projeto".
9. **Arquivar ao terminar.** A 100%, o cartão "Tudo concluído" oferece "Arquivar projeto"; o toast "Projeto arquivado." tem Desfazer.

10. **Projeto fechado.** Pedido do Rafael depois do PR: concluir a última tarefa aberta no detalhe fecha o projeto como Hoje fecha o dia (spec `2026-12-16-motion-moments.md`, item 1): o anel pulsa e solta os 8 traços, o % e a contagem sobem de novo e o celular vibra duas vezes (`ProjectProgressCard`). Abrir um projeto já concluído não anima.

## Fora do escopo

- Ideias 10 a 14 (outra branch).
- Hábitos do projeto continuam marcáveis mesmo num projeto arquivado.
