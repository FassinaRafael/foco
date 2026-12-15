# Painel (dashboard)

Pedido do Rafael em 2026-12-15: trazer para o foco a ideia de dashboard da imagem de referência [`docs/references/dashboard/dashboard-reference.jpg`](../references/dashboard/dashboard-reference.jpg). Como no calendário, a gente aproveita o **layout e a organização** (cartões de progresso, semana em barras, linha do tempo com o "hoje" marcado, mês com marcos), não a marca, os nomes nem os textos da imagem.

**Depende da paleta nova.** A imagem usa verde e laranja além do indigo. Essas duas cores entram no `DESIGN.md` **só depois que o Rafael aprovar a paleta** proposta no Stitch (prompt em [`docs/prompts/stitch-palette.md`](../prompts/stitch-palette.md)). Nesta spec elas aparecem pelos nomes provisórios dos tokens:

- `positive`, `positive-tint`, `positive-text` (verde): concluído, dia em dia, projeto entregue.
- `milestone`, `milestone-tint`, `milestone-text` (laranja): prazo de projeto (marco) e, se o Rafael aprovar, o "agora".

Se a paleta aprovada mudar os nomes, troque aqui antes de codar. Até a aprovação, nenhuma etapa de tela desta spec começa (as regras de `domain/` podem começar).

## O que a imagem mostra e o que entra

| Parte da imagem                                                    | No foco                                                                                                                   |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Faixa "foco do dia" com barra segmentada (2/5) e botão de focar    | **Entra:** cartão **Foco do dia** (itens de hoje, barra segmentada, botão Focar no próximo item).                         |
| Dois cartões de projeto com % grande, barra e "+N tarefas"         | **Entra:** **Em andamento**, até 2 projetos ativos com % e a próxima tarefa.                                              |
| Barras da semana com o dia de hoje escuro e % por dia              | **Entra:** **Semana**, % do que estava planejado em cada dia, de segunda a domingo.                                       |
| Linha do tempo com fases, % dentro da barra e a linha do "hoje"    | **Entra:** **Projetos no tempo**, um projeto por linha, do início ao prazo, com a linha de hoje.                          |
| Calendário do mês com dias agendados, selecionado e marco          | **Entra:** **Mês**, dias em dia (verde), prazos de projeto (laranja) e hoje. Reaproveita o `MiniMonth` do calendário.     |
| "Start your day 4/6" com anel na lateral                           | Já existe: é o `ProgressCard` de Hoje. Não duplicar; o Foco do dia usa os mesmos números.                                 |
| Avatares, membros, "+2 members", pessoas online, mensagens, amigos | **Fica de fora:** o foco é pessoal, sem login e sem outras pessoas.                                                       |
| Busca global, sininho, perfil, selo "PRO", menu lateral            | **Fica de fora:** o foco navega pela TabBar e não tem conta. Busca global pode ser outra feature.                         |
| "+12% Peak", "+8%" (variação de um dia para o outro)               | **Fica de fora** nesta rodada: pouco útil com poucos itens por dia e confunde com o %. Só o % do dia e a média da semana. |
| Listras diagonais nas partes vazias das barras                     | **Decisão em aberto** (ver fim). Por padrão, parte vazia em `bg-track` liso, porque o `DESIGN.md` proíbe gradiente.       |

## Onde o painel entra

- **Tela nova `/painel` → `DashboardPage`** (`src/pages/Dashboard/`). Hoje continua sendo a tela de **fazer** (lista do dia, agenda, A seguir); o painel é a tela de **olhar**: a semana, os projetos e o mês. Juntar tudo em Hoje deixaria a tela comprida demais no celular.
- **Entrada:** em Hoje, um botão de ícone `LayoutDashboard` (44px, `aria-label="Painel"`) à direita do cabeçalho, ao lado da saudação; e o `ProgressCard` ganha o link "Ver semana" (`text-accent-text`, `text-label`) que leva a `/painel`. A TabBar continua com 5 abas (ver Decisões em aberto).
- Sem TabBar na rota (como as telas internas), com `BackHeader` "Painel" no celular. `shouldShowTabBar` não inclui `/painel`.
- **Celular (390px):** cartões empilhados na ordem Foco do dia → Semana → Projetos no tempo → Em andamento → Mês.
- **Desktop (≥ 1024px):** grade de 2 colunas como na imagem, num contêiner largo (`max-w-calendar`, o mesmo token de 1200px da spec do calendário; se o calendário ainda não criou, crie aqui com o mesmo nome). Coluna esquerda (larga): Em andamento (2 cartões lado a lado), Foco do dia, Semana. Coluna direita: Mês, Projetos no tempo.

