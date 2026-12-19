# Handoff

Passagem de contexto entre agentes (Claude Code ↔ Antigravity). Quando atualizar: `AGENTS.md` → _Handoff_. Mantenha curto e sobrescreva as seções; o histórico está no `git log`.

**Última atualização:** Claude (foco → Obsidian, `feat/obsidian-vault`), 2026-12-19

## Na `main`

Tudo até o PR #32 (encaixar o dia) já foi juntado. O histórico de cada entrega está no `git log`, e as specs e planos em `docs/specs` e `docs/plans`. Banco na versão 7.

## Em aberto

- **foco → Obsidian:** em `feat/obsidian-vault`, aguardando o merge (spec `docs/specs/2026-12-19-obsidian-vault.md`). Ajustes → Obsidian liga o foco ao `FassinaRafael/vaultBiblioteca` com uma chave _fine-grained_ do GitHub (só no aparelho); notas novas ou editadas vão para `01_Inbox`, a nota do dia para o bloco do foco em `05_Journal`, e nota curada ganha "Enviar atualização". Banco na versão 8 (`vaultLinks`). O ajuste no `/curate-inbox` do vault (manter `foco_id`, juntar os arquivos "Atualização - …") depende do sim do Rafael e não foi feito.
- **Revisão das animações:** em `feat/motion-pass`, aguardando o merge. Os 8 ajustes que o Rafael aprovou (página "Movimento no foco"): folhas e diálogos saem descendo, telas de detalhe entram e voltam com direção, o dia da Agenda e o mês do hábito deslizam do lado certo, o aviso de Hoje entra e sai, a lista recolhida e os horários que mudam no "Encaixar no dia" ganham movimento, a pílula de foco some descendo, o Painel faz a cascata só na primeira abertura do dia, e saíram o "+1" de Hoje e o pulo, o esticar e a vibração das abas. Detalhes em DESIGN.md §5. A grade de horas da vista Dia (desktop) ficou sem deslizar: remontar zeraria a rolagem.
- **Focar mostra o que fazer agora:** em `feat/focar-e-agora`, aguardando o merge (spec `docs/specs/2026-12-18-focar-agora.md`). Muda a regra do `pickUpNext` (card "A seguir" e Painel) e a folha do Focar ganha sugestão, Já concluí e Agora não. Concluir a tarefa em foco (por qualquer tela) encerra o foco com aviso, Desfazer e animação, e o foco rodando ganha "Concluir tarefa" no card e na folha de ajuste. Sem versão nova do banco.
- **Auditoria UX/UI (`docs/audits/2026-12-15-ux-audit.md`):** `[C-06]` (opcional) juntar hábitos diários e semanais numa métrica só em `domain/habits.ts`.
- **Branches remotas:** as branches já juntadas na `main` continuam no GitHub; o Rafael apaga pelo botão de cada PR (as sessões na nuvem recebem 403 ao apagar). `feat/dashboard` tem um commit fora da `main` que a `main` já faz por outro caminho.
- Produção: https://foco-ten-delta.vercel.app (Vercel, projeto `foco`).

## Próximos passos

1. Juntar `feat/focar-e-agora` e `feat/motion-pass` quando o Rafael pedir.
2. Rodar a validação no Android Chrome listada abaixo.

## Sem validar no celular (Android, Chrome)

- **foco → Obsidian:** ligar com uma chave real (teclado do campo escondido, colar a chave, "Como criar a chave" abrindo), a primeira nota chegando em `01_Inbox` e no PC pelo Obsidian Git, editar a nota e ver o mesmo arquivo mudar, nota com `#private` ficando de fora, a nota do dia criando ou completando o arquivo do Journal, modo avião ("Esperando internet" e envio ao voltar), e uma nota curada no Obsidian mostrando "No Obsidian, curada" e "Enviar atualização" em 390px.

- **Revisão das animações:** a folha subindo da borda e descendo ao fechar (também ao arrastar para baixo, saindo de onde o dedo soltou), o toque logo após fechar indo para a tela de baixo, voltar do detalhe de uma nota ou projeto pelo botão do Android (vem da esquerda) e criar uma nota nova sem a tela piscar ao ganhar o id, o deslize ao trocar de dia na Agenda com o dedo, o mês do hábito deslizando e o dia marcado pulando, o aviso de Hoje subindo ao tocar no X, a pílula descendo ao voltar para Hoje, e o Painel aberto duas vezes no mesmo dia (a segunda só aparece).

- **Focar mostra o que fazer agora:** a folha em 390px com título longo, motivo e tempo livre (cabe sem rolar com o teclado fechado?), os dois botões Já concluí e Agora não lado a lado, o aviso "concluída · Desfazer" no topo da folha, o atalho Focar do ícone abrindo na sugestão, e o card "A seguir" mostrando a mesma tarefa que a folha. Concluir a tarefa em foco: os três botões (Pausar, Encerrar, Concluir) cabendo no card em 390px, o card "Foco concluído" com a animação, o toast com Desfazer devolvendo o foco, e concluir pela lista de Hoje ou pela notificação encerrando o foco.

