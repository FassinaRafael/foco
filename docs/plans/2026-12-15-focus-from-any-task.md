# Focar a partir de qualquer tarefa — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** começar um foco no detalhe de qualquer tarefa e ver a sessão numa pílula em todas as telas menos Hoje.

**Architecture:** um provedor no `RootLayout` (`FocusLauncherProvider`) guarda o único `FocusSheet` e decide o modo (começar, atualizar, substituir) com uma função pura de `domain/`. Telas chamam `useFocusLauncher()`. A pílula (`components/focus/FocusPill.tsx`, burra) é ligada no `RootLayout` por um slot em `src/app/`.

**Tech Stack:** React 19, react-router 8, Tailwind v4 (tokens), Vitest + Testing Library.

**Spec:** `docs/specs/2026-12-15-focus-from-any-task.md`

## Global Constraints

- Uma sessão por aparelho; `domain/focus.ts` e as chaves do `localStorage` não mudam.
- Componentes em `src/components` não importam `src/data`, `src/lib/focusStore` é permitido só em `pages/` e `app/`.
- Só tokens (sem hex, sem cor arbitrária). Animação ≤ 250 ms, desligada com movimento reduzido.
- Textos exatos: "Focar", "Ajustar foco", "Começar foco", "Atualizar", "Substituir foco", "Substituir a sessão de {título}?", "Pausado", "Concluída".
- Pílula: link para `/`, `aria-label` completo ("Foco em andamento: Revisar PR, 24 minutos restantes. Abrir Hoje").
- Arquivos de página/componente ≤ ~300 linhas (`TaskEditor.tsx` já tem 292: o botão vai em arquivo próprio).

## Review Focus

- Sessão trocada em outra aba com o painel aberto: o modo e o rótulo são recalculados da sessão ao vivo; confirmar nunca usa uma sessão velha. (Task 2: modo calculado no render, teste de `focusSheetMode` com sessão nula.)
- "Ajustar" com a sessão já encerrada (apagada em outra aba): confirmar só fecha o painel. (Task 1: `focusSheetMode(null, null) === null`.)
- Sessão concluída da mesma tarefa: tocar em Focar começa uma nova, sem aviso de substituição. (Task 1.)
- Pílula sobre conteúdo/toast nas telas sem abas: o `main` e o toast sobem a altura da linha do FAB. (Task 4: teste do deslocamento do toast.)
- Hoje não mostra a pílula (o card já mostra). (Task 4.)

---

### Task 1: Regra do modo do painel

**Files:**

- Create: `src/domain/focusLaunch.ts`
- Test: `src/domain/focusLaunch.test.ts`

**Interfaces:**

- Produces:
  - `type FocusTarget = { title: string; taskId?: string; eventId?: string; eventEnd?: string }`
  - `type FocusSheetMode = "start" | "update" | "replace"`
  - `focusSheetMode(session: FocusSession | null, target: FocusTarget | null, now: Date): FocusSheetMode | null`

- [ ] **Step 1: Testes que falham** (`focusSheetMode`):
  - sem sessão + alvo → `"start"`;
  - sem sessão + `target` nulo → `null`;
  - sessão + `target` nulo → `"update"`;
  - sessão da tarefa `t1` em andamento + alvo `t1` → `"update"` (também pausada);
  - sessão da tarefa `t1` concluída + alvo `t1` → `"start"`;
  - sessão de `t1` + alvo `t2` → `"replace"`; sessão de evento `e1` + alvo tarefa `t1` → `"replace"`;
  - sessão sem `taskId`/`eventId` + alvo sem ids → `"replace"` (ids indefinidos nunca casam).
- [ ] **Step 2:** `npx vitest run src/domain/focusLaunch.test.ts` → FAIL (módulo inexistente).
- [ ] **Step 3:** implementar com `focusStatus` de `domain/focus.ts` para o caso concluído.
- [ ] **Step 4:** mesmo comando → PASS.
- [ ] **Step 5:** commit `feat(focus): add focus sheet mode rule`.

### Task 2: Provedor do painel e migração do card de Hoje

**Files:**

