# AGENTS.md — Foco

Fonte única de regras e convenções deste repositório. Vale para qualquer agente (Claude Code, Antigravity) e para mim. O `CLAUDE.md` só importa este arquivo: **edite aqui, nunca lá**.

Leia este arquivo e o `DESIGN.md` antes de qualquer tarefa.

## Visão geral

**Foco** é um app pessoal de produtividade (uso só meu), inspirado no Beam: tarefas, agenda, projetos, notas e hábitos num lugar só.

- **Plataforma:** PWA mobile-first (uso principal no celular, também no desktop).
- **Dados:** 100% locais no aparelho (IndexedDB). Sem login e sem sincronização. Backup manual via exportar/importar JSON. A única parte em servidor são os lembretes de hábito e de tarefa (`api/`), que guardam só o necessário para mandar o push.
- **Idioma da interface:** português do Brasil. **Código** (nomes de variáveis, tipos, funções, arquivos): inglês.
- **Design:** seguir `DESIGN.md` (raiz do repo) à risca. As telas aprovadas estão no projeto do Stitch.

## Stack (versões instaladas no setup)

| Área      | Pacote                                                                                                                                                                     | Versão     |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Build     | `vite` + `@vitejs/plugin-react`                                                                                                                                            | 8.x / 6.x  |
| UI        | `react` + `react-dom`                                                                                                                                                      | 19.x       |
| Linguagem | `typescript` (strict + `noUncheckedIndexedAccess`)                                                                                                                         | 6.x        |
| Estilo    | `tailwindcss` + `@tailwindcss/vite` (tokens em `src/styles/theme.css`)                                                                                                     | 4.x        |
| Rotas     | `react-router` (importar de `react-router`, não `react-router-dom`)                                                                                                        | 8.x        |
| Validação | `zod` (backup importado, carregado sob demanda com Ajustes; e o contrato da API de lembretes)                                                                              | 4.x        |
| Lembretes | `@vercel/schedules` + `@vercel/queue` (agendamento e fila, beta) + `web-push` (VAPID), só em `api/`; `workbox-*` no service worker próprio                                 | —          |
| Dados     | `dexie` + `dexie-react-hooks` (`useLiveQuery`)                                                                                                                             | 4.x        |
| Datas     | `date-fns` com locale `pt-BR`                                                                                                                                              | 4.x        |
| Ícones    | `lucide-react` (traço fino, sem emoji)                                                                                                                                     | 1.x        |
| Notas     | `@tiptap/react` + `@tiptap/starter-kit` + `@tiptap/extension-list` + `@tiptap/extensions` (editor rico, carregado sob demanda com a nota)                                  | 3.x        |
| Fonte     | `@fontsource-variable/geist`                                                                                                                                               | 5.x        |
| PWA       | `vite-plugin-pwa` (`generateSW`, `registerType: autoUpdate`)                                                                                                               | 2.x        |
| Testes    | `vitest` + `@testing-library/react` + `jest-dom` + `user-event`, jsdom, `fake-indexeddb` (IndexedDB em memória para repositórios e páginas; fuso fixo `America/Sao_Paulo`) | 5.x        |
| Qualidade | `eslint` (flat config, typescript-eslint, react-hooks) + `prettier`                                                                                                        | 10.x / 3.x |

Não adicionar dependências novas sem necessidade clara. Se adicionar, explicar o motivo no resumo da tarefa.

## Comandos

```bash
npm run dev         # servidor de desenvolvimento
npm run build       # tsc -b + build de produção (gera o service worker)
npm run preview     # testar o build (inclui PWA)
npm run test        # Vitest (uma execução)
npm run test:watch  # Vitest em modo watch
npm run test:changed # só os testes ligados aos arquivos alterados (sem commit), para o dia a dia
npm run lint        # ESLint
npm run typecheck   # tsc -b --noEmit
npm run format      # Prettier em tudo
```

No PowerShell 5.1 não existe `&&`: rode os comandos um por vez ou use o Git Bash.

## Estrutura de pastas

```
docs/
  ui-handoff.md   # instruções para o agente de interface
  process-lessons.md # lições de processo (medflow) e o porquê das regras
  specs/          # design curto de cada feature (AAAA-MM-DD-<feature>.md)
  plans/          # plano de implementação de cada feature
HANDOFF.md        # contexto entre agentes (ver "Handoff")
api/              # funções da Vercel (lembretes); _lib/ tem a lógica pura e os testes
public/icons/     # ícones do PWA (placeholders por enquanto)
src/
  main.tsx        # entrada: monta <App /> e importa styles/index.css
  app/            # App, router, routes (tabela de rotas), RootLayout (TabBar + <Outlet />)
  pages/          # uma pasta por tela: Today, Projects, ProjectNew, ProjectDetail, ProjectEdit,
                  # Notes, NoteEditor, Habits, HabitDetail, HabitNew, HabitEdit, TaskDetail,
                  # Calendar, EventNew, EventEdit, Dashboard, Settings
  components/
    ui/           # componentes visuais genéricos (Button, Card, Section, Tag, Checkbox, ProgressBar,
                  # ProgressRing, Chip, Input, SegmentedControl, TabBar, Fab, BottomSheet, Toast,
                  # EmptyState, ScreenTitle)
    <feature>/    # componentes de uma área: tasks/, habits/, notes/, projects/, calendar/, dashboard/, focus/
  data/
    db.ts         # instância do Dexie e schema/versões
    types.ts      # tipos do domínio
    repositories/ # leitura/escrita por entidade (tasksRepo, projectsRepo...)
    hooks/        # hooks de dados (useTodayTasks, useProject, useHabitStreak...)
  domain/         # regras de negócio puras, sem React e sem Dexie (streaks, recorrência, progresso)
  lib/            # utilitários: dates.ts (date keys locais), ids.ts, backup
  mocks/          # dados de exemplo tipados, usados pelas telas até a ligação com o banco
  styles/
    index.css     # importa Tailwind, Geist, theme.css e moments.css; estilos base
    moments.css   # momentos marcantes (moment-*): a única animação acima de 250 ms (DESIGN.md §5)
    theme.css     # tokens do DESIGN.md (@theme) — único lugar com hex
  sw/             # service worker próprio (precache + push de lembretes); tsconfig.sw.json
  test/setup.ts   # setup do Vitest (jest-dom)
```

## Rotas

| Tela               | Rota                                                             | Página              |
| ------------------ | ---------------------------------------------------------------- | ------------------- |
| Hoje               | `/`                                                              | `TodayPage`         |
| Projetos           | `/projetos`                                                      | `ProjectsPage`      |
| Novo projeto       | `/projetos/novo`                                                 | `ProjectNewPage`    |
| Detalhe do projeto | `/projetos/:projectId`                                           | `ProjectDetailPage` |
| Editar projeto     | `/projetos/:projectId/editar`                                    | `ProjectEditPage`   |
| Notas              | `/notas`                                                         | `NotesPage`         |
| Lixeira de notas   | `/notas/lixeira`                                                 | `NotesTrashPage`    |
| Editor de nota     | `/notas/:noteId`                                                 | `NoteEditorPage`    |
| Hábitos            | `/habitos`                                                       | `HabitsPage`        |
| Novo hábito        | `/habitos/novo`                                                  | `HabitNewPage`      |
| Detalhe do hábito  | `/habitos/:habitId`                                              | `HabitDetailPage`   |
| Editar hábito      | `/habitos/:habitId/editar`                                       | `HabitEditPage`     |
| Detalhe da tarefa  | `/tarefas/:taskId`                                               | `TaskDetailPage`    |
| Calendário         | `/agenda?data=AAAA-MM-DD&vista=dia\|semana\|mes`                 | `CalendarPage`      |
| Novo evento        | `/agenda/novo?data=AAAA-MM-DD[&inicio=HH:mm&fim=HH:mm&titulo=…]` | `EventNewPage`      |
| Editar evento      | `/agenda/:eventId`                                               | `EventEditPage`     |
| Painel             | `/painel`                                                        | `DashboardPage`     |
| Planejar o dia     | `/planejar`                                                      | `PlanDayPage`       |
| Revisão da semana  | `/semana`                                                        | `WeekReviewPage`    |
| Busca              | `/busca?q=…`                                                     | `SearchPage`        |
| Compartilhar       | `/compartilhar?title=…&text=…&url=…`                             | `SharePage`         |
| Ajustes            | `/ajustes`                                                       | `SettingsPage`      |

URLs em português (são vistas pelo usuário); nomes de componentes em inglês. A captura rápida é um bottom sheet aberto pelo FAB (em Hoje e no detalhe do projeto), não uma rota.

## Regras de arquitetura

