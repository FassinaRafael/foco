# Handoff de UI — Foco

Instruções para o agente de interface (Antigravity). Objetivo: implementar todas as telas e componentes visuais do Foco usando **dados de exemplo**, sem tocar na camada de dados. A ligação com o banco (Dexie) é feita depois pelo Claude Code.

---

## 1. Onde ficam as regras

Leia **antes de qualquer tarefa**, nesta ordem:

1. [`AGENTS.md`](../AGENTS.md) — regras do repositório, arquitetura, rotas, modelo de dados, fluxo de trabalho. É a fonte única (o `CLAUDE.md` só importa este arquivo).
2. [`DESIGN.md`](../DESIGN.md) — design system: cores, tipografia, espaçamentos, raios, componentes, tom de voz.
3. [`HANDOFF.md`](../HANDOFF.md) — o que o outro agente deixou em andamento e os avisos.
4. Este arquivo — escopo e limites da sua tarefa.

Em conflito: `DESIGN.md` vence em decisão visual; `AGENTS.md` vence em código e arquitetura.

---

## 2. Fonte de verdade visual

- **`DESIGN.md`** + **telas aprovadas no projeto do Stitch**.
- Se o Stitch e o `DESIGN.md` divergirem (cor, raio, sombra, tamanho), siga o `DESIGN.md` e anote a divergência no resumo da entrega.
- Mobile-first em **390×844**. Desktop: conteúdo centralizado em `max-w-app` (480px) — o layout raiz já faz isso.
- Textos da interface em **português do Brasil**; código em inglês.

---

## 3. Tokens — use SOMENTE estes

Definidos em [`src/styles/theme.css`](../src/styles/theme.css). **Proibido** no código: hex (`#5E6AD2`), `rgb()`/`hsl()`, cores arbitrárias (`bg-[#...]`), `style={{ color: ... }}`. A paleta padrão do Tailwind foi removida (`bg-blue-500`, `text-gray-600` **não existem**). O ESLint bloqueia hex/rgb em `src/components`, `src/pages` e `src/app`.

Evite também valores arbitrários de tamanho (`p-[13px]`, `text-[17px]`): use a escala numérica (base 4px) ou os tokens nomeados abaixo. Se faltar um token, **peça** — não invente.

### Cores

Funcionam com qualquer prefixo de cor do Tailwind: `bg-`, `text-`, `border-`, `ring-`, `fill-`, `stroke-`, `outline-`.

| Token            | Uso                                              | Exemplo                                           |
| ---------------- | ------------------------------------------------ | ------------------------------------------------- |
| `bg`             | Fundo do app                                     | `bg-bg`                                           |
| `surface-tint`   | Seções agrupadas, trilhas de progresso, vazios   | `bg-surface-tint`                                 |
| `surface`        | Cards, linhas, inputs, tab bar                   | `bg-surface`                                      |
| `primary`        | Títulos e texto principal                        | `text-primary`                                    |
| `secondary`      | Labels, metadados, placeholders                  | `text-secondary`, `placeholder:text-secondary`    |
| `border-subtle`  | Divisórias necessárias (tab bar, inputs)         | `border border-border-subtle`                     |
| `control-off`    | Checkbox desmarcado, pontos inativos             | `border-control-off`                              |
| `accent`         | Ação primária, progresso, selecionado, concluído | `bg-accent text-white`                            |
| `accent-pressed` | Hover/pressed do accent, links de texto          | `active:bg-accent-pressed`, `text-accent-pressed` |
| `accent-tint`    | Chip/linha selecionada, avatar                   | `bg-accent-tint`                                  |
| `urgent-bg`      | Fundo da tag urgente/atrasada                    | `bg-urgent-bg`                                    |
| `urgent-text`    | Texto da tag urgente/atrasada                    | `text-urgent-text`                                |
| `white`          | Texto/ícone sobre `accent`                       | `text-white`                                      |

Regras: `accent` é raro (só ação, progresso, selecionado, concluído). `urgent-*` só para urgência, no máximo 2–3 por tela. Sem gradiente.