- Create: `src/app/focusLauncherContext.ts`, `src/app/FocusLauncherProvider.tsx`
- Modify: `src/components/focus/FocusSheet.tsx` (`confirmLabel` ganha `"Substituir foco"`), `src/app/RootLayout.tsx` (envolve tudo no provedor), `src/pages/Today/UpNextSection.tsx`
- Test: `src/pages/pages.test.tsx` (os testes "Hoje focus session" existentes continuam verdes; novo teste abaixo)

**Interfaces:**

- Consumes: Task 1.
- Produces: `useFocusLauncher(): { startFocus(target: FocusTarget): void; adjustFocus(): void; sheetOpen: boolean }` (lança erro fora do provedor).

Comportamento do provedor:

- Estado: `target: FocusTarget | null`, `open`, `minutes`. `startFocus` guarda o alvo e abre com `session.durationMinutes` se o modo for `"update"`, senão `initialFocusMinutes({ now, eventEnd, lastMinutes: readLastFocusMinutes() })`. `adjustFocus` usa `target = null` e a duração da sessão.
- O modo é recalculado a cada render com a sessão ao vivo (`useFocusSession()`) e `new Date()`. Rótulo: start → "Começar foco", update → "Atualizar", replace → "Substituir foco" + `replacingTitle = session.title`. Título do painel: `target?.title ?? session?.title ?? ""`.
- Confirmar (dentro de `runViewTransition`): update → `focusActions.setDuration`; start/replace → `focusActions.start({ title, taskId, eventId, durationMinutes })` (start sobrescreve a anterior); `null` → só fecha.
- Abrir/fechar com `runViewTransition`, como hoje.
- `UpNextSection` perde o `FocusSheet`, `sheetOpen` e `sheetMinutes`: `focusNext` chama `startFocus({ title, taskId | eventId, eventEnd })` (eventEnd só para evento em andamento), `onOpen` chama `adjustFocus()`, `clockTransitionName = sheetOpen ? undefined : "focus-clock"` com o `sheetOpen` do hook.

- [ ] **Step 1:** refatoração sem comportamento novo: o portão é a suíte de foco de Hoje que já existe (o comportamento novo é testado na Task 3).
- [ ] **Step 2:** extrair para o provedor; `npx vitest run src/pages/pages.test.tsx` → todos os testes de foco de Hoje PASS.
- [ ] **Step 3:** `npm run typecheck` e `npm run lint` → sem erros.
- [ ] **Step 4:** commit `refactor(focus): move focus sheet into a layout provider`.

### Task 3: Botão Focar no detalhe da tarefa

**Files:**

- Create: `src/pages/TaskDetail/TaskFocusButton.tsx`
- Modify: `src/pages/TaskDetail/TaskEditor.tsx` (renderiza `<TaskFocusButton task={task} />` logo após o card do título)
- Test: `src/pages/pages.test.tsx` (novo `describe("Task detail focus")`)

**Interfaces:**

- Consumes: `useFocusLauncher`, `focusSheetMode`, `useFocusSession`.
- Produces: `TaskFocusButton({ task }: { task: Task })` — `null` se `task.done`; senão `Button variant="secondary" fullWidth icon={Play}` com "Ajustar foco" quando `focusSheetMode(session, { title, taskId }, new Date()) === "update"`, senão "Focar". Clique → `startFocus({ title: task.title, taskId: task.id })`.

- [ ] **Step 1: Testes que falham:**
  - `/tarefas/<id>`: tocar "Focar" abre o painel com o slider em 25 e "Começar foco"; confirmar grava a sessão (`readFocusSession()?.taskId === id`) e o botão vira "Ajustar foco".
  - "Ajustar foco" abre com "Atualizar" e a duração atual (ex.: sessão de 40 → slider 40).
  - com sessão de outra tarefa ("Ler artigo"): o painel mostra "Substituir a sessão de Ler artigo?" e "Substituir foco"; confirmar troca o título da sessão.
  - tarefa concluída: sem botão "Focar".
- [ ] **Step 2:** `npx vitest run src/pages/pages.test.tsx -t "Task detail focus"` → FAIL (botão não existe).
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** mesmo comando → PASS.
- [ ] **Step 5:** commit `feat(focus): start focus from task detail`.