1. **Componentes de UI são burros.** `components/` só recebe dados e callbacks por props. Nada de importar `src/data`, Dexie ou repositórios dentro deles.
2. **Telas (`pages/`) conectam.** Uma página usa hooks de `data/hooks` (ou, até a ligação, dados de `src/mocks`) e passa os dados para os componentes.
3. **Regra de negócio em `domain/`.** Funções puras e testáveis (cálculo de sequência, próxima ocorrência de tarefa repetida, % de progresso). Toda função em `domain/` tem teste.
4. **Banco só via repositórios.** Escritas passam por `data/repositories`. Mudança de schema = nova `db.version(n)` com migração, nunca editar versão antiga.
5. **Cores e medidas só por token.** Proibido hex, `rgb()` ou valor arbitrário (`bg-[#...]`, `p-[13px]`) nos componentes. Usar as classes geradas pelos tokens. A paleta padrão do Tailwind foi removida: `bg-blue-500` e afins não existem.

As regras 1 e 5 são verificadas pelo ESLint (`eslint.config.js`): `src/components` não pode importar `src/data`, `src/mocks`, `dexie` nem `dexie-react-hooks`; `src/components`, `src/pages` e `src/app` não podem ter hex, `rgb()`/`hsl()` ou cor arbitrária (`bg-[#...]`).

## Tokens do Tailwind (`src/styles/theme.css`)

| Grupo      | Classes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cores      | `bg`, `surface`, `surface-dim`, `surface-tint`, `surface-glass`, `primary`, `secondary`, `border-subtle`, `control-off`, `accent`, `accent-pressed`, `accent-text`, `accent-tint`, `heat-1`, `heat-2`, `urgent-bg`, `urgent-text`, `danger`, `danger-tint`, `danger-fill`, `danger-fill-pressed`, `positive`, `milestone`, `scrim`, `track`, `white` (ex.: `bg-bg`, `bg-surface-tint`, `bg-surface-dim`, `bg-surface-glass`, `text-secondary`, `text-accent-text`, `border-border-subtle`) |
| Tipografia | `text-display`, `text-title`, `text-section-number`, `text-heading`, `text-body`, `text-body-strong`, `text-label`, `text-caption` (cada uma já define tamanho, altura de linha, peso e tracking)                                                                                                                                                                                                                                                                                          |
| Raios      | `rounded-section` 16, `rounded-card` 12, `rounded-button` 12, `rounded-input` 12, `rounded-fab` 18, `rounded-tag` 6, `rounded-checkbox` 6, `rounded-pill`                                                                                                                                                                                                                                                                                                                                  |
| Espaços    | escala numérica de 4px (`p-4` = 16px) + nomeados: `gutter` 16, `gutter-top` 24, `section` 16, `list` 6, `card` 16, `row` 14, `touch` 44, `row-min` 48, `button` 48, `input` 44, `chip` 36, `fab` 56, `checkbox` 22, `tabbar` 64, `progress-bar` 6, `week-chart` 160, `week-chart-lg` 220, `hour` 56, `hour-lg` 64, `time-gutter` 52, `calendar-sidebar` 280                                                                                                                                |
| Larguras   | `max-w-app` (480px), `max-w-calendar` (1200px)                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Sombra     | `shadow-hairline` (cards, linhas ativas, badges de contagem, segmento ativo), `shadow-fab` (FAB), `shadow-float` (bottom sheet)                                                                                                                                                                                                                                                                                                                                                            |

Nota: `text-primary`/`text-secondary` são cores; os tamanhos de texto usam os nomes da tipografia. O fundo do app é `bg-bg` porque o token do DESIGN.md se chama `bg`.

**Nomes proibidos para tokens.** Um token com o mesmo nome de uma utilidade do Tailwind toma o lugar dela sem nenhum aviso. Exemplos: `--spacing-screen` transformou `h-screen` em 16px no foco, e `--spacing-md` transformou `max-w-md` em 12px no medflow. Antes de criar um token de `--spacing-*` ou `--container-*`, não use: `screen`, `full`, `auto`, `min`, `max`, `fit`, `px`, `none`, `prose`, `dvh`, `svh`, `lvh`, `lh` nem a escala `3xs`…`7xl`. Depois de criar, compile e confira que `h-screen`, `w-full` e `max-w-md` continuam corretos.

## Modelo de dados

```ts
type ID = string; // crypto.randomUUID() — usar newId() de src/lib/ids.ts
type ISODate = string; // "2026-12-14"
type ISODateTime = string;

interface Area {
  id: ID;
  name: string;
  createdAt: ISODateTime; // ordem de exibição
}
interface Project {
  id: ID;
  name: string;
  area: ID; // Area.id; as padrões têm ids "faculdade", "estagio", "pessoal"
  dueDate?: ISODate;
  status: "active" | "archived";
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
type RepeatRule =
  | { type: "daily"; interval: number }
  | { type: "weekly"; interval: number; days: number[] } // 0 = domingo ... 6 = sábado
  | { type: "monthly"; interval: number };
interface Task {
  id: ID;
  title: string;
  projectId?: ID;
  dueDate?: ISODate;
  dueTime?: string; // "13:00"
  remindBefore?: number; // minutos antes de dueTime para o lembrete (0 = na hora)
  priority: "low" | "medium" | "high";
  done: boolean;
  doneAt?: ISODateTime;
  notes?: string;
  parentId?: ID;
  repeat?: RepeatRule;
  sectionId?: ID;
  noteId?: ID; // nota cujo item de checklist virou esta tarefa (sem índice)
  minutes?: number; // quanto leva; ausente = 30 min no plano (sem índice)
  fitted?: ISODate; // dia em que "Encaixar no dia" deu a hora; hora ou data à mão apagam (sem índice)
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
interface Note {
  id: ID;
  title: string;
  content: string;
  format?: "html"; // nota rica (editor TipTap); ausente = texto puro (notas antigas)
  projectId?: ID;
  day?: ISODate; // nota do dia daquele dia (sem índice); uma por dia, vale a criada primeiro (domain/dayNote.ts)
  pinned: boolean;
  deletedAt?: ISODateTime; // na lixeira desde então (sem índice); apagada de vez após 30 dias
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
interface Habit {
  id: ID;
  name: string;
  schedule:
    | { type: "daily" }
    | { type: "weekdays"; days: number[] } // 0 = domingo ... 6 = sábado
    | { type: "timesPerWeek"; count: number };
  reminderTime?: string;
  goal?: { amount: number; unit?: string }; // meta diária (2–999), ex.: 8 copos
  projectId?: ID; // não indexado: filtrar em memória
  moves?: { from: ISODate; to: ISODate }[]; // dias mudados só uma vez (só weekdays); sem índice
  archived: boolean;
  createdAt: ISODateTime;
}
interface HabitLog {
  id: ID;
  habitId: ID;
  date: ISODate;
} // um registro por hábito por dia concluído
interface HabitCount {
  id: ID;
  habitId: ID;
  date: ISODate;
  count: number; // 1–999; contagem do dia de hábito com meta (parcial ou não)
}
interface CalendarEvent {
  id: ID;
  title: string;
  start: ISODateTime;
  end?: ISODateTime;
  allDay?: true;
  source: "local";
  repeat?: RepeatRule; // v5: repete a partir do dia do `start`, no mesmo horário
  repeatUntil?: ISODate; // último dia da repetição
  skipDates?: ISODate[]; // dias excluídos da série ("Só neste dia")
  seriesId?: ID; // só nos dias calculados (nunca gravado): id do evento guardado
  habitId?: ID; // hábito para o qual o horário foi reservado; sem índice, sem versão nova
  habitMove?: { from: ISODate; seriesId?: ID }; // evento de um dia levado por "Mudar o dia desta vez"
}
interface FocusRecord {
  // v5: sessão de foco encerrada (1 min ou mais)
  id: ID; // o id da sessão
  title: string;
  taskId?: ID;
  eventId?: ID; // id do evento guardado (série), nunca o de um dia calculado
  projectId?: ID; // projeto da tarefa na hora de salvar
  startedAt: ISODateTime;
  endedAt: ISODateTime;
  minutes: number; // focados, sem as pausas, até a duração planejada
}
interface Attachment {
  // v6: arquivo anexado a uma tarefa ou subtarefa (só a descrição; os bytes ficam em AttachmentFile)
  id: ID;
  taskId: ID;
  name: string; // foto reduzida termina em ".jpg"
  type: string; // MIME; "" quando o navegador não diz
  size: number; // bytes guardados (depois de reduzir a foto), no máximo 10 MB
  createdAt: ISODateTime;
}
interface AttachmentFile {
  id: ID; // mesmo id do Attachment
  data: ArrayBuffer; // ArrayBuffer e não Blob: o fake-indexeddb dos testes não guarda Blob
}
interface VaultLink {
  // v8: para onde a nota foi no vault do Obsidian
  id: ID; // o id da nota
  path: string; // "01_Inbox/Ideias.md" ou "05_Journal/2026-12-19.md"
  sha: string; // versão do arquivo que o foco escreveu por último
  body: string; // Markdown enviado por último (base do "O que mudou")
  noteUpdatedAt: ISODateTime; // updatedAt da nota nesse envio
  sentAt: ISODateTime;
  state: "synced" | "detached"; // detached: o arquivo mudou ou saiu da Inbox; o foco não mexe mais
  update?: { path: string; sha: string; base: string; sentAt: ISODateTime }; // "Atualização - …" pendente
}
```