### Tipografia

Cada classe já aplica tamanho, altura de linha, peso e letter-spacing. Não combine com `font-*`/`leading-*` a não ser por motivo claro.

| Classe                | Especificação       | Uso                                |
| --------------------- | ------------------- | ---------------------------------- |
| `text-display`        | 40/44, 600, -0.03em | Números grandes (sequências, %)    |
| `text-title`          | 28/34, 600, -0.03em | Título de tela ("Hoje")            |
| `text-section-number` | 24/30, 600, -0.02em | Valores em cards de progresso      |
| `text-heading`        | 18/24, 600, -0.01em | Título de card, nome de projeto    |
| `text-body`           | 15/22, 400          | Nome de tarefa, prévia de nota     |
| `text-body-strong`    | 15/22, 500          | Itens enfatizados                  |
| `text-label`          | 13/18, 500          | Rótulos de seção, metadados, datas |
| `text-caption`        | 12/16, 500          | Tags (`font-semibold`), tab bar    |

Exemplo: `<p className="text-label text-secondary">Tarefas</p>`. Fonte Geist já é global; números já usam algarismos tabulares. Máximo 3 tamanhos por card; rótulos em "Sentence case", nunca CAIXA ALTA.

### Raios

| Classe             | Valor | Uso                          |
| ------------------ | ----- | ---------------------------- |
| `rounded-section`  | 16px  | Container de seção           |
| `rounded-card`     | 12px  | Card, linha de lista         |
| `rounded-button`   | 12px  | Botões                       |
| `rounded-input`    | 12px  | Input, busca                 |
| `rounded-fab`      | 18px  | FAB                          |
| `rounded-tag`      | 6px   | Tag                          |
| `rounded-checkbox` | 6px   | Checkbox de tarefa           |
| `rounded-pill`     | 999px | Chip, segmented control      |
| `rounded-full`     | —     | Checkbox de hábito (círculo) |

### Espaçamentos e tamanhos

Escala numérica com base 4px: `p-1` = 4, `p-2` = 8, `p-3` = 12, `p-4` = 16, `p-5` = 20, `p-6` = 24, `p-8` = 32. Tokens nomeados (funcionam com `p-`, `px-`, `m-`, `gap-`, `h-`, `w-`, `min-h-`, `size-`…):

| Token          | Valor | Uso / exemplo                                                                            |
| -------------- | ----- | ---------------------------------------------------------------------------------------- |
| `gutter`       | 16px  | Padding horizontal da tela (já no layout raiz)                                           |
| `gutter-top`   | 24px  | Topo abaixo da safe area (já no layout raiz)                                             |
| `section`      | 16px  | Entre seções: `flex flex-col gap-section`                                                |
| `list`         | 6px   | Entre linhas e padding da seção: `gap-list p-list`                                       |
| `card`         | 16px  | Padding de card: `p-card`                                                                |
| `row`          | 14px  | Padding de linha de lista: `p-row`                                                       |
| `touch`        | 44px  | Alvo de toque mínimo: `min-h-touch min-w-touch`                                          |
| `row-min`      | 48px  | Altura mínima da linha: `min-h-row-min`                                                  |
| `button`       | 48px  | Altura do botão: `h-button`                                                              |
| `input`        | 44px  | Altura do input: `h-input`                                                               |
| `chip`         | 36px  | Altura do chip: `h-chip`                                                                 |
| `fab`          | 56px  | FAB: `size-fab`                                                                          |
| `checkbox`     | 22px  | Checkbox: `size-checkbox`                                                                |
| `tabbar`       | 64px  | Altura da tab bar; FAB fica `bottom-[calc(var(--spacing-tabbar)+var(--spacing-gutter))]` |
| `progress-bar` | 6px   | Barra de progresso: `h-progress-bar`                                                     |

Largura: `max-w-app` (480px). Sombra: **só** `shadow-float`, e **só** no FAB e no bottom sheet.

### Ícones