- **Encaixar o dia:** o "Leva − 30 min +" em 390px com título longo, a barra fixa "N tarefas · 1 h 15" com a pílula de foco por cima, a linha do tempo da prévia no claro e no escuro (tarefa indigo, evento, livre tracejado), os chips de outro horário abrindo embaixo da tarefa, e o aviso "Reorganizei seu dia" e o "não coube" (dois botões embaixo do texto) em 390px. Com o app aberto: deixar uma tarefa encaixada passar do fim e ver o resto do dia andar sozinho no minuto seguinte.

- **Mudar o dia de um hábito:** a folha em 390px (grade de 6 dias, "já tem", Início −/+ com o evento), o toast com Desfazer, a linha tracejada "Movida para sábado" em Hoje, o dia tracejado no calendário do hábito, "Mover para outro dia" no detalhe do evento, e o lembrete tocando no sábado e quieto na sexta.

- **Anexos em projetos e notas:** "Anexar" na linha do fim do projeto em 390px (cabe com "Novo hábito" e "Nova nota"?), o bloco do projeto arquivado só para abrir, "Anexar arquivo" nas opções da nota com o teclado aberto, o bloco embaixo do editor, o clipe no card da nota ao lado do "3 de 5", Duplicar nota com fotos, e a migração para a v7 num PWA já instalado.

- **Nota do dia:** o convite "Dia fechado" no lugar de "A seguir" ao concluir a última tarefa (junto com a celebração do anel), o convite a partir das 20h com o app aberto virando a hora, a prévia de 2 linhas em 390px, o editor com a etiqueta, a data e o resumo com o teclado aberto, e o chip "Do dia" em Notas no claro e no escuro.

- **Checklist vira tarefa:** a pílula "+ Tarefa" aparecendo ao tocar numa linha do checklist com o teclado do Android aberto (o toque na pílula não pode fechar o teclado nem mover o cursor), linha longa quebrando com a pílula no fim em 390px, a tag "↗ Tarefa" no claro e no escuro, e concluir pela notificação marcando a linha na nota.

- **Lixeira de notas:** linha "Lixeira · N notas" no fim de Notas com o FAB por cima, linhas da lixeira em 390px com título longo e a tag "Apaga em 30 dias", a folha da nota com texto longo, e a confirmação de "Esvaziar lixeira".

- **Anexos:** câmera abrindo pela folha "Anexar" no PWA instalado, foto de 4 a 8 MB salva perto de 1 MB, várias fotos da galeria de uma vez, miniaturas em 390px, tela cheia com Compartilhar (WhatsApp) e Excluir, toque num PDF baixando e abrindo, o clipe nas linhas de Hoje, exportar e importar o `.zip` em Ajustes, e a migração para a v6 num PWA já instalado.

- **Subtarefas editáveis:** em 390px, a lixeira da linha da subtarefa sem apertar o título longo, o toque no título abrindo a subtarefa, e o voltar do Android saindo da subtarefa para a tarefa.

- **Agora dentro do card:** em Hoje e na lista da Semana em 390px, durante um evento: "faltam 15 min" ao lado da pílula sem quebrar mal com título longo, a barra de 3px visível no claro e no escuro, e a linha voltando ao fim do evento (o app aberto, virando o minuto).