Fonte real: `src/data/types.ts`. Mudanças no modelo devem ser registradas aqui.

### Schema Dexie (versão 8)

```
projects:  id, status, area, dueDate, updatedAt
tasks:     id, dueDate, projectId, parentId, doneAt, sectionId, [projectId+dueDate], updatedAt   // v4: sectionId
notes:     id, projectId, updatedAt
habits:    id, createdAt
habitLogs: id, habitId, date, &[habitId+date]   // único: um log por hábito por dia
habitCounts: id, habitId, &[habitId+date]      // v3; contagem do dia de hábito com meta
events:    id, start
areas:     id, createdAt                       // v2; upgrade e on("populate") gravam as 3 áreas padrão
focusSessions: id, startedAt                   // v5; histórico de foco
attachments: id, taskId, projectId, noteId, createdAt   // v6, v7 (projectId, noteId); um dono por anexo
attachmentFiles: id                            // v6; bytes dos anexos, lidos só ao abrir
vaultLinks: id                                 // v8; uma ligação com o Obsidian por nota
```

Anexos ficam fora do backup JSON: Ajustes → Anexos exporta e importa um `.zip` à parte (`src/lib/attachmentsZip.ts`, biblioteca `fflate`, formato 2 desde a v7; o formato 1 ainda importa). Cada anexo tem um dono só: `taskId`, `projectId` ou `noteId` (`AttachmentOwner`, `addAttachment(owner, file)`); o bloco da tela é `pages/OwnerAttachments.tsx`. Excluir tarefa, projeto (os arquivos do próprio projeto sempre; os das tarefas em "excluir tarefas") ou cortar na revisão da semana leva os anexos junto, e o Desfazer os traz de volta. A nota leva os arquivos só quando é apagada de vez (lixeira esvaziada, 30 dias, nota vazia); "Duplicar" copia os arquivos da nota.

IndexedDB **não indexa booleanos**: `done`, `pinned` e `archived` são filtrados em memória (ou via `doneAt`). Em testes, `where()` só funciona em campo indexado; para os outros use `filter()`.

### Camada de dados