## Cartões

Todos seguem o `DESIGN.md`: `bg-surface rounded-section p-card shadow-hairline`, título do cartão em `text-heading` com ícone Lucide 20px (traço 1.75) num quadrado `bg-surface-tint rounded-card size-9` à esquerda (como os ícones dos cartões da imagem), legenda em `text-label text-secondary` embaixo do título. Máximo de 3 tamanhos de texto por cartão.

### Foco do dia

- Ícone `Zap`. Rótulo "Foco do dia" (`text-label text-secondary`, **sem caixa alta**, ao contrário da imagem).
- Frase principal (`text-body-strong`): "Você tem 5 itens hoje" / "1 item hoje" / "Tudo feito por hoje" / "Dia livre por enquanto".
- Linha de apoio: "2 feitos · faltam 3" em `text-label text-secondary`.
- `ProgressBar` segmentado (`done`/`total` de hoje; o componente já cai para barra contínua acima de 12) com "2/5" ao lado em `text-label text-primary tabular-nums`. Os segmentos feitos usam `bg-positive` (verde) em vez de `bg-accent` **só aqui e na semana**, se a paleta aprovada mantiver verde para concluído; senão continuam `bg-accent`.
- Botão **Focar** (primário pequeno, `min-h-touch`) que chama `useFocusLauncher().startFocus` com o item de `pickUpNext` (mesma escolha do card "A seguir"). Sem item: o botão some. Com sessão rodando: vira "Ver foco" e leva a Hoje.
- Os números vêm da **mesma função** que alimenta o `ProgressCard` (ver Regras), para Hoje e o Painel nunca discordarem.

### Semana

- Ícone `ChartColumn` (antigo `BarChart3`; confira o nome na versão instalada do `lucide-react`). Título "Semana", legenda "15–21 dez" (segunda a domingo da semana atual) e, à direita, a média "Média 64% por dia" num chip `bg-surface-tint rounded-pill text-label`.
- 7 colunas (Seg…Dom). Cada coluna é um trilho vertical `bg-track rounded-pill` com o preenchimento de baixo para cima na altura do % do dia:
  - dia passado: preenchimento `bg-positive-tint` com o % num rótulo `bg-positive text-white rounded-pill text-caption` no topo do preenchimento (como os "+8%" da imagem, mas mostrando o % do dia);
  - **hoje:** preenchimento `bg-primary` (o "escuro" da imagem; no tema escuro, `bg-primary` é claro, conferir contraste) com o % numa pílula `bg-primary text-bg` acima e o número do dia embaixo numa pílula `bg-primary text-bg`;
  - dia futuro: só o trilho, sem preenchimento; o rótulo embaixo mostra quantos itens estão planejados ("3"), em `text-caption text-secondary`;
  - dia sem nada planejado: trilho vazio e "—".
- Altura do gráfico: token novo `--spacing-week-chart` (ex.: 160px no celular, 220px no desktop com `lg:`). Eixo de 0/50/100% só no desktop, em `text-caption text-secondary`, com linhas finas contínuas `border-border-subtle`.
- Legenda embaixo como na imagem: ponto verde "Feito", ponto `primary` "Hoje".
- Acessibilidade: a lista de dias é uma `ul` com cada coluna como `li` e `aria-label` "Terça, 16 dez: 3 de 5 feitos, 60%". O gráfico em si é `aria-hidden`.
- Tocar numa coluna de dia passado mostra embaixo do gráfico o que foi feito naquele dia (lista curta de títulos, até 5, "+N"). Opcional; pode ficar para depois.