`lucide-react`, 20–24px, `strokeWidth={1.75}`, sempre `aria-hidden` quando há texto ao lado. Cor via `text-*`. Sem emoji.

---

## 4. Arquitetura que você deve respeitar

### Componentes (`src/components/ui` e `src/components/<feature>`)

- Recebem dados **apenas por props** e avisam ações por callbacks (`onToggle`, `onPress`…).
- **Proibido** importar de `src/data`, `src/mocks`, `dexie` ou `dexie-react-hooks`. O ESLint bloqueia.
- Defina os tipos de props no próprio componente (view models simples: `title: string`, `done: boolean`, `dueLabel?: string`). Formatação de data, nome de projeto etc. chegam prontos da página.
- Sem estado de negócio. Estado puramente visual (aberto/fechado, foco) é permitido.
- Acessibilidade: elemento semântico certo (`button`, `a`, `input`), `aria-label` em botões só com ícone, foco visível (já global), alvo ≥ 44px, contraste AA.

Pastas por área: `tasks/` (TaskRow, TaskList, TaskDetailForm), `habits/` (HabitRow, WeekStrip, Heatmap), `notes/` (NoteCard, NoteEditor), `projects/` (ProjectCard, AreaGroup), `calendar/` (Agenda, EventCard, NowLine).

### Páginas (`src/pages/<Tela>`)

- Leem dados pelos hooks de `src/data/hooks` (`useTasks`, `useTask(id)`…), transformam em props e renderizam componentes. `undefined` = carregando (retorne `null`), `null` = não encontrado (estado vazio). Escritas pelos repositórios de `src/data/repositories`. Detalhes: `AGENTS.md` → _Camada de dados_.
- "Hoje" vem de `useToday()` / `useNow()` (`src/lib/useNow.ts`) — não use `new Date()` para decidir o que é hoje.
- Formatação de datas com `date-fns` + locale `ptBR` (`import { ptBR } from "date-fns/locale"`): "Segunda, 14 dez", "13:00", "20 dez", "vence hoje".
- Para ver dados no `npm run dev`, o banco local começa com os dados de exemplo (ou use Ajustes → Carregar dados de exemplo).

### Dados de exemplo (mocks)

`mockProjects` (6, áreas Faculdade/Estágio/Pessoal, 1 arquivado), `mockTasks` (15: de hoje, atrasada, próximos dias, sem data, concluídas, subtarefa, repetida), `mockNotes` (5, 2 fixadas), `mockHabits` (4: diário, dias da semana, X por semana), `mockHabitLogs` (≈ 3 semanas), `mockEvents` (agenda de hoje + prova). São a base do seed (deslocados para a data de hoje). Precisa de mais casos? Adicione **em `src/mocks/data.ts`**, tipados, e rode `npm run test` (há um teste de integridade dos mocks). Para ver o novo dado, apague o banco local (DevTools → Application → IndexedDB) e recarregue.

---

## 5. Telas a implementar

As rotas já existem em `src/app/routes.tsx` com páginas placeholder. Substitua o conteúdo de cada página; **não altere a tabela de rotas** (se precisar de uma rota nova, peça).