- **Escritas:** `src/data/repositories/` — `tasksRepo` (`createTask`, `updateTask`, `setTaskDone`/`undoTaskDone`, `rescheduleTasks`/`restoreTaskDates`, `deleteTask`/`restoreTasks`), `notesRepo`, `habitsRepo` (`setHabitDone` idempotente, `deleteHabit`/`restoreHabit` com o histórico), `projectsRepo`. Timestamps via `nowIso()`; ids via `newId()`. Em `updateTask`, string vazia em campo opcional apaga o campo (inputs de data/hora mandam `""`).
- **Eventos:** `start`/`end` guardados em UTC (`toISOString`, como o seed). Formulário trabalha com data local + "HH:mm"; a conversão e a validação (fim depois do início, mesmo dia) ficam em `domain/events.ts`, que também lista os eventos do dia e dos próximos dias em ordem real de horário (não confie no `orderBy("start")` com fusos misturados). `eventsRepo`: `createEvent`, `updateEvent` (`end: undefined` apaga; `repeat: undefined` para de repetir), `deleteEvent`/`restoreEvent`, `skipEventDay`/`unskipEventDay`.
- **Calendário (`/agenda`, regras):** `domain/calendar.ts` monta as vistas Dia, Semana e Mês (spec `docs/specs/2026-12-15-calendar.md`). Semana de segunda a domingo (`WEEK_STARTS_ON`); `weekDays`, `monthGrid` (4 a 6 semanas, ou 6 com `fixedWeeks`), `shiftPeriod` (mês: dia 31 vira o último dia do mês seguinte), `visibleDays`, `isDayVisible` (desabilita "Hoje"). `eventsInRange`/`eventsByDay` pegam todo evento que **toca** o dia, inclusive o que passa da meia-noite (aparece nos dois dias). `layoutDayEvents(events, day, { now })` devolve blocos em minutos do relógio local (`topMin`, `heightMin` cortados em `[0, 1440]`, `continuesBefore`/`continuesAfter`, `past`/`current`) e colunas `lane`/`lanes` por grupo de sobreposição; evento sem fim vale 30 min e não passa da meia-noite; blocos curtos colidem como se tivessem 30 min (a grade desenha altura mínima). `nowLinePosition(now, days)` e `initialScrollMinute` completam a grade.
- **Painel (`/painel`, regras e UI):** `domain/dashboard.ts` + `domain/dashboardFormat.ts` (reexportado em `pages/formatters.ts`; spec `docs/specs/2026-12-15-dashboard.md`), datas locais e semana de `domain/calendar.ts`. `dayPlan(tasks, habits, logs, day, today)` dá os itens de um dia: tarefas de topo com prazo no dia ou concluídas nele (`doneAt` local), as atrasadas abertas só em `today`, e os hábitos agendados que já existiam no dia; para hoje é a fonte do `ProgressCard` de Hoje (`TodayPage` usa `dayPlan`; `pages/Today/TodayProgress.test.tsx` garante os mesmos números do cálculo antigo). Única diferença possível: um hábito com `createdAt` depois de hoje (relógio mudado) não conta. `dailyFocus` soma o que falta. `tasksDoneByDay` agrupa as concluídas pelo dia local do `doneAt`; `weekProgress` dá segunda a domingo com `kind` (`past`/`today`/`future`), `completedTasks` e a média dos dias até hoje que tinham itens (`null` sem nenhum). **Limite:** o foco não guarda histórico de planejamento, então um dia passado mostra o que ainda vence nele e o que foi concluído nele, não o que estava planejado na época. `projectTimeline(projects, tasks, today, windowStart, days)` (janela padrão de 14 dias começando 3 antes de hoje, `timelineWindowStart(today, offset)` anda de 7 em 7): uma linha por projeto ativo com prazo que toca a janela, do dia local do `createdAt` ao prazo, com colunas cortadas nas bordas (`clippedStart`/`clippedEnd`), % pelo `projectProgress` (como em Projetos: só tarefas de topo) e `status` `done` (100% com tarefas) / `overdue` / `active`; conta os fora da janela e os sem prazo. `pickActiveProjects` (Em andamento): prazo mais perto primeiro, depois sem prazo pelo `updatedAt`, com próxima tarefa e quantas abertas vencem até hoje. `monthMarks(tasks, habits, logs, projects, month, today)` devolve `onTrackDays` e `milestoneDays`; o `MonthCard` usa só `milestoneDays` no `MiniMonth` compartilhado (o "em dia" saiu da UI no sistema de cores, `onTrackDays` fica testado para uso futuro), e a `CalendarSidebar` de `/agenda` usa os prazos de `buildMilestonesByDay`, que marcam também os dias fora do mês. Acesso em Hoje pelo botão `Painel` no cabeçalho e `"Ver semana"` no `ProgressCard`.
- **Prazo de projeto (Projetos e detalhe):** `domain/projectDeadline.ts` — `projectDeadline(project, progress, today)` dá `archived` / `none` / `delivered` (100% com tarefas, qualquer data) / `urgent` (aberto e vence hoje ou antes) / `upcoming`; `isProjectDelivered(progress)`. O tom da `Tag` sai de `PROJECT_DEADLINE_TONE` (`pages/formatters.ts`): `urgent` em `urgent`; todo o resto em `neutral` ("Entregue" com ícone de check, prazo futuro com ícone de calendário).
- **Tarefa repetida:** concluir uma tarefa com `repeat` e `dueDate` cria a próxima ocorrência (`domain/recurrence.ts`), sem duplicar se já existir uma igual em aberto. Como a próxima data sai da `dueDate`, escolher uma repetição numa tarefa sem data grava a data de hoje junto.
- **Leituras:** `src/data/hooks/` com `useLiveQuery`. Listas: `useTasks`, `useProjects`, `useNotes`, `useHabits`, `useHabitLogs`, `useEvents`, `useFocusRecordsSince(desde)`. Um registro: `useTask(id)` etc. **Convenção:** `undefined` = carregando (a página retorna `null`), `null` = não encontrado (a página mostra o estado vazio).
- **Hoje:** `useToday()` / `useNow()` em `src/lib/useNow.ts` — atualizam a cada minuto e ao voltar para o app. Nada de `new Date()` solto para decidir o dia.
- **Telas de edição** (tarefa, nota): um invólucro carrega o registro e renderiza um editor com `key={id}`. Só campos de texto têm rascunho local; o resto lê o registro ao vivo e grava pelo repositório a cada mudança. Uma nota nova só é criada quando ganha título ou texto.
- **Dados de exemplo:** `src/data/seed.ts` (`loadSeed(today)`) carrega os mocks deslocados para hoje, **só com o banco vazio**. Entra sozinho no `npm run dev` e pelo botão "Carregar dados de exemplo" nos Ajustes.
- **Mocks** (`src/mocks`) agora servem só para o seed e para testes; páginas usam os hooks.
- **Backup:** formato e validação puros em `src/lib/backup.ts` (`buildBackup`, `parseBackup` com Zod + checagem de ids e referências, `summarizeBackup`); banco em `data/repositories/backupRepo.ts` (`readAllData`, `replaceAllData` atômico, `clearAllData` devolvendo os dados anteriores para desfazer). A data do último export fica no `localStorage` (`foco_last_backup_v1`), por aparelho. Importar e apagar tudo pedem confirmação e oferecem **Desfazer**.
- **Lembretes de hábito** (spec em `docs/specs/2026-12-14-habit-reminders.md`): `domain/reminders.ts` monta o plano (cron por hábito + `skipUntil` quando já feito); `data/reminderSync.ts` liga/desliga e envia o plano para `PUT /api/reminders` só quando ele muda; `useReminderSync()` no `RootLayout` dispara isso. O servidor reconcilia um agendamento da Vercel Schedules por hábito no namespace `device-<id>`; na hora, a fila chama `api/reminders-deliver.ts`, que manda o Web Push. O service worker (`src/sw/sw.ts`) lê o nome do hábito no IndexedDB e não mostra nada se já estiver feito. O botão **Feito** da notificação marca o hábito pelo próprio service worker (`setHabitDone`, no dia do lembrete, só se o hábito ainda existir e estiver ativo), sem abrir o app; o servidor fica sabendo na próxima sincronização. `localStorage`: `foco_device_id_v1`, `foco_notifications_v1`, `foco_reminders_synced_v1`.
- **Melhorias de Projetos** (spec `docs/specs/2026-12-16-projects-improvements.md`): `domain/projectView.ts` é a fonte única para Projetos, detalhe e Painel. Subtarefas nunca contam: `topLevelTasksByProject`/`projectProgress` usam só tarefas de topo (subtarefas herdam o `projectId` do pai). `compareProjectTasks` ordena por data (sem data no fim), hora (com hora antes), prioridade e criação; `nextProjectTask` é a primeira aberta nessa ordem (a "Próxima" do card e do Painel). `compareProjects`: prazo mais perto, sem prazo no fim, empate pelo nome. `countSubtasks` alimenta o "2/5" das linhas (Hoje e detalhe). Os filtros da lista ficam na URL (`?status=arquivados&area=<id>`, `pages/Projects/projectsUrl.ts`) e são lembrados em `sessionStorage` para a seta do detalhe voltar a eles. Projeto arquivado é só leitura (checkbox `disabled`); a 100% o detalhe oferece "Arquivar projeto" com Desfazer. **Armadilha:** `toArray()` do Dexie vem na ordem do id (UUID, aleatória), então toda lista na tela precisa ordenar.
- **Ideias de Projetos** (spec `docs/specs/2026-12-16-project-ideas.md`; db v4): `Project` ganhou `description?`, `icon?` (`domain/projectIcons.ts`, 12 ícones lucide em `components/projects/projectIconGlyphs.ts`, sempre num quadrado `accent-tint`, sem cores por projeto) e `sections?` (`{ id, name }[]`, em ordem). `Task.sectionId?` só em tarefas de topo; um id que não é seção do projeto conta como "sem seção" (`groupTasksBySection`, `validSectionId`), então apagar uma seção nunca esconde tarefas. Seções são editadas no formulário e salvas de uma vez com `setProjectSections` (limpa o `sectionId` das tarefas de seções removidas). Trocar o projeto de uma tarefa limpa a seção (`updateTask`). "Duplicar projeto" (`duplicateProject` + `domain/projectTemplate.ts`): cópia ativa, sem prazo, tarefas abertas sem datas. "Excluir projeto" (`deleteProject(id, "delete" | "unlink")` → `restoreProject` no Desfazer): notas e hábitos sempre ficam, sem projeto.
- **Áreas dos projetos:** registros na tabela `areas` (`areasRepo`: `createArea` devolve a existente se o nome for igual, `renameArea`, `deleteArea` só se nenhum projeto usa, `restoreArea`). Criadas no formulário de projeto ("Nova área") e geridas em Ajustes → Áreas dos projetos. Telas leem com `useAreas()`; nome por id com `areaNames()` (`pages/formatters.ts`), "Sem área" se faltar. Apagar tudo volta às áreas padrão. Backup no formato 2 leva as áreas; o formato 1 recebe as padrão.
- **Subtarefas** (spec `docs/specs/2026-12-17-editable-subtasks.md`): a lista da tarefa usa `subtasksOf` (`domain/subtasks.ts`, ordem de criação) e fica em `pages/TaskDetail/TaskSubtasks.tsx`: o título abre `/tarefas/<id>` e a lixeira da linha exclui com Desfazer. Uma tarefa com `parentId` abre em `SubtaskEditor` (título, "Subtarefa de", Notas, Excluir), sem data, projeto, prioridade, repetição nem foco. Título e notas são `TaskTitleCard` e `TaskNotesCard`, usados pelos dois editores; o voltar com fallback é `useTaskBack`.
- **Tarefa sem data:** a captura rápida tem "Sem data" e o detalhe da tarefa remove a data (e a hora junto). Tarefas abertas sem data aparecem em Planejar o dia; Hoje mostra só a linha "Sem data · N tarefas", que abre `/planejar`.
- **Concluídas hoje** (spec em `docs/specs/2026-12-15-today-done.md`): `splitTodayTasks` (`domain/todayTasks.ts`) separa as tarefas de topo de Hoje em `open` (atrasadas, depois de hoje), `doneToday` (concluídas hoje: `doneAt` no dia local **ou** `dueDate` hoje; mais recente primeiro) e `undated`. "Tarefas" mostra só as abertas; "Concluídas hoje" usa `components/tasks/CollapsibleTasksSection.tsx` (recolhida). O progresso de tarefas é abertas + concluídas hoje, então concluir nunca encolhe o total. Em `TodayDashboard`, os dois `AgendaSection` têm `key="agenda"`, para o layout vazio e o cheio não remontarem a agenda.
- **Melhorias de Hoje** (spec `docs/specs/2026-12-16-today-improvements.md`): `TodayPage` só decide entre boas-vindas e `TodayDashboard` (`pages/Today/TodayDashboard.tsx`). `splitTodayTasks` também devolve `overdue` e `dueToday`, ordenadas por `compareTodayTasks` (data, com horário primeiro por hora, prioridade alta, criação). Ordem das seções: Atrasadas ("Mover para hoje" e "Adiar para amanhã" por linha), Tarefas, Concluídas hoje, Hábitos, Agenda, e por fim a linha Sem data. Arrumação de Hoje (spec `docs/specs/2026-12-17-today-tidy.md`): no topo, uma faixa de aviso por vez (`TodayNotice`); depois um cartão do dia com o progresso (`ProgressSummary`) e o A seguir (`UpNextSection embedded`, mesmo lugar sempre, para a sessão de foco não remontar); a Agenda mostra só hoje e a linha "Próximos 7 dias · N eventos" para `/agenda`. As ações ficam em `pages/Today/useTodayTaskActions.ts`, todas com toast "Desfazer": `setTaskDone` devolve `{ spawnedId }` e `undoTaskDone` reabre e apaga a próxima ocorrência criada (se ainda aberta); `rescheduleTasks(ids, dueDate)` devolve as datas antigas para `restoreTaskDates`. `TaskRow` aceita `highPriority`, `repeating`, `subtasks` e `action` (botão de ícone de 44px). Com o dia vazio ou tudo feito, `TomorrowCard` mostra `tomorrowPreview` (`domain/tomorrowPreview.ts`).
- **Lembretes de tarefa** (spec `docs/specs/2026-12-17-task-reminders.md`): `Task.remindBefore` (minutos antes de `dueTime`, `0` = na hora; sem índice, sem `db.version` nova). `domain/taskReminders.ts` dá `taskReminderAt` e `buildTaskReminderPlan` (tarefas abertas com lembrete ainda no futuro, as 50 mais próximas); `useReminderSync` manda junto com o plano dos hábitos (`tasks` no `PUT /api/reminders`). O servidor cria um agendamento **de uma vez só** (`expression: { type: "single", at }`, nome `task-<id>`) e descarta horários já passados no fuso do aparelho; o payload de tarefa tem `kind: "task"` e leva só o id. O service worker mostra o título com "Às 15:00", fica quieto se a tarefa foi feita, apagada ou mudou de hora (janela de −75/+5 min), e o botão **Concluir** chama `setTaskDone` (a repetição cria a próxima, que herda o lembrete). Na tarefa, a linha "Lembrar" (só com data e hora) troca entre Não lembrar, Na hora, 10, 30 e 60 min; pôr hora pela primeira vez, ou capturar com hora, já liga "Na hora".
- **Regras de hábito por dia** (spec `docs/specs/2026-12-15-habits-improvements.md`, tudo em `domain/habits.ts`): `isHabitDueOn(habit, logs, dia)` é a regra de "conta hoje": igual a `isHabitScheduledOn`, mas um hábito "vezes por semana" sai do dia quando a meta da semana já foi batida antes dele (continua no dia em que foi feito). `habitsDueOn` (também exige `createdAt` até o dia) é usado pelo `dayPlan`, pela faixa da semana (`habitDayCounts`), por Hábitos e por Hoje. `sortHabitsForDay` ordena as listas do dia (pendentes, depois feitos; por lembrete e criação). `pickTopStreak` dá o card "Maior sequência". `habitDayStatus` dá o estado de cada dia no calendário do detalhe (`done`/`missed`/`off`/`open`/`future`) e `firstHabitDay` o limite da navegação por mês. `useHabits()` lê em ordem de `createdAt` (a chave é UUID: `toArray()` sairia embaralhado). Vibração curta ao marcar: `lib/haptics.ts` (`tapFeedback`), chamada nas páginas.
- **Hábito com quantidade** (spec `docs/specs/2026-12-15-habit-quantity.md`): `Habit.goal` + tabela `habitCounts`. **O `HabitLog` continua sendo "dia feito"**: `habitsRepo` mantém log ⇔ `count >= goal.amount` em `setHabitCount` (0 apaga a contagem) e `setHabitDone` (marcar sobe até a meta, desmarcar zera o dia; vale para o calendário e para o **Feito** da notificação). `updateHabit` com meta nova reconfere só a contagem de hoje. Sequência, taxa, faixa, mapa, Painel e lembretes não mudaram. Regras puras em `domain/habitGoal.ts` (`nextCountOnTap`: +1 até a meta, depois volta 1). As linhas montam o contador com `buildHabitRowModel` (`pages/habitRows.ts`, um log sem contagem vale a meta); o detalhe usa `HabitDayCounter`. Backup: `habitCounts` opcional no formato 2.
- **Hábito em projeto:** `Habit.projectId` opcional, escolhido no formulário do hábito; o detalhe do projeto lista os hábitos ativos e cria um novo com `/habitos/novo?projeto=<id>`.
- **Notas ricas:** o editor (`components/notes/NoteEditor.tsx` + `NoteToolbar.tsx`, estilos em `noteContent.css` só com variáveis de token) grava HTML com `format: "html"`. Uma nota em texto puro vira parágrafos ao ser aberta (`noteEditorHtml`) e passa a ser rica na primeira edição. Previews e busca usam `notePlainText` (`src/lib/noteText.ts`, DOMParser: nada é inserido na página). **Nunca** renderizar `note.content` com `dangerouslySetInnerHTML`; o HTML só entra pelo TipTap, que descarta o que não está no schema. Em testes, `src/test/setup.ts` dá ao jsdom os métodos de layout que o ProseMirror pede. Melhorias da aba (spec `docs/specs/2026-12-16-notes-improvements.md`): `updateNote` só muda o `updatedAt` quando o patch traz `title`, `content` ou `format` (fixar e trocar o projeto não contam como edição); `domain/notes.ts` (`groupNotesByRecency`) monta as seções da lista; `lib/noteText.ts` tem `noteCardText` (primeira linha vira título), `noteChecklistProgress`, `noteSnippet`/`highlightParts` (busca) e `normalizeLinkUrl` (só `http`, `https` e `mailto`; o formulário do link usa `noValidate`, senão o navegador recusa "exemplo.com"); `lib/share.ts` (`shareText`: compartilhamento do sistema ou cópia). `duplicateNote` recebe o texto atual da tela, não relê o banco. Nota nova vinda do projeto: `/notas/nova?projeto=<id>` (o editor guarda para onde voltar no primeiro render, porque criar a nota troca a URL). **Armadilha:** ao trocar o `id` de um `useLiveQuery`, ele devolve o resultado anterior até carregar o novo; o `NoteEditorPage` espera quando `note.id !== noteId`, senão o editor novo nasceria com a nota anterior e salvaria nela. Lixeira (spec `docs/specs/2026-12-18-notes-trash.md`): "Mover para a lixeira" grava `deletedAt` (`moveNoteToTrash`/`restoreNoteFromTrash`, sem mexer no `updatedAt`); `useNotes` já filtra as notas da lixeira, e `useTrashedNotes` lista só elas. `domain/noteTrash.ts` conta os 30 dias por dia local; `purgeExpiredNotes` roda ao abrir o app (`useNoteTrashPurge`) e em `/notas/lixeira`. `deleteNote` é o apagar de vez (nota vazia ao voltar, "Apagar de vez", "Esvaziar lixeira"). Checklist vira tarefa (spec `docs/specs/2026-12-18-checklist-task.md`): o item guarda `data-task-id` (`LinkedTaskItem`, `components/notes/noteTaskItem.ts`, que também desenha a pílula "+ Tarefa" e a tag como decorações) e a tarefa guarda `noteId`. `setTaskDone`/`undoTaskDone` marcam a linha na nota com `setLinkedItemChecked` (`lib/noteTaskLinks.ts`, sem DOM: o service worker também conclui tarefas), sem mexer no `updatedAt` da nota; marcar a linha na nota chama `setTaskDone`. Id de tarefa que não existe mais = linha comum.
- **Captura que entende texto, Planejar o dia e backup sem esquecer** (spec e plano em `docs/specs|plans/2026-12-16-daily-capture-plan-backup.md`):
  - **Captura:** `domain/captureParse.ts` (`parseCapture(text, today, projects)`) lê, só na aba Tarefa, data (hoje, amanhã, depois de amanhã, dia da semana com ou sem "-feira", "próxima sexta", "dia 20", "20/12[/2027]"; a próxima ocorrência, hoje incluído), hora ("15h", "15h30", "15:30", "às 15"; "as" sem acento nunca vira hora), `#projeto` (sem acento, caixa e espaços; prefixo único também) e `!` (prioridade alta). A preposição antes ("na", "às"…) sai junto; só o primeiro de cada conta; se o título ficaria vazio, nada é lido. `components/tasks/useCaptureFields.ts` junta o que o texto diz com os chips: um chip tocado vence o texto naquele campo, e **Ignorar** desliga a leitura até fechar. Os chips ficam em `QuickCaptureTaskOptions.tsx` (com a linha "Entendi: …").
  - **Planejar o dia:** `domain/dayPlanning.ts` (`planningCandidates`: atrasadas, de amanhã até +7 e todas as sem data, com ou sem projeto (a linha mostra o projeto), todas de topo e abertas; `freeSlots(now, eventosDeHoje, horasDasTarefas)`: de agora arredondado a 15 min até 22:00, tarefas com hora contam 30 min, só faixas de 30 min ou mais; `shouldOfferPlanning`, `planningSummary`). Tela `pages/PlanDay/PlanDayPage.tsx` (`/planejar`, sem abas): atrasadas já marcadas; uma hora escolhida para uma tarefa sai das opções das outras. `planTasksForDay(items, day)` / `undoPlanTasks` no `tasksRepo` (sem hora escolhida, a tarefa mantém a dela; o Desfazer não passa por cima de data ou hora mudadas depois). Aviso na faixa de Hoje (`pages/Today/TodayNotice.tsx` + `components/today/NoticeStrip.tsx`, um aviso por vez, a revisão da semana antes) uma vez por dia por aparelho: `localStorage` `foco_day_planned_v1` via `lib/dayPlanStore.ts`, fora do backup. Atalho no cabeçalho de Hoje, e a linha "Sem data · N tarefas" no fim de Hoje também abre `/planejar`.
  - **Backup sem esquecer:** `domain/backupReminder.ts` (`backupReminder(lastBackupAt, now)`: nunca fez backup aqui, ou o último há mais de 7 dias). O aviso fica só em Ajustes, na linha do backup, e some quando há um backup recente. `pages/exportBackup.ts` gera o arquivo de Ajustes.