### Projetos no tempo

- Ícone `ChartGantt` (antigo `GanttChart`; confira o nome na versão instalada). Título "Projetos no tempo", legenda "N projetos ativos".
- Janela de 14 dias: de 3 dias antes de hoje até 10 depois, com os números dos dias embaixo (`text-caption text-secondary`, hoje numa pílula `bg-primary text-bg`). ‹ › andam a janela 7 dias (no celular, deslizar não é obrigatório).
- Uma linha por projeto **ativo com prazo**, ordenada pelo prazo mais perto. Cada barra vai do início do projeto (`createdAt`, ou o começo da janela se for antes, com a ponta esquerda reta para indicar que continua) até o `dueDate`:
  - a barra é `rounded-pill h-9` com o nome do projeto (`text-label font-semibold`, cortado com "…") à esquerda e o % à direita, por dentro;
  - em andamento: `bg-accent text-white`; a parte da barra que vai depois de hoje fica `bg-accent-tint text-accent-text` (a parte "que falta" no tempo);
  - entregue (100%): `bg-positive text-white` com `Check` no fim;
  - atrasado (prazo passou e < 100%): `bg-urgent-bg text-urgent-text` com o ponto de urgente (magenta continua só para urgência);
  - o **prazo** tem um marcador `milestone` (losango ou ponto de 8px com anel `milestone-tint`) na ponta direita.
- **Linha de hoje** vertical atravessando as linhas, com ponto no topo, como na imagem: em `milestone` se o Rafael aprovar o laranja para "agora"; senão em `accent` (igual à `NowLine`).
- Projetos ativos **sem prazo**: não cabem na linha do tempo. Embaixo, uma linha "Sem prazo: 2 projetos" (`text-label text-secondary`) que leva a `/projetos`.
- Até 6 linhas; acima disso, "Ver todos" leva a `/projetos`. Vazio (nenhum projeto com prazo): "Nenhum projeto com prazo." + botão secundário "Ver projetos".
- Tocar numa barra abre o projeto (`/projetos/:projectId`). Cada barra é um link com `aria-label` "Monografia, 65%, prazo 20 dez".

### Em andamento

- Até 2 projetos ativos: os de prazo mais perto; sem prazo, os atualizados por último (`updatedAt`).
- Cada cartão (como os dois da imagem, sem os avatares): nome (`text-heading`), tag de área, **% em `text-display`**, "Próxima: título da tarefa" em `text-label text-secondary`, `ProgressBar` segmentado e, à direita, um chip "3 hoje" (tarefas do projeto para hoje) quando houver.
- Fundo do cartão: `bg-surface`. **Não** pintar o cartão de verde ou lilás como na imagem (o `DESIGN.md` proíbe cor em área grande). Projeto entregue: a barra em `bg-positive`.
- Pode reaproveitar o `ProjectCard` com uma variante `size="large"` em vez de criar outro componente.

### Mês

- Reaproveita o `MiniMonth` da spec do calendário (etapa 7 de lá). Se ele ainda não existir quando esta etapa chegar, crie-o aqui seguindo aquela spec, e o calendário passa a usar este.
- Marcas por dia (pontos de 6px abaixo do número, até 2):
  - **dia em dia** (tudo o que estava planejado foi feito, e havia pelo menos 1 item): número numa pílula `bg-positive-tint text-positive-text`;
  - **prazo de projeto** (marco): ponto `bg-milestone`;
  - **hoje:** pílula `bg-primary text-bg` (o "selecionado" escuro da imagem).
- Legenda: "Em dia", "Prazo", "Hoje". Tocar num dia abre `/agenda?data=AAAA-MM-DD` (se o calendário já existir; senão, nada).

## Regras (em `domain/`, puras e testadas)

Novo `domain/dashboard.ts` (Claude Code), recebendo `today`/`now` por parâmetro e usando date keys locais (`toDateKey`, nunca `toISOString().slice(0, 10)`):

