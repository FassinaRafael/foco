# Sistema de cores (revisão da paleta)

Pedido do Rafael em 2026-12-16, depois de ver a paleta Esmeralda & Terracota aplicada em todo o app (PR #4): "parece que não tem nada combinando". Direção escolhida: **indigo + verde pontual**, **sem listras**, com a regra revisada abaixo (check em indigo, verde só no 100%).

## O problema

- **Um "hoje" diferente em cada tela:** pílula preta (`bg-primary`) no Painel (semana, eixo da linha do tempo, mês), texto indigo na Agenda, anel lilás na trilha dos hábitos, linha terracota no "agora".
- **Progresso em duas cores:** Foco do dia e dias passados da semana em verde; projetos, anel de Hoje e linha do tempo em indigo.
- **Cores demais por tela:** o Painel junta indigo, verde, terracota, preto e listras; nenhuma cor tem um significado fixo.
- **Ruído:** pílulas coloridas de % em cima das barras, bolinhas de legenda, listras diagonais em todas as barras vazias, terracota lido como vermelho/alarme.

## A regra (vale para todas as telas)

Revisada em 2026-12-16 depois de uma segunda análise (check verde ao lado de anel indigo repetia o problema; pílula de "hoje" se confundia com seleção; linha indigo do agora ficava com 2,98:1 sobre os blocos no escuro).

| Papel     | Token                                                                             | Uso                                                                                             |
| --------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Neutros   | `bg`, `surface*`, `track`, `primary`, `secondary`, `border-subtle`, `control-off` | fundo, cartões, trilhos lisos, textos, % como texto, passado e futuro                           |
| Indigo    | `accent`, `accent-pressed`, `accent-tint`, `accent-text`                          | ação, seleção, progresso abaixo de 100%, **check marcado**, **hoje** (texto), **agora** (linha) |
| Verde     | `positive`                                                                        | **só "fechou":** anel ou barra a 100%, projeto entregue na linha do tempo                       |
| Terracota | `milestone`                                                                       | **só o pontinho de prazo** de projeto, nunca linha, fundo, texto ou anel                        |
| Magenta   | `urgent-*`                                                                        | só urgência (atrasado, vence hoje), como antes                                                  |
| Vermelho  | `danger*`                                                                         | só exclusão, como antes                                                                         |

Estilos únicos:

- **Hoje (um dia):** o número ou rótulo do dia em `text-accent-text font-semibold`, **sem fundo**. Pílula (`accent-tint` ou `surface` com anel) fica só para **seleção** (dia em foco na Agenda, aba, chip).
- **Agora (um horário):** linha de 1.5px, ponto de 8px e hora em texto semibold, tudo em `accent-text` (6,7:1 sobre os blocos no escuro; no claro `#4651B8`). Sem pílula, sem halo.
- **Progresso:** preenchimento `accent` sobre `track` liso; vira `positive` só quando completo (anel e barra seguem a mesma regra no componente).

**Proibido a partir daqui:** `bg-primary` como destaque (o "preto"), listras (`bg-track-striped`), fundos ou textos verdes/terracota (`positive-tint`, `positive-text`, `milestone-tint`, `milestone-text`), pílulas coloridas de %, legendas de bolinhas coloridas.

## Como cada tela fica

- **Hoje:** checks marcados em indigo; anel indigo e verde só a 100%; linha do agora em `accent-text`.
- **Hábitos:** check, faixa da semana, trilha de 7 dias e mês do hábito em indigo; "Feito hoje" em `accent-tint`; chip de recorde neutro (`surface-tint`).
- **Projetos:** barras indigo em trilho liso, verdes só a 100%. Tag de prazo neutra com ícone de calendário; atrasado/vence hoje em magenta; entregue em tag neutra "Entregue" com ícone de check.
- **`/agenda`:** linha do agora em `accent-text`; hoje como número indigo; prazos só como pontinho terracota (os chips terracota da lista do dia e da grade do mês viram tag neutra com o pontinho). Status do evento: "Agora" em `accent-tint`, "Concluído" neutro. A barra lateral não marca mais "em dia".
- **Painel:**
  - **Foco do dia:** barra indigo, verde só quando completa.
  - **Semana:** dias passados com preenchimento `accent-tint`, hoje em `accent`, futuros só o trilho liso. O % vira texto (`text-caption text-secondary`; hoje em `accent-text`); sem pílulas coloridas e sem legenda.
  - **Projetos no tempo:** barras indigo (a parte depois de hoje em `accent-tint`), verde só a 100%, atrasado em magenta, prazo com pontinho terracota, linha de hoje em `accent-text`, hoje no eixo como número indigo.
  - **Em andamento:** barras sem listras, mesma regra.
  - **Mês:** hoje como número indigo; prazo com pontinho terracota; **sem "em dia"** (a Semana já mostra isso). Legenda só "Prazo".

## O que não muda

Layout, textos, navegação, tipografia, raios, sombras e todas as regras de `domain/` (`dayPlan`, `monthMarks`, `projectDeadline` etc.). Só cores e as listras.

## Tokens

- Saem do `theme.css` (depois que nenhum componente usar): `positive-tint`, `positive-text`, `milestone-tint`, `milestone-text`, `--foco-track-stripe` / `bg-track-striped`.
- Ficam: `positive` (100%) e `milestone` (pontinho de prazo).
- `monthMarks().onTrackDays` continua em `domain/` (testado), mas nenhuma tela usa por enquanto.
- O ESLint passa a barrar `bg-track-striped` e `bg-primary` em `src/components` e `src/pages`, para o "preto" e as listras não voltarem.

## Fora do escopo

- Nova cor, nova fonte, novo layout ou tela nova.
- Mudar o heatmap dos hábitos (continua na escala indigo).

## Critérios de aceite

- Em qualquer tela, "hoje" é o número indigo sem fundo e "agora" é a linha `accent-text`; não há preto de destaque nem listras.
- Verde aparece só no 100%; terracota só em pontinhos de prazo; checks em indigo.
- Prévia aprovada pelo Rafael (capturas de Hoje, Hábitos, Projetos, `/agenda` e `/painel`, claro e escuro, 390px, mais o preview da Vercel) antes do PR.
- Contraste AA nos dois temas; typecheck, lint, test e build verdes.