- **Encaixar o dia** (spec `docs/specs/2026-12-18-fit-day.md`; sem `db.version` nova): `/planejar` agora escolhe tarefas (inclui as de hoje sem hora ou já encaixadas), a duração de cada uma (`PlanTaskRow` com `Stepper` de 15 min) e mostra a prévia do dia (`components/today/FitTimeline.tsx`) antes de salvar. Regras puras em `domain/fitDay.ts` (`fitDay`: primeiro lugar livre a partir de agora, 10 min de folga depois de cada coisa, até 22:00; `dayBusy`, `previewFit`, `fitStarts`, `fitCandidatesToday`, `isFittedToday`, `planRefit`). Só tarefa com `fitted === dueDate === hoje` é do foco; `updateTask` com data ou hora apaga `fitted`. `planTasksForDay` aceita `minutes`, `fitted` e `noTime`; `applyRefit`/`undoRefit` e `unfitTasks`/`restoreUnfitTasks` no `tasksRepo`. `useDayRefitSync` (no `RootLayout`) reencaixa quando uma encaixada passa do fim aberta e grava os movimentos em `localStorage` `foco_day_refit_v1` (`lib/dayRefitStore.ts`, com `useSyncExternalStore`; Desfazer pausa até encaixar de novo). Avisos em `TodayNotice` (agora recebe `events` e `now`): "não coube" e "Reorganizei seu dia" antes da revisão da semana; o `NoticeStrip` tem ação secundária opcional (botões embaixo do texto).
- **Revisão da semana** (spec `docs/specs/2026-12-17-week-review.md`; sem `db.version` nova): regras em `domain/weekReview.ts` (semana de segunda a domingo; `weekDoneTasks` pela data local de `doneAt`, de segunda até hoje; `leftBehindTasks` = atrasadas de Hoje; `nextWeekItems` = tarefas abertas de topo e prazos de projetos ativos da semana seguinte; `reviewChoicesFor`: Manter, Segunda, Sem data, Largar, e só Manter/Segunda em tarefa que repete; `shouldOfferWeekReview` só no domingo). Tela `pages/WeekReview/WeekReviewPage.tsx` (`/semana`, sem abas): resumo (feitas, foco da semana, para trás), Feitas (5 e "Ver todas"), Ficou para trás com chips, Semana que vem só leitura. `applyWeekReview(changes, segunda)` / `undoWeekReview` no `tasksRepo` (Largar apaga com subtarefas; o Desfazer não passa por cima de data mudada depois). Aviso na faixa de Hoje no domingo (`pages/Today/TodayNotice.tsx`, vem antes do Planejar o dia) uma vez por semana por aparelho: `localStorage` `foco_week_reviewed_v1` (a segunda da semana) via `lib/weekReviewStore.ts`, fora do backup. Botão "Revisão da semana" no cabeçalho do Painel.
- **Busca geral, atalhos e compartilhar** (spec `docs/specs/2026-12-17-search-shortcuts-share.md`; sem `db.version` nova): `domain/search.ts` (`foldText` sem acento e caixa, `searchTerms`, `buildSearchItems` com uma linha por tarefa (título + anotações; concluída com `rank` 1), nota (título do card + texto puro, calculados na página com `notePlainText`/`noteCardText`), projeto (nome + descrição; arquivado `rank` 1), evento guardado (título) e hábito (nome); `searchItems` exige todas as palavras e ordena título > `rank` > nome; `highlightMatches` e `matchSnippet` marcam e cortam respeitando acentos). Tela `pages/Search/SearchPage.tsx` (`/busca`, lupa no cabeçalho de Hoje; `?q=` guarda a busca na volta; 5 por grupo e "Ver mais"; linha `components/search/SearchResultRow.tsx`). Atalhos do ícone no `manifest.shortcuts` do `vite.config.ts`: `/?novo=tarefa` e `/?focar=1` lidos por `pages/Today/useTodayShortcuts.ts` (tira o parâmetro depois; Focar ajusta o foco que está rodando, senão `upNextFocusTarget(pickUpNext(...))`, senão foco livre "Foco") e `/notas/nova`; com parâmetro de atalho, Hoje pula a tela de boas-vindas. `manifest.share_target` (GET) abre `pages/Share/SharePage.tsx`: `domain/share.ts` (`parseSharedContent` acha o link no texto, título = título, primeira linha ou domínio; `sharedTaskNotes`, `sharedNoteHtml` com HTML escapado) e salva como tarefa sem data ou nota rica.
- **Mudar o dia de um hábito só desta vez** (spec `docs/specs/2026-12-18-habit-move-day.md`; sem `db.version` nova): regras em `domain/habitMoves.ts` (`isWeekdayHabitOn` é o dia efetivo e alimenta `isHabitScheduledOn`; `applyHabitMove`, `habitMoveSources`, `habitMoveTargets`, `checkHabitMove`, `planEventHabitMove`). Gravação em `data/repositories/habitMovesRepo.ts` (`moveHabitDay` leva o evento junto: um dia só muda de dia, série ganha `skipDates` e uma cópia com `habitMove.seriesId`; `saveEventMovingHabit` para a edição da data no formulário; `undoHabitMove` desfaz). Folha em `pages/HabitMove/HabitMoveSheet.tsx`, aberta pelo detalhe do hábito e por "Mover para outro dia" no detalhe do evento. Lembrete: o cron inclui o dia da semana recebido nos próximos 6 dias e o SW fica quieto em dia não efetivo.
- **Eventos que repetem e histórico de foco** (spec e plano em `docs/specs|plans/2026-12-16-repeating-events-focus-history.md`; db v5):
  - **Eventos que repetem:** o evento guardado é a série; os dias são calculados. `expandEvents(events, from, to)` (`domain/events.ts`) devolve cada dia como uma cópia com id `<série>~<dia>` e `seriesId`; `eventsOnDay`, `upcomingEvents`, `eventsInRange` e `layoutDayEvents` já expandem, então Hoje, Planejar o dia, Painel e Agenda enxergam os dias sem mudança. `occursOn` usa o mesmo `RepeatRule` das tarefas (mensal no dia 31 cai no último dia dos meses mais curtos). `findOccurrence(events, id)` acha o dia aberto na Agenda; links de edição usam `seriesIdOf(event)` (`/agenda/<série>`). Editar muda todos os dias (o formulário avisa); "Excluir só neste dia" grava em `skipDates` (`skipEventDay`/`unskipEventDay`), "Excluir todos os dias" apaga a série; os dois com Desfazer. Duplicar cria um evento avulso. Editar um dia só não existe. O `RepeatPicker` (tarefas) é reusado com `title="Repetir evento"`; `repeatFromForm` (`pages/eventFormHelpers.ts`) valida que o fim não vem antes do dia do evento. Ações do evento aberto em `pages/Calendar/selectedEventActions.ts`. **Armadilha:** o React Compiler desiste do `CalendarPage` se uma função importada receber `selectedEvent` durante o render (use `selectedEvent.repeat`) ou se as ações forem montadas numa função no corpo do componente; chame-as dentro dos handlers.
  - **Histórico de foco:** `lib/focusStore.ts` avisa `onFocusEnd(listener)` quando uma sessão termina de vez: Encerrar, começar outra por cima, "+5" depois de acabar (a parte acabada é salva e o resto ganha id novo) e sessão velha descartada em `readFocusSession`. `data/hooks/useFocusHistory.ts` (no `RootLayout`) liga isso a `recordFocusSession` (`data/repositories/focusRepo.ts`): só 1 minuto ou mais (`focusedMinutes`, sem pausas, até a duração), com o projeto da tarefa; `put` pelo id da sessão, então salvar de novo substitui. Painel → cartão "Foco" (`components/dashboard/FocusHistoryCard.tsx` + `pages/Dashboard/focusHistoryModel.ts`): `focusWeek` (`domain/focusHistory.ts`) soma segunda a domingo pelo dia local do início e mostra os 3 projetos com mais foco, o resto em "Sem projeto". Lido com `useFocusRecordsSince(início da semana)`.
  - **Backup:** `events` agora guarda `allDay` (antes se perdia ao restaurar), `repeat`, `repeatUntil` e `skipDates`; `focusSessions` é seção opcional (backups antigos importam com `[]`) e fica fora do resumo.