- **`dayPlan(tasks, habits, habitLogs, day)`** → `{ done, total }`: os mesmos itens do `ProgressCard` para qualquer dia. Tarefas de topo (sem `parentId`) com `dueDate === day` ou concluídas naquele dia (`doneAt` no dia local), mais os hábitos agendados no dia (`isHabitScheduledOn`) e seus logs. Para hoje, inclui as atrasadas abertas (como `splitTodayTasks`). **Hoje passa a usar esta função** no lugar do cálculo inline de `TodayPage`, com o mesmo resultado (o teste de `ProgressCard`/Hoje deve continuar passando sem mudança).
- **`weekProgress(tasks, habits, habitLogs, today)`** → 7 dias (segunda a domingo) com `{ day, done, total, percent, kind: "past" | "today" | "future" }` e a média dos dias passados e de hoje que tinham itens.
  - Limite conhecido: uma tarefa repetida concluída gera a próxima ocorrência; dias passados mostram o que foi concluído e o que ainda está com data neles, não o que estava planejado na época (o foco não guarda histórico de planejamento). Documentar no `AGENTS.md`.
- **`projectTimeline(projects, tasks, today, windowStart, days)`** → linhas com `{ projectId, name, startCol, endCol, clippedStart, percent, status: "active" | "done" | "overdue", dueDate }`, só projetos `active` com `dueDate`, ordenados pelo prazo; e a contagem dos sem prazo. % pelo `computeProgress` das tarefas do projeto (o mesmo de Projetos).
- **`monthMarks(tasks, habits, habitLogs, projects, month, today)`** → por dia: `onTrack` (dia passado ou hoje com `total > 0` e `done === total`) e `milestone` (algum projeto ativo vence nele).
- **`pickActiveProjects(projects, tasks, today, 2)`** → os 2 projetos do cartão Em andamento.
- Formatação ("15–21 dez", "Média 64% por dia", "Terça, 16 dez: 3 de 5 feitos") em `pages/formatters.ts`, com teste.

## Componentes (novos, burros)

`src/components/dashboard/`: `DashboardCard` (moldura com ícone, título, legenda e ação à direita), `DailyFocusCard`, `WeekChart`, `ProjectTimeline`, `ActiveProjectCard` (ou variante do `ProjectCard`). `MiniMonth` vem de `src/components/calendar/`. Recebem dados já calculados por props; nada de Dexie dentro.

## Tema escuro e movimento

- Tudo por token, com `:root.dark`. Conferir no escuro: `bg-primary` como "hoje" (vira claro), os pares `positive-tint`/`positive-text` e `milestone-tint`/`milestone-text` com contraste AA, a barra `bg-accent-tint` da parte futura da linha do tempo.
- Barras da semana crescem de baixo para cima em 250 ms ao abrir (`motion-safe:`); nada anima com `prefers-reduced-motion: reduce`.

## Etapas em ordem

Pela divisão do `AGENTS.md`: regra de negócio é do Claude Code; telas e componentes são do Antigravity. **Nada de tela antes da paleta aprovada.**

0. **Paleta** (Antigravity, com o Rafael): seguir `docs/prompts/stitch-palette.md`. Só depois da aprovação o Antigravity grava os tokens em `src/styles/theme.css` e atualiza o `DESIGN.md` e a tabela de tokens do `AGENTS.md`, num branch próprio `feat/palette`.
1. **Domínio** (Claude Code): `domain/dashboard.ts` com os testes acima, `dayPlan` ligado em `TodayPage` sem mudar o resultado, e os formatadores. Pode começar antes da paleta. Commit `feat(domain): dashboard week and project timeline`.
2. **Rota e esqueleto** (Antigravity): `/painel` em `routes.tsx` (+ teste de rota), `DashboardPage` com os hooks, `BackHeader`, entrada em Hoje (ícone no cabeçalho e "Ver semana").
3. **Foco do dia** e **Em andamento**.
4. **Semana** (`WeekChart`).
5. **Projetos no tempo** (`ProjectTimeline`).
6. **Mês** (`MiniMonth` com marcas).
7. **Desktop**: grade de 2 colunas no `max-w-calendar`.
8. **Documentar**: `DESIGN.md` (seção Dashboard com os cartões), `AGENTS.md` (rota nova, `domain/dashboard.ts`, limite da semana), `HANDOFF.md`.