| #   | Tela               | Rota / gatilho               | Arquivo                                                | Conteúdo esperado                                                                                                                                                   |
| --- | ------------------ | ---------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Hoje               | `/`                          | `pages/Today/TodayPage.tsx`                            | Data ("Segunda, 14 dez"), card de progresso do dia, seção Tarefas (atrasadas com tag urgente), seção Agenda (timeline com linha "agora"), seção Hábitos do dia, FAB |
| 2   | Projetos           | `/projetos`                  | `pages/Projects/ProjectsPage.tsx`                      | Chips de filtro por área, projetos agrupados (Faculdade, Estágio, Pessoal) com barra de progresso e prazo                                                           |
| 3   | Detalhe do projeto | `/projetos/:projectId`       | `pages/ProjectDetail/ProjectDetailPage.tsx`            | Nome, área, prazo, anel de progresso, tarefas do projeto (pendentes/concluídas), notas ligadas                                                                      |
| 4   | Notas              | `/notas`                     | `pages/Notes/NotesPage.tsx`                            | Busca, notas fixadas primeiro, cards com título, prévia e data                                                                                                      |
| 5   | Editor de nota     | `/notas/:noteId`             | `pages/NoteEditor/NoteEditorPage.tsx`                  | Título e conteúdo editáveis, projeto vinculado (tag), fixar                                                                                                         |
| 6   | Hábitos            | `/habitos`                   | `pages/Habits/HabitsPage.tsx`                          | Progresso de hoje, lista de hábitos com checkbox circular, sequência e week strip                                                                                   |
| 7   | Detalhe do hábito  | `/habitos/:habitId`          | `pages/HabitDetail/HabitDetailPage.tsx`                | Sequência atual (`text-display`), heatmap, agenda do hábito, lembrete                                                                                               |
| 8   | Novo hábito        | `/habitos/novo`              | `pages/HabitNew/HabitNewPage.tsx`                      | Nome, frequência (diário / dias da semana / X por semana via chips), lembrete, botão Salvar                                                                         |
| 9   | Captura rápida     | Bottom sheet aberto pelo FAB | `components/tasks/QuickCapture.tsx` + estado na página | Input de título, chips de data (Hoje, Amanhã, Escolher), projeto, prioridade, botão Adicionar                                                                       |
| 10  | Detalhe da tarefa  | `/tarefas/:taskId`           | `pages/TaskDetail/TaskDetailPage.tsx`                  | Título, checkbox, data/hora, projeto, prioridade, repetição, notas, subtarefas                                                                                      |
| 11  | Estados vazios     | Em cada tela sem dados       | `components/ui/EmptyState.tsx`                         | Hoje sem tarefas, projeto sem tarefas, sem notas, sem hábitos, item não encontrado                                                                                  |
| 12  | Ajustes            | `/ajustes`                   | `pages/Settings/SettingsPage.tsx`                      | Seções: Dados (exportar/importar JSON — só botões), Sobre (versão). Acesso por ícone no topo da tela Hoje                                                           |

Estados vazios: para validar, renderize a página com uma lista vazia (por exemplo, um projeto sem tarefas ou filtrando por área sem itens). Não crie rotas só para eles.

---

## 6. Componentes de `ui` esperados

Arquivos em `src/components/ui/<Nome>.tsx`, export nomeado (`export function Button`). Props sugeridas — pode ajustar se o Stitch pedir, mantendo a ideia:

| Componente     | Props sugeridas                                                                                                                                              | Notas de design                                                                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`       | `variant?: "primary" \| "secondary" \| "text"`, `children`, `onClick?`, `type?`, `disabled?`, `icon?: LucideIcon`, `fullWidth?: boolean`                     | Primary: `bg-accent text-white h-button rounded-button text-body-strong`. Secondary: `bg-surface border border-border-subtle`. Text: `text-accent-pressed`                                                 |
| `Card`         | `children`, `as?: "div" \| "article" \| "li"`, `onClick?`, `className?`                                                                                      | `bg-surface rounded-card p-card`, sem sombra                                                                                                                                                               |
| `Section`      | `label: string`, `children`, `action?: ReactNode` (ex.: link "Ver tudo")                                                                                     | `bg-surface-tint rounded-section p-list`, label `text-label text-secondary` com 8px topo / 10px esquerda, filhos com `gap-list`                                                                            |
| `Tag`          | `children`, `tone?: "neutral" \| "project" \| "urgent"`                                                                                                      | `text-caption font-semibold rounded-tag px-2 py-0.75` (3px × 8px); tons conforme DESIGN.md §6                                                                                                              |
| `Checkbox`     | `checked: boolean`, `onChange: (checked: boolean) => void`, `shape?: "square" \| "circle"`, `label: string` (acessível)                                      | `size-checkbox`, borda 1.5px `control-off`; marcado `bg-accent` com check branco; área de toque ≥ 44px                                                                                                     |
| `ProgressBar`  | `value: number` (0–100), `label?: string`                                                                                                                    | `h-progress-bar bg-surface-tint rounded-full`, preenchimento `bg-accent`; `role="progressbar"` + `aria-valuenow`                                                                                           |
| `ProgressRing` | `value: number` (0–100), `size?: number`, `children?: ReactNode` (valor ao lado)                                                                             | SVG, traço 7px, trilha `stroke-surface-tint`, arco `stroke-accent` com `strokeLinecap="round"`                                                                                                             |
| `Chip`         | `children`, `selected?: boolean`, `onClick?`, `icon?: LucideIcon`                                                                                            | `h-chip rounded-pill`; padrão `bg-surface border-border-subtle`; selecionado `bg-accent-tint text-accent-pressed`; `aria-pressed`                                                                          |
| `Input`        | `value`, `onChange`, `placeholder?`, `label: string` (pode ser visualmente oculto), `type?`, `icon?: LucideIcon` (busca usa `Search`), `multiline?: boolean` | `h-input bg-surface rounded-input border border-border-subtle`; foco `border-accent` 1.5px                                                                                                                 |
| `TabBar`       | `items: TabBarItem[]` (`to`, `label`, `icon`, `end?`)                                                                                                        | **Já existe** — ajuste só o visual se o Stitch pedir                                                                                                                                                       |
| `Fab`          | `onClick`, `label: string` (aria-label, ex.: "Adicionar"), `icon?: LucideIcon` (padrão `Plus`)                                                               | `size-fab rounded-fab bg-accent text-white shadow-float`, fixo à direita, 16px acima da tab bar                                                                                                            |
| `BottomSheet`  | `open: boolean`, `onClose: () => void`, `title: string`, `children`                                                                                          | `bg-surface shadow-float` com topo arredondado, overlay escuro só com opacidade de token (peça um token `overlay` se precisar), fecha com Esc e clique fora, foco preso dentro, `role="dialog" aria-modal` |
| `EmptyState`   | `icon: LucideIcon`, `message: string`, `actionLabel?: string`, `onAction?: () => void`                                                                       | Ícone `text-control-off`, frase `text-body text-secondary`, botão secondary. Sem ilustração                                                                                                                |
| `ScreenTitle`  | `children: string`                                                                                                                                           | **Já existe** — `text-title text-primary`                                                                                                                                                                  |

---

## 7. Regras de entrega

1. Trabalhe **somente** na branch `feat/ui-screens` (já criada a partir da `main`). Não faça merge nem push na `main`.
2. **Não altere:** `src/data/`, `src/domain/`, `src/lib/`, `src/styles/theme.css`, `src/app/routes.tsx`, nem a configuração do projeto (`package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc`, `index.html`, `public/`). Precisa de token, rota, dependência ou mudança de config? Pare e peça. Precisa de um **cálculo de regra de negócio** (sequência, %, recorrência)? Não implemente: use valor fixo ou função provisória com `// TODO(domain)` e anote no `HANDOFF.md`. As regras prontas estão em `src/domain/` (ex.: `computeHabitStats`, `isHabitScheduledOn`, `computeProgress`).
3. Pode criar/editar: `src/components/**`, `src/pages/**`, `src/mocks/**` e `src/app/RootLayout.tsx` (só visual).
4. Antes de finalizar, rode e deixe passando:
   ```bash
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```
   (No PowerShell 5.1 rode um por vez; `&&` não funciona.)
5. Confira cada tela em 390px e em desktop (`npm run dev`).
6. Commits pequenos em Conventional Commits (`feat(ui): tela Hoje`, `feat(ui): componentes Button e Card`…). Commit e push na `feat/ui-screens` são liberados sem pedir, **desde que** os 4 checks acima passem e a revisão completa do diff tenha sido feita — siga a seção "Commit e push automáticos" do `AGENTS.md`.
7. Ao terminar, resuma: telas e componentes feitos, divergências Stitch × DESIGN.md, tokens/rotas que faltaram e o que ficou pendente.