- **foco → Obsidian** (spec e plano `docs/specs|plans/2026-12-19-obsidian-vault.md`; db v8): o navegador escreve no repositório do vault pela API de conteúdo do GitHub (`lib/githubVault.ts`: `checkRepo`, `getFile`, `putFile`, `VaultError` com `kind`). A chave _fine-grained_ fica só no aparelho, em `localStorage` `foco_vault_v1` (`lib/vaultStore.ts`, `useVaultSettings`), fora do backup. Regras puras em `domain/vaultExport.ts` (nomes, frontmatter, bloco `%% foco:início %%`…`%% foco:fim %%` do Journal, `changeSummary`, `needsAutoSend`, `vaultNoteStatus`); HTML → Markdown em `lib/vaultMarkdown.ts` (usa `DOMParser`). Envio em `data/vaultSync.ts` (`syncVault`, `sendVaultUpdate`, `refreshVaultLink`) com a tabela `vaultLinks` (`vaultLinksRepo`, seção opcional do backup). `useVaultSync` no `RootLayout` envia 4 s depois da última mudança (notas, tarefas, hábitos, foco), ao abrir, no `online` e ao voltar ao app; sem internet tenta de novo de 30 s a 15 min. Nota com `#private` nunca vai; só vai o que foi criado ou editado depois de ligar. O foco nunca apaga nem sobrescreve arquivo que mudou no vault: a ligação vira `detached` e a nota oferece "Enviar atualização" (`pages/NoteEditor/NoteVaultStatus.tsx`). Ajustes → Obsidian em `pages/Settings/ObsidianSection.tsx`.
- **Boas-vindas:** na primeira abertura (banco vazio e `foco_welcome_seen_v1` ausente no `localStorage`), Hoje mostra `components/onboarding/Welcome.tsx` no lugar do painel: "Começar", "Explorar com dados de exemplo" (seed) ou "Tenho um backup" (vai para Ajustes). Some para sempre no aparelho depois de qualquer escolha. Em testes com banco vazio, chame `markWelcomeSeen()` se não for o caso testado.
- **Sessão de foco** (spec em `docs/specs/2026-12-15-focus-sessions.md`): regras puras em `domain/focus.ts` (tempo sempre de timestamps: `remainingMs` = duração − (agora − início − pausas); `parseFocusSession` valida à mão). A sessão ativa fica no `localStorage` (`foco_focus_v1`, uma por aparelho) e a última duração em `foco_focus_last_minutes_v1`, via `lib/focusStore.ts` (`useFocusSession()` com `useSyncExternalStore` + evento `storage` entre abas; `focusActions`). A sessão **ativa** não entra no banco nem no backup; quando ela termina, vai para o histórico (`focusSessions`, ver "Eventos que repetem e histórico de foco"). Valor inválido ou concluído há > 12 h é descartado. Se o `localStorage` recusar a gravação (modo privado, cota), o valor fica em memória só nesta página até recarregar, e enquanto isso ela não enxerga as outras abas. `useTicker(active)` (1 s, só visível) dá o relógio. Hoje → `pages/Today/UpNextSection.tsx` escolhe o item com `pickUpNext` (`domain/upNext.ts`) e liga o `UpNextCard`. **Painel único:** `app/FocusLauncherProvider.tsx` (no `RootLayout`) tem o único `FocusSheet`; telas chamam `useFocusLauncher()` (`app/focusLauncherContext.ts`: `startFocus({ title, taskId | eventId, eventEnd })`, `adjustFocus()`, `sheetOpen`). O modo (começar, atualizar, substituir) sai de `focusSheetMode` (`domain/focusLaunch.ts`), recalculado a cada render com a sessão ao vivo; sessão concluída do mesmo item começa uma nova. O detalhe da tarefa tem `TaskFocusButton` ("Focar" / "Ajustar foco"). **Pílula:** `components/focus/FocusPill.tsx` (link para Hoje), ligada por `app/FocusPillSlot.tsx` em toda tela menos `/`; o `RootLayout` dá espaço a ela no `main` nas telas sem abas (o toast fica no topo).
- **Bloco rápido na Agenda:** "Novo evento" em Hoje abre `QuickBlockSheet` (`components/calendar/`), com a linha do tempo arrastável `BlockTimeline`. Regras em `domain/blocks.ts` (minutos do dia, passo 15, janela de 4 h dentro de `[0, 1440]`; `busySlots` converte eventos em faixas para os componentes; um bloco que termina às 24:00 grava o fim como 23:59, para o evento continuar no mesmo dia e editável). "Mais opções" leva ao formulário completo com o título e o bloco (`eventDraftSearch`/`parseEventDraft` em `pages/eventFormHelpers.ts`; parâmetros inválidos caem no padrão). `slotSelection(minute)` (toque na grade) e `newBlockSelection(day, today, now)` ("Novo evento": depois de agora em hoje, 09:00 em outro dia) também ficam em `domain/blocks.ts`.
- **Melhorias da Agenda** (spec `docs/specs/2026-12-16-agenda-improvements.md`): `/agenda` tem altura da tela (`h-dvh` no `RootLayout` só nessa rota, `min-h-0` na cadeia) e só a grade rola; `setSearchParams(..., { replace: true })` em toda troca de dia/vista (o voltar sai da Agenda). A grade só rola sozinha quando `scrollKey` muda. Tarefas na grade: `domain/calendarTasks.ts` (`timedTasksOn`, `untimedTasksOn`: só tarefas de topo do dia, abertas ou feitas; horário inválido conta como sem hora; `layoutDayWithTasks` põe as tarefas com hora como blocos de 30 min nas mesmas colunas dos eventos). `TimeGrid` recebe `tasks` e `allDay` prontos (`components/calendar/CalendarTaskItems.tsx`: `TaskBlock`, `AllDayChip`); concluir pela grade usa `pages/useTaskToggleWithUndo.ts` (toast + Desfazer, mesma regra de Hoje; também no detalhe do projeto). Duplicar evento: `shiftEventDays(event, days)` em `domain/events.ts` mantém o horário local.
- **Arraste e transições:** `lib/usePointerDrag.ts` (Pointer Events + captura; `dx`/`dy` desde o toque, `velocityY` dos últimos 100 ms, 0 abaixo de 16 ms), `lib/dragMath.ts` (`angleFromCenter`, `dialMinutes`/`dialRawMinutes`: não pula ao cruzar o topo nem ao passar de 5 ou 120, porque o dial guarda a posição sem limite e só limita o valor emitido) e `lib/viewTransition.ts` (`runViewTransition`, cai para troca direta sem a API ou com movimento reduzido).
- **Tema (claro/escuro):** preferência por aparelho em `localStorage` (`foco_theme_v1`: `"system"` | `"light"` | `"dark"`), gerenciada por `src/lib/theme.ts` (`useTheme()`, `initTheme()`) com script inline anti-FOUC no `index.html` e overrides de tokens/sombras em `:root.dark` no `src/styles/theme.css`. Seletor inline com `SegmentedControl` (`Sistema` / `Claro` / `Escuro`) em Ajustes → Aparência (`pages/Settings/AppearanceSection.tsx`).