### Task 4: Pílula de foco

**Files:**

- Create: `src/components/focus/FocusPill.tsx`, `src/components/focus/FocusPill.test.tsx`, `src/app/FocusPillSlot.tsx`
- Modify: `src/app/RootLayout.tsx`, `src/app/ToastProvider.tsx`, `src/components/ui/Toast.tsx`
- Test: `src/pages/pages.test.tsx` (novo `describe("Focus pill")`)

**Interfaces:**

- Produces:
  - `FocusPill({ status, title, clock, minutesLeft, to, aboveTabBar }: { status: FocusStatus; title: string; clock?: string; minutesLeft?: number; to: string; aboveTabBar: boolean })` — dumb; usa `Link` do react-router.
  - `FocusPillSlot({ aboveTabBar }: { aboveTabBar: boolean })` — lê a sessão, tique com `useTicker(status === "running")` (mesmo padrão de `UpNextSection`), `formatFocusClock(remainingMs)`.
  - `Toast`/`ToastProvider` ganham `aboveFocusPill?: boolean` (só importa sem tab bar): `bottom-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter)*2+var(--spacing-fab))]`.

Visual e posição:

- Linha fixa `z-20`, altura `h-fab`, `flex items-center`, mesma largura do app (`inset-x-0 mx-auto max-w-app px-gutter`, `pointer-events-none`; a pílula `pointer-events-auto`). Com abas: `bottom` igual ao do FAB e `pr` extra de `fab + gutter` para não cobrir o FAB. Sem abas: `bottom-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter))]`.
- Pílula: `inline-flex max-w-full items-center gap-2 h-touch px-4 rounded-pill bg-surface shadow-float text-label text-primary animate-toast-in`; ícone lucide `Play`/`Pause`/`Check` 16; relógio `tabular-nums`; título `truncate`.
- Texto: running "{clock} · {title}"; paused "Pausado · {clock} · {title}"; finished "Concluída · {title}".
- `aria-label`: running "Foco em andamento: {title}, {n} minutos restantes. Abrir Hoje" (`n = Math.ceil(ms/60000)`, "1 minuto restante" no singular); paused "Foco pausado: {title}, {n} minutos restantes. Abrir Hoje"; finished "Foco concluído: {title}. Abrir Hoje".
- `RootLayout`: `showPill = session !== null && pathname !== "/"`. Sem abas e com pílula, o `main` soma `+var(--spacing-fab)` ao `pb`. `ToastProvider aboveFocusPill={showPill && !showTabBar}`.

- [ ] **Step 1: Testes que falham:**
  - `FocusPill.test.tsx`: os três textos e os três `aria-label` (incluindo singular), link com `href="/"`.
  - `pages.test.tsx` "Focus pill": com sessão gravada, `/tarefas/<id>` mostra o link "Foco em andamento: Revisar PR, 25 minutos restantes. Abrir Hoje"; `/` não mostra; clicar leva a Hoje (card "Foco" visível); após `advanceTo(1)` mostra "24:00"; pausada mostra "Pausado"; sem sessão não há pílula.
  - `ToastProvider.test.tsx`: com `aboveFocusPill` o `role="status"` tem a classe com `var(--spacing-fab)`.
- [ ] **Step 2:** `npx vitest run src/components/focus/FocusPill.test.tsx src/app/ToastProvider.test.tsx` e `-t "Focus pill"` → FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** mesmos comandos → PASS; `npm run lint` sem erros (a pílula não importa `src/data`).
- [ ] **Step 5:** commit `feat(focus): show focus pill outside today`.

### Task 5: Documentação

**Files:**

- Modify: `AGENTS.md` (item "Sessão de foco": provedor, `useFocusLauncher`, `focusSheetMode`, pílula), `DESIGN.md` (pílula: posição, visual), `HANDOFF.md` (em andamento + validar no celular: pílula com safe area e FAB).

- [ ] **Step 1:** editar os três arquivos.
- [ ] **Step 2:** `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` → todos verdes.
- [ ] **Step 3:** commit `docs: document focus from any task`.