- **Horário de hábito:** chips de "Hábito" no formulário do evento em 390px com nomes longos, a chama/check antes do título num bloco de 30 min na Semana, a linha "Hábito · Academia" com "Marcar como feito" no detalhe em 390px, e o hábito aparecendo feito em Hábitos e em Hoje depois de marcar pelo evento.
- **Busca, atalhos e compartilhar:** os três atalhos segurando o ícone do PWA instalado (o celular só lê os atalhos ao instalar ou atualizar o app), o foco aparecendo na lista de compartilhar do Chrome, YouTube e WhatsApp (o link chega no texto ou no campo próprio?), o teclado abrindo sozinho em `/busca` e os grupos de resultado em 390px com títulos longos.
- **Revisão da semana:** linhas de "Ficou para trás" em 390px com os quatro chips (cabem numa linha ou quebram bem?), o botão preso no fim com a pílula de foco por cima, o resumo de três números com foco de várias horas ("12 h 30" cabe?) e o cartão de domingo junto com o Planejar o dia no topo de Hoje.
- **Ícone da notificação:** o ícone pequeno (barra de status e cabeçalho da notificação) agora é `public/icons/badge-96.png`, o F da logo em branco com fundo transparente; antes era `icon-192.png`, opaco, e o Android pintava um quadrado branco. Conferir num lembrete de hábito e num de tarefa, com o app fechado, no claro e no escuro.
- **Lembrete de tarefa:** um lembrete "Na hora" e um "10 min antes" chegando com o app fechado, o botão Concluir na notificação (tarefa que repete cria a próxima), tarefa mudada de hora depois do lembrete marcado (não deve avisar na hora velha), e a linha "Lembrar" em 390px com o aviso de notificações desligadas.
- **Eventos que repetem e foco:** linha "Repetir" e "Termina em" no formulário do evento em 390px com o teclado aberto, o seletor de repetição como folha sobre o formulário, os dois botões vermelhos no detalhe do evento repetido, cartão "Foco" do Painel em 390px (barras e nomes longos de projeto), e uma sessão de foco encerrada no PWA aparecendo no cartão. Migração do banco para a v5 num PWA já instalado.
- **Captura, Planejar o dia e backup:** teclado do celular com a linha "Entendi" (não empurra os chips para fora?), `#` e `!` no teclado Android, rolagem do `/planejar` com o botão preso no fim e a pílula de foco por cima, e o download do backup pelo cartão de Hoje no Chrome do Android e no PWA instalado.
- **Projetos:** card em 390px com "N atrasadas" + "Próxima" longa (o título da tarefa trunca, a tag não), linha do detalhe com bandeira + repetição + "2/5" + data, toast Desfazer acima do FAB, checkbox desabilitado legível num projeto arquivado, e voltar do Android do detalhe para a lista com os filtros. Ideias: grade de 12 ícones em 390px, card de seções (campo + ↑ ↓ ✕) sem apertar o nome, folha de excluir, e o detalhe com várias seções. Check "Mola": sensação no toque, linha que recolhe sem pular a lista, e o mesmo com "Remover animações" ligado.
- **Agenda no celular:** cabeçalho em 390px (Semana e Novo evento cabem na mesma linha?), "Dia todo" sem quebrar na coluna de horas, lista da Semana (títulos longos, tarefas em lista compacta e "N concluídas", "Livre · + Criar", marcador do agora, deslizar de lado troca o dia sem atrapalhar a rolagem), e o mês inteiro com a lista do dia, no claro e no escuro.
- **Momentos marcantes:** ripple e risco desenhado em títulos de 2 linhas, traços verdes ao fechar o dia (não podem ser cortados pelo cartão), vibração dupla, contador do hábito em toques rápidos, cascata do Painel sem tremer a rolagem, indicador das abas na posição certa após girar a tela, entrada da tela nova com o FAB parado, e tudo parado com "Remover animações" ligado no Android.
- **Hoje:** linha de tarefa em 390px com tag de atraso + área + hora + ícones + botão de ação (o título não pode sumir), toast "Desfazer" acima do FAB, linha da data com a saudação sem quebrar.
- **Notas:** "Compartilhar" abrindo o compartilhamento do Android (e a cópia, sem ele), "Abrir" do link em nova aba no PWA instalado, folha de link com o teclado aberto, cabeçalho do editor em 390px com projeto longo + alfinete + "⋯", `<mark>` da busca no claro/escuro.
- **Hábitos:** arco parcial da faixa da semana no claro/escuro, toque nos dias do calendário do mês (44px em 390px), vibração ao marcar, contador redondo nas linhas (toques seguidos) o **Feito** da notificação num hábito com meta (deve encher a meta) e um hábito semanal com a meta batida (o lembrete não deve mais chegar até domingo). Migração do banco para a v3 num PWA já instalado.
- **Sistema de cores:** linha do agora em `accent-text` sobre os blocos da `/agenda` no sol e no escuro, "hoje" só como número indigo (dá para achar sem a pílula?), checks indigo em Hoje e Hábitos, giro do "+" do FAB com a captura aberta.
- **Painel `/painel`:** leitura de `Projetos no tempo` em 390px, barras da `Semana`, toque nas células do `Mês` (`44px`) e o pontinho `milestone` de prazo no sol/escuro.
- **Calendário `/agenda`:** rolagem 24h, toque em blocos curtos, `QuickBlockSheet` pela grade (Dia, Início e Fim com − e +, sem arrastar e sem "Mais opções"; escolha Com fim, Sem fim ou Dia todo; o mesmo em Hoje). Evento de dia todo: `allDay: true`, início à meia-noite e sem fim; aparece na faixa "Dia todo", nunca na grade. Novos: altura fixa com a barra de endereço do Chrome sumindo e voltando (`h-dvh`), celular deitado (grade com mínimo de 240px e a página volta a rolar), voltar do Android saindo da Agenda, círculo de concluir tarefa num bloco de 30 min (44px de toque sem abrir "Novo bloco"), faixa "Dia todo" da Semana em 390px (7 colunas estreitas, "+N"), e "Duplicar" no `BottomSheet`.
- **Toast no topo & `NoteToolbar`:** posição sob `safe-area-inset-top` e legibilidade de `danger`.
- **Pílula de foco & `TabBar`:** posicionamento com FAB/safe area e toque em `SegmentedControl`/`Chip` em 390px.
- **PWA instalado, modo escuro, ciclo do dia & push:** `theme-color`, sem flash claro, teclado sobre `BottomSheet`, virada da meia-noite com app aberto, backup JSON e entrega real de lembrete Web Push (conferir nos logs se `api/reminders-deliver.ts` vai para a implantação de produção).