## PWA

Manifest: nome "Foco", `theme_color #5E6AD2`, `background_color #F7F8FA`, `display standalone`, `lang pt-BR`, orientação retrato. Ícones placeholder em `public/icons/` (192, 512, maskable 512, apple-touch 180, favicon.svg) — trocar pelos definitivos mantendo os nomes.

Service worker próprio (`strategies: "injectManifest"`, `src/sw/sw.ts`): faz o mesmo precache e fallback de navegação do worker gerado de antes, mais `push` e `notificationclick`. Código do worker não pode usar DOM (lib `WebWorker`); por isso `src/sw` fica fora do `tsconfig.app.json`.

## CI e deploy

- **CI:** `.github/workflows/ci.yml` roda typecheck, lint, test e build (Node 24) em todo push na `main` e em todo pull request. Push só numa branch não dispara o CI: abra um PR.
- **Deploy:** Vercel (projeto `foco`), ligada ao repositório do GitHub. Produção: https://foco-ten-delta.vercel.app. Push na `main` publica em produção; outras branches geram preview. Configuração em `vercel.json`: fallback de SPA para `index.html`, `sw.js` e `manifest.webmanifest` sem cache (para o PWA instalado receber atualização) e `assets/` com cache longo (nomes com hash).
- **Funções:** `api/*.ts` viram funções Node da Vercel; `api/_lib` não é publicado. Imports relativos em `api/` terminam em `.js` (o pacote é ESM e a Vercel não junta os arquivos). O consumidor da fila é declarado em `vercel.json` (`experimentalTriggers`, tópico `habit-reminders`).
- **Variáveis de ambiente** (Production e Preview): `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (sensível), `VAPID_SUBJECT`. Gerar um par novo: `npx web-push generate-vapid-keys`. Trocar as chaves invalida as inscrições: cada aparelho precisa desligar e ligar as notificações.

## Design (resumo do DESIGN.md)

- Fundo `bg`, seções `surface-tint`, cards `surface` (passados em `surface-dim`), TabBar translúcida (`surface-glass` + `backdrop-blur-md`). Profundidade por tom com `shadow-hairline` sutil em cards/linhas/segmentos, `shadow-fab` no FAB e `shadow-float` em bottom sheets.
- Texto `primary` / `secondary`. Destaque principal: `accent` (seleção, ação, progresso `< 100%`). Sistema de cores (spec `docs/specs/2026-12-16-color-system.md`): indigo também nos checks marcados, no **hoje** (número em `text-accent-text font-semibold`, sem fundo; pílula só para seleção) e no **agora** (linha, ponto e hora em `accent-text`). `positive` **só** a 100% (anel/barra fechados, projeto entregue na linha do tempo), `milestone` **só** no pontinho de prazo, `urgent-*` **só** para urgência, `danger*` **só** para exclusão. Sem gradiente, listras, `bg-primary` de destaque, pílulas coloridas de % ou legendas de bolinhas (o ESLint barra as classes).
- Geist. Raios: seção 16, card 12, tag 6, chips pill.
- Movimento: 150–250 ms em tudo, exceto os 4 momentos marcantes (concluir tarefa e fechar o dia, meta de hábito, cascata do Painel, troca de abas), que vão até 420 ms com impulso e ficam só em `src/styles/moments.css`. Tudo parado com movimento reduzido. Classes que reiniciam a cada toque usam dois nomes alternados (`moment-tap`/`moment-tap-alt`). Nada de `transform` em quem tem filho `fixed` (FAB, pílula): a entrada das abas usa `left`. Folhas, diálogos e a pílula saem pelo mesmo caminho com `useExitTransition` (`lib/useExitTransition.ts`), e as telas de detalhe entram e voltam com `src/app/pageMove.ts` (DESIGN.md §5, revisão de 2026-12-18).
- Alvos de toque ≥ 44px. Contraste AA.
- Na dúvida, o `DESIGN.md` vence.

## Divisão de trabalho entre agentes

- **Antigravity:** importar telas do Stitch, transformar em componentes de `components/` e `pages/` com dados de `src/mocks`, ajustes visuais e responsividade. Instruções em `docs/ui-handoff.md`.
- **Claude Code:** setup, tokens, `data/`, `domain/`, ligar telas aos dados, testes, PWA, backup, deploy e revisão.
- Cada agente trabalha em **sua própria branch**. Nunca os dois nos mesmos arquivos ao mesmo tempo.
- **Regra de negócio nunca nasce na UI.** Se uma tela precisa de um cálculo que ainda não existe em `domain/` (sequência, progresso, recorrência), o agente de UI usa um valor fixo dos mocks ou uma função provisória marcada `// TODO(domain): <o que falta>`, e registra no `HANDOFF.md`. O Claude Code implementa em `domain/` com teste. Na primeira rodada de telas, a sequência de hábitos foi escrita em `pages/` sem teste e ignorava a agenda do hábito.
- **Nunca dois agentes na mesma pasta ao mesmo tempo.** Trocar de branch muda os arquivos de quem está trabalhando ali. Se o outro agente está ativo na pasta do projeto, use outra cópia: `git worktree add ../foco-<tarefa> <branch>`. O contexto compartilhado fica **no repositório** (este arquivo, `HANDOFF.md`, `docs/`), nunca só na memória de uma ferramenta.