Branch `feat/dashboard` a partir da `main` (depois do merge da paleta). Uma etapa = um commit. Antes de cada push: `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`. Merge na `main` só depois do Rafael aprovar o preview da Vercel.

## Arquivos prováveis

`src/domain/dashboard.ts` (+ teste), `src/pages/formatters.ts`, `src/pages/Today/TodayPage.tsx` (usar `dayPlan`, botão Painel), `src/pages/Today/ProgressCard.tsx` ("Ver semana"), `src/pages/Dashboard/DashboardPage.tsx` (dividir por cartão antes de ~300 linhas), `src/app/routes.tsx` (+ teste), `src/components/dashboard/*`, `src/components/calendar/MiniMonth.tsx`, `src/styles/theme.css` (`week-chart`, e `container-calendar` se ainda não existir), `DESIGN.md`, `AGENTS.md`, `HANDOFF.md`.

## Critérios de aceite

- `/painel` abre pelo ícone de Hoje e pelo "Ver semana"; volta para Hoje.
- Foco do dia mostra os mesmos números do `ProgressCard` de Hoje, a qualquer hora, inclusive com tarefas atrasadas e concluídas hoje; Focar começa a sessão do mesmo item do "A seguir".
- Semana: segunda a domingo da semana atual, % certo nos dias passados e hoje, futuros só com a contagem; certo na virada da meia-noite com a tela aberta (`useNow()`).
- Linha do tempo: barras nas colunas certas, cortadas quando começam antes da janela, atrasado em urgente, entregue em verde, linha de hoje no lugar; projeto sem prazo fora da linha e contado embaixo.
- Mês: em dia, prazos e hoje marcados; legenda presente.
- Celular 390px e desktop com 2 colunas; claro e escuro AA; alvos ≥ 44px; nada anima com movimento reduzido.
- Testes de `domain/dashboard.ts` (semana com fuso `America/Sao_Paulo`, tarefa concluída em outro dia, hábito fora da agenda, projeto cortado na janela, atrasado, entregue) e dos formatadores; teste de rota.
- Typecheck, lint, test e build verdes; preview aprovado pelo Rafael antes do merge.

## Fora do escopo

- Pessoas: membros, avatares, mensagens, online, amigos (o foco é pessoal).
- Busca global, notificações, perfil, plano "PRO", menu lateral.
- Variação de um dia para o outro ("+12%") e pico da semana.
- **Minutos de foco por dia**: precisa do histórico de foco (já na fila, tabela nova no Dexie). Quando existir, é um bom quarto número no Foco do dia e uma segunda série na Semana.
- Fases dentro de um projeto (a imagem mostra fases como Interview/Ideate): o foco não tem fases; cada linha é um projeto.
- Cor por projeto.

## Decisões em aberto (para o Rafael)

1. **Aba própria?** A spec entra por Hoje para manter 5 abas. Se o painel virar tela diária, ele pode ocupar uma aba (junto com a mesma pergunta do calendário).
2. **Listras** nas partes vazias das barras (como na imagem): exigem um padrão repetido (gradiente), que o `DESIGN.md` hoje proíbe. Se quiser, entra como exceção nomeada no `DESIGN.md` junto com a paleta, só para "tempo que falta" e "dia futuro".
3. **"Agora" em laranja:** se a paleta aprovada usar o laranja para o agora, a `NowLine` de Hoje e a linha de agora do calendário mudam junto, para o app não ter dois "agoras".
4. **Verde para concluído em todo o app** (checkbox, anel de Hoje) ou só no painel e no calendário. A spec assume só aqui; a resposta vem da aprovação da paleta.
