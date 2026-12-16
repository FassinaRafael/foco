# Sistema de cores (revisão da paleta)

Pedido do Rafael em 2026-12-16, depois de ver a paleta Esmeralda & Terracota aplicada em todo o app (PR #4): "parece que não tem nada combinando". Direção escolhida: **indigo + verde pontual**, **sem listras**.

## O problema

- **Um "hoje" diferente em cada tela:** pílula preta (`bg-primary`) no Painel (semana, eixo da linha do tempo, mês), texto indigo na Agenda, anel lilás na trilha dos hábitos, linha terracota no "agora".
- **Progresso em duas cores:** Foco do dia e dias passados da semana em verde; projetos, anel de Hoje e linha do tempo em indigo.
- **Cores demais por tela:** o Painel junta indigo, verde, terracota, preto e listras; nenhuma cor tem um significado fixo.
- **Ruído:** pílulas coloridas de % em cima das barras, bolinhas de legenda, listras diagonais em todas as barras vazias, terracota lido como vermelho/alarme.

## A regra (vale para todas as telas)

| Significado                              | Cor                                                                     | Exemplos                                                                                   |
| ---------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Ação e seleção                           | `accent` (indigo)                                                       | botões, abas, chips, FAB                                                                   |
| Progresso abaixo de 100%                 | preenchimento `accent` sobre trilho `track` liso                        | anel, barras, semana, linha do tempo, Foco do dia                                          |
| **Hoje** (um dia)                        | **um só estilo:** pílula `accent-tint` com texto `accent-text` semibold | semana do Painel, eixo da linha do tempo, mês do Painel e da Agenda, faixa de dias, grades |
| **Agora** (um horário)                   | linha `accent` de 1.5px + ponto `accent` + hora em pílula `accent-tint` | Hoje, `/agenda`, bloco rápido, linha vertical do Painel                                    |
| Concluído                                | **verde só em três lugares:** check marcado, anel a 100%, barra a 100%  | checkbox de tarefa e hábito, anel de Hoje/projeto completo, projeto entregue               |
| Prazo de projeto                         | **só um pontinho** `milestone` (terracota), nunca linha, fundo ou texto | mês, faixa de dias, linha do tempo, lista do dia                                           |
| Urgente                                  | `urgent-*` (magenta), como hoje                                         | tarefa atrasada, projeto atrasado                                                          |
| Exclusão                                 | `danger*`, como hoje                                                    | apagar                                                                                     |
| Todo o resto (passado, futuro, legendas) | neutros: `primary`, `secondary`, `surface-*`, `track`                   | % como texto, dias futuros, histórico                                                      |

**Proibido a partir daqui:** `bg-primary` como cor de destaque (o "preto"), listras (`bg-track-striped`), fundos ou textos em verde/terracota (`positive-tint`, `positive-text`, `milestone-tint`, `milestone-text`), pílulas coloridas de %.

## Como cada tela fica

- **Hoje:** igual ao atual, com a linha do agora em indigo. Checks marcados verdes; anel indigo e verde só em 100%.
- **Hábitos:** histórico volta para indigo (faixa da semana, trilha de 7 dias, mês do hábito). "Feito hoje" em `accent-tint`; chip de recorde neutro (`surface-tint`). O check do hábito continua verde (é um check).
- **Projetos:** barras indigo em trilho liso, verdes só a 100%. Tag de prazo neutra com ícone de calendário; atrasado/vence hoje em magenta; entregue em tag neutra "Entregue" com ícone de check.
- **`/agenda`:** linha do agora indigo; hoje com a pílula padrão; prazos só como pontinho terracota (os chips terracota da lista do dia e da grade do mês viram tag neutra com o pontinho). Status do evento: "Agora" em `accent-tint`, "Concluído" neutro.
- **Painel:**
  - **Foco do dia:** barra indigo, verde só quando completa.
  - **Semana:** dias passados com preenchimento `accent-tint`, hoje em `accent`, futuros só o trilho. O % vira texto (`text-caption text-secondary`, hoje em `accent-text`); sem pílulas coloridas e sem legenda de bolinhas. O dia de hoje embaixo usa a pílula padrão de hoje.
  - **Projetos no tempo:** barras indigo (a parte depois de hoje em `accent-tint`), verde só a 100%, atrasado em magenta, prazo com pontinho terracota, linha de hoje em indigo, eixo com a pílula padrão de hoje.
  - **Em andamento:** barras sem listras, mesma regra.
  - **Mês:** hoje com a pílula padrão; dia em dia com um pontinho `accent` embaixo do número; prazo com pontinho terracota. Legenda só em texto: "Em dia", "Prazo".

## O que não muda

Layout, textos, navegação, tipografia, raios, sombras e todas as regras de `domain/` (`dayPlan`, `monthMarks`, `projectDeadline` etc.). Só cores e as listras.

## Tokens

- Saem do `theme.css` (depois que nenhum componente usar): `positive-tint`, `positive-text`, `milestone-tint`, `milestone-text`, `--foco-track-stripe` / `bg-track-striped`.
- Ficam: `positive` (check e 100%) e `milestone` (pontinho de prazo).
- O ESLint passa a barrar `bg-track-striped` e `bg-primary` em `src/components` e `src/pages`, para o "preto" e as listras não voltarem.

## Fora do escopo

- Nova cor, nova fonte, novo layout ou tela nova.
- Mudar o heatmap dos hábitos (continua na escala indigo).

## Critérios de aceite

- Em qualquer tela, "hoje" e "agora" aparecem com o mesmo estilo indigo; não há preto de destaque nem listras.
- Verde aparece só em check marcado, anel a 100% e barra a 100%; terracota só em pontinhos de prazo.
- Prévia aprovada pelo Rafael (capturas de Hoje, Hábitos, Projetos, `/agenda` e `/painel`, claro e escuro, 390px, mais o preview da Vercel) antes do PR.
- Contraste AA nos dois temas; typecheck, lint, test e build verdes.