### Início de sessão (todo agente)

1. Ler `AGENTS.md`, `DESIGN.md` e `HANDOFF.md`.
2. Rodar `git status`, `git branch --show-current` e `git log --oneline -10` para ver o que o outro agente deixou, inclusive trabalho sem commit.
3. Se houver trabalho sem commit que não é seu, **pare e pergunte**. Não faça stash, não descarte e não misture com o seu.

### Handoff (`HANDOFF.md`)

Arquivo curto em que um agente passa o contexto para o outro. Reescreva as seções em vez de acumular histórico, que já está no `git log`. Atualize quando:

1. eu pedir ("atualiza o handoff");
2. a sessão estiver para acabar por falta de contexto (faça antes de parar);
3. o trabalho for entregue para o outro agente (ex.: fim das telas no `feat/ui-screens`).

Commit: `docs: update handoff`.

## Fluxo de trabalho

- Repositório: `https://github.com/FassinaRafael/foco`, branch principal `main`.
- Branches: `feat/<area>-<descricao>`, `fix/...`, `chore/...`, `docs/...`.
- Commits no padrão Conventional Commits, em português ou inglês (consistente dentro do commit).
- No dia a dia, `npm run test:changed` roda só os testes ligados aos arquivos alterados e ainda sem commit (mudar `package.json` ou a config do Vite faz rodar todos).
- Antes de dizer que terminou ou de abrir/atualizar um PR: `npm run typecheck`, `npm run lint`, `npm run test` (suíte completa) e `npm run build` passando. O CI sempre roda a suíte completa.
- Ao fim de cada tarefa, resumir: o que mudou, arquivos principais, decisões tomadas e o que ficou pendente.
- Line endings: LF (`.gitattributes`). Formatação: `.prettierrc` do projeto (aspas duplas, largura 100).

### Como uma feature é feita

1. **Design curto antes de codar** (features médias ou grandes): `docs/specs/AAAA-MM-DD-<feature>.md` com objetivo, telas e estados, regras e o que fica fora. Depois, `docs/plans/AAAA-MM-DD-<feature>.md` com os passos em ordem, cada um testável.
2. **Fatias pequenas e verticais.** Na ordem: regra pura em `domain/` com teste, depois repositório e hook, depois a tela. Um commit por passo. Nada de commit gigante com tudo de uma vez.
3. **Revisão ao fim de cada feature**, não acumulada. As correções da revisão viram commits próprios (`fix: address review of <feature>`).
4. **Documentar na mesma entrega.** Convenção ou armadilha nova vai para este arquivo, e regra visual vai para o `DESIGN.md`.
5. **Validar no celular** o que só aparece lá (PWA instalado, teclado, safe area, virada do dia com o app aberto) e anotar no `HANDOFF.md` o que ficou sem validar.

### Armadilhas conhecidas (aprendidas no medflow)

- **Datas:** use date keys locais (`"2026-12-14"`) geradas por helpers de `src/lib/dates.ts`. **Nunca** `toISOString().slice(0, 10)`, porque à noite no UTC−3 isso cai no dia seguinte. Funções de `domain/` recebem `today`/`now` por parâmetro, nunca chamam `new Date()` por dentro.
- **App aberto na virada do dia:** o que depende de "hoje" precisa reagir à meia-noite e à volta do app para o primeiro plano. Hook único `useNow()`, que atualiza a cada minuto e no `visibilitychange`.
- **Arquivos grandes:** componente ou página com mais de ~300 linhas, ou módulo com mais de ~500, deve ser dividido **antes** de crescer mais. No medflow, `App.tsx` chegou a 2.100 linhas por concentrar dados, estado e navegação. Aqui cada página busca os próprios dados pelos hooks de `data/hooks`.
- **Campo novo persistido:** tipo em `types.ts` → nova `db.version(n)` → repositório → schema em `src/lib/backup.ts` (campo `.optional()`, para backups antigos continuarem válidos; mudança incompatível = subir `BACKUP_FORMAT_VERSION`) → testes. Esquecer o backup faz o dado sumir no restore.
- **Imports em `api/`:** a Vercel roda Node ESM puro; o Vitest e o `tsc` aceitam formas que quebram lá (ex.: `import webpush from "web-push"` — o pacote 4.x não tem default, mas o `@types` diz que tem). O teste `api/_lib/handlers.test.ts` confere cada import com um processo Node de verdade; antes de mexer nos imports, rode-o.
- **Arraste em testes:** o jsdom não tem `PointerEvent` nem captura de ponteiro; `src/test/setup.ts` cria um stub (`class extends MouseEvent` com `pointerId`) e `setPointerCapture`/`releasePointerCapture` vazios. Para arrastar num teste, mocke `getBoundingClientRect` do elemento medido. Atualizações de estado vindas de fora do React (ex.: `focusActions`) num `renderHook` precisam de `act()`.
- **Exclusões:** toda exclusão feita pelo usuário tem desfazer (snapshot + restore). Desfazer adicionado depois exige refazer todas as telas. Padrão: o repositório devolve o snapshot ao excluir, e a página chama `useToast()` (`src/app/toastContext.ts`) com "Desfazer" → restore. O toast mora no `RootLayout` (`ToastProvider`), aparece embaixo, acima das abas e do FAB (no topo só com uma folha aberta), tem X para fechar e uma linha que mostra quanto tempo falta, e continua visível depois de navegar para fora da tela que excluiu. Botões que apagam dados usam `Button variant="danger-text"` (e `"danger"` na confirmação final).

### Branches e merge

- Uma branch por feature, a partir da `main` atualizada. Quando a branch entrar na `main`, apague-a (local e remota). Branch esquecida vira confusão sobre o que está em produção.
- Antes do merge, traga a `main` para a branch e rode os checks de novo. O merge na `main` só acontece quando eu pedir.

### Commit e push automáticos

Qualquer agente **pode fazer commit e push sem pedir**, desde que, antes de cada push, os dois portões abaixo tenham passado.

**1. Checks: todos verdes, sem exceção**

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Teste quebrado ou pulado (`.skip`, `.only`) não pode ser contornado. Se algo falhar, corrija e rode tudo de novo. Se não conseguir corrigir, não faça commit e reporte o erro.

**2. Revisão completa do diff (`git diff` contra a base da branch)**

- **Corretude:** bugs, casos de borda (lista vazia, item não encontrado, datas), tipos frouxos (`any`, `as` sem motivo, `!` desnecessário).
- **Regras deste arquivo:** arquitetura (componentes burros, banco só via repositórios, `domain/` puro e testado), tokens em vez de cor ou medida solta, escopo de arquivos do agente.
- **Design:** segue o `DESIGN.md`. Acessibilidade: elemento semântico, `aria-label`, foco visível, alvo ≥ 44px, contraste AA.
- **Segurança e higiene:** sem `.env`, segredos, `dist/`, `console.log` de debug ou código comentado esquecido.
- **Testes:** função nova em `domain/` tem teste; bug corrigido ganha teste que o reproduz.

No Claude Code, use `/review` (ou o subagente `reviewer`). Tudo que a revisão apontar é corrigido antes do commit, e depois disso os checks rodam de novo.

**Limites**

- O push vai para a **branch de trabalho do agente**. Nunca há push direto, force push ou merge na `main` sem eu pedir.
- Não usar `--no-verify`, `git push --force` nem reescrever histórico já enviado.
- No resumo da tarefa, listar os commits feitos e o que a revisão encontrou e corrigiu.

## Definição de pronto

- Funciona no celular (390px) e no desktop.
- Segue o `DESIGN.md`.
- Sem erros de tipo, lint, testes ou build.
- Dados persistem após recarregar a página.
