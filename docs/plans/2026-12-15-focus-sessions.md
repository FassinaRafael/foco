# Plano: sessões de foco, blocos arrastáveis e microinterações

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use `superpowers:executing-plans` (ou `superpowers:subagent-driven-development`) para executar tarefa por tarefa. Marque os passos (`- [ ]`) conforme avança.

**Objetivo:** sessão de foco com timer vivo em Hoje, duração escolhida arrastando um anel, criação de evento arrastando um bloco numa mini linha do tempo e microinterações (progresso, check, sheet arrastável, transição sheet → card).

**Arquitetura:** a regra pura fica em `domain/` (`focus.ts`, `upNext.ts`, `blocks.ts`), com teste. A geometria de arraste fica em `lib/dragMath.ts`, a sessão ativa no `localStorage` (`lib/focusStore.ts`, como o tema) e os componentes burros em `components/focus/` e `components/calendar/`. `pages/Today/` conecta tudo. Sem dependências novas: Pointer Events, CSS e View Transitions API.

**Stack:** React 19, TypeScript strict, Tailwind 4 (tokens), Dexie (só eventos/tarefas existentes), Vitest + Testing Library + jsdom.

**Spec:** `docs/specs/2026-12-15-focus-sessions.md`. Leia antes, junto com `AGENTS.md` e `DESIGN.md`.

**Quem executa:** esta feature é toda do **Claude Code**, telas incluídas (decisão do Rafael). Confira no `HANDOFF.md` e no `git status` se o Antigravity não está na mesma pasta; se estiver, use `git worktree add ../foco-focus feat/focus-sessions`.

**Branch:** `feat/focus-sessions`, criada a partir de `origin/docs/focus-sessions-plan` (a `main` de 2026-12-15 + esta spec e este plano), para o PR levar os documentos junto. Um commit por tarefa (ou por passo, quando fizer sentido). Push só na branch, depois dos dois portões do `AGENTS.md`.

## Restrições globais

- Interface em pt-BR; código em inglês. Formatação pelo `.prettierrc`.
- Nenhuma dependência nova. Nada de `framer-motion` nem de lib de drag.
- Cores e medidas só por token. Nada de hex, `rgb()` ou valor arbitrário nos componentes e páginas. Se faltar token, crie em `theme.css` (respeitando a lista de nomes proibidos).
- `components/` não importa `data/`, `mocks/` nem `dexie`. Pode importar `lib/` e `domain/`.
- Funções de `domain/` recebem `now`/`today` por parâmetro e nunca chamam `new Date()`.
- Chaves do `localStorage`: `foco_focus_v1` (sessão) e `foco_focus_last_minutes_v1` (última duração).
- Duração do foco: 5–120 min, passo 5, padrão 25. Bloco: passo 15 min, 15 min–4 h, janela de 4 h dentro do dia `[0, 1440]` minutos.
- Animações: 150–250 ms, `ease-out`. Tudo desligado com `prefers-reduced-motion: reduce`.
- Alvo de toque ≥ 44px (`size-touch`). Todo arraste tem equivalente por teclado.
- Arquivo de componente ou página com mais de ~300 linhas deve ser dividido. `TodayPage.tsx` já tem 333, por isso a Tarefa 1 o divide antes de crescer.

## Foco da revisão

Situações que a spec implica e que nenhum caminho feliz exercita, das mais prováveis para as menos. Cada uma ganhou um teste na tarefa dona:

1. **Arrastar o anel passando pelo topo** (de 55 para "0"): a duração deve virar 60 e depois 65, nunca pular para 5. Teste na Tarefa 3.
2. **Recarregar a página ou voltar do segundo plano no meio do foco:** o tempo restante deve sair do relógio, sem reiniciar nem congelar. Teste na Tarefa 5.
3. **Abrir "Novo bloco" às 22:40:** a janela e o bloco não podem passar de 24:00, e a seta `›` fica desabilitada. Teste na Tarefa 4.
4. **`localStorage` corrompido ou de versão antiga** (`"{"`, `{"title":1}`): o app abre normalmente, sem sessão. Teste na Tarefa 2.
5. **Duas abas abertas** (PWA e navegador): pausar numa reflete na outra pelo evento `storage`. Teste na Tarefa 5.

Só no aparelho (anotar no `HANDOFF.md`): arrastar o anel e o bloco não pode rolar a página (`touch-action: none` só ali); a View Transition no Chrome Android; a vibração no fim.

---

### Tarefa 1: dividir a `TodayPage` (refatoração sem mudança de comportamento)

**Arquivos:**

- Criar: `src/pages/Today/ProgressCard.tsx`, `src/pages/Today/buildTimeline.ts`, `src/pages/Today/buildTimeline.test.ts`
- Modificar: `src/pages/Today/TodayPage.tsx`

**Interfaces:**

- Produz: `buildTodayTimeline(events: CalendarEvent[], now: Date): AgendaItem[]` (o laço atual que insere a linha de agora e os rótulos), `ProgressCard` com props `{ progress: Progress; subtitle: string; taskDone: number; taskTotal: number; habitDone: number; habitTotal: number }`.

- [ ] Escrever `buildTimeline.test.ts`: `"inserts the now line before the first future event"`, `"puts the now line last when every event is past"`, `"gives the countdown only to the first future event"`, `"returns [] with no events"`. Use eventos do seed com `now = new Date("2026-12-14T10:30:00-03:00")`.
- [ ] Rodar `npx vitest run src/pages/Today/buildTimeline.test.ts`. Deve falhar (módulo não existe).
- [ ] Mover o laço para `buildTodayTimeline` e o JSX do card para `ProgressCard`, sem mudar classes nem textos.
- [ ] Rodar `npx vitest run src/pages`. Os testes novos e o `pages.test.tsx` passam sem alteração. `TodayPage.tsx` fica abaixo de 220 linhas.
- [ ] Commit: `refactor(today): extract progress card and timeline builder`.

### Tarefa 2: `domain/focus.ts` (regras da sessão)

**Arquivos:**

- Criar: `src/domain/focus.ts`, `src/domain/focus.test.ts`

**Interfaces (produz):**

```ts
export interface FocusSession {
  id: string;
  title: string;
  taskId?: string;
  eventId?: string;
  startedAt: string; // ISO
  durationMinutes: number;
  pausedAt?: string; // ISO, presente = pausada
  pausedMs: number;
}
export type FocusStatus = "running" | "paused" | "finished";
export const FOCUS_MIN = 5,
  FOCUS_MAX = 120,
  FOCUS_STEP = 5,
  FOCUS_DEFAULT = 25;
export function clampFocusMinutes(minutes: number): number; // arredonda ao passo e limita
export function createFocusSession(
  input: { title: string; taskId?: string; eventId?: string; durationMinutes: number },
  now: Date,
  id: string,
): FocusSession;
export function elapsedMs(session: FocusSession, now: Date): number;
export function remainingMs(session: FocusSession, now: Date): number; // >= 0
export function focusStatus(session: FocusSession, now: Date): FocusStatus;
export function pauseFocus(session: FocusSession, now: Date): FocusSession; // idempotente
export function resumeFocus(session: FocusSession, now: Date): FocusSession; // soma a pausa a pausedMs
export function setFocusDuration(session: FocusSession, minutes: number): FocusSession; // clamp
export function extendFocus(session: FocusSession, addMinutes: number, now: Date): FocusSession;
// concluída: nova duração = ceil(elapsed em min) + addMinutes; senão duração + addMinutes; teto FOCUS_MAX
export function isStaleFocus(session: FocusSession, now: Date): boolean; // concluída há > 12 h
export function parseFocusSession(raw: unknown): FocusSession | null; // validação manual, sem Zod
export function initialFocusMinutes(input: {
  now: Date;
  eventEnd?: string;
  lastMinutes?: number;
}): number; // evento em andamento: minutos até o fim (arredonda para cima ao passo) > última > 25
```

- [ ] Escrever os testes (`now0 = 2026-12-15T10:00:00-03:00`):
  - `remainingMs` = `25*60_000` no início e `24*60_000` 60 s depois.
  - Pausar aos 5 min e retomar aos 15 min deixa `remainingMs` = 20 min aos 15 min, e `focusStatus` = `"paused"` no intervalo.
  - `focusStatus` = `"finished"` em `startedAt + 25 min` exatos.
  - `extendFocus` de uma sessão concluída aos 31 min com `+5`: `durationMinutes` = 36 e `"running"`.
  - `clampFocusMinutes(3)` = 5, `(122)` = 120, `(47)` = 45, `(48)` = 50.
  - `initialFocusMinutes` com evento terminando em 37 min = 40; sem evento, com `lastMinutes` 50 = 50; sem nada = 25.
  - `isStaleFocus` é true 12 h + 1 min depois do fim e false 11 h depois.
  - **(Revisão 4)** `parseFocusSession` devolve `null` para `"{"`, `null`, `{ title: 1 }`, `durationMinutes: 0` e `startedAt: "x"`, e a sessão para um objeto válido.
- [ ] Rodar `npx vitest run src/domain/focus.test.ts`. Deve falhar.
- [ ] Implementar. `pauseFocus` numa sessão já pausada ou concluída devolve a mesma.
- [ ] Rodar de novo. Tudo passa.
- [ ] Commit: `feat(domain): focus session rules`.

### Tarefa 3: `domain/upNext.ts` e `lib/dragMath.ts`

**Arquivos:**

- Criar: `src/domain/upNext.ts`, `src/domain/upNext.test.ts`, `src/lib/dragMath.ts`, `src/lib/dragMath.test.ts`

**Interfaces (produz):**

```ts
// domain/upNext.ts
export type UpNext =
  | { kind: "event"; event: CalendarEvent; ongoing: boolean }
  | { kind: "task"; task: Task; overdue: boolean };
export function pickUpNext(tasks: Task[], events: CalendarEvent[], now: Date): UpNext | null;

// lib/dragMath.ts
export function angleFromCenter(x: number, y: number, cx: number, cy: number): number; // 0–360, 0 no topo, sentido horário
export function dialMinutes(previousMinutes: number, angle: number): number;
```

`dialMinutes`: `raw = angle / 6` (minutos dentro de uma volta). Escolhe o inteiro `k` que deixa `raw + 60k` mais perto de `previousMinutes` (assim cruzar o topo não pula) e só então aplica `clampFocusMinutes`.

- [ ] Testes de `pickUpNext` (`now` = 14:00 local), um por regra da spec, na ordem: evento em andamento vence tudo; tarefa de hoje às 15:00 vence evento às 14:30; evento às 14:45 entra só sem tarefa com hora (e evento às 15:30 não entra: > 60 min); atrasada mais antiga vence tarefa sem hora; tarefa sem hora; subtarefa (`parentId`) e tarefa feita nunca entram; listas vazias → `null`.
- [ ] Testes de `angleFromCenter`: topo 0, direita 90, baixo 180, esquerda 270.
- [ ] Testes de `dialMinutes`: `(25, 90)` = 15; `(45, 180)` = 30; **(Revisão 1)** `(55, 3)` = 60 e `(60, 30)` = 65; `(65, 357)` = 60; `(10, 357)` = 5 (limite inferior, não 60); `(118, 30)` = 120.
- [ ] Rodar `npx vitest run src/domain/upNext.test.ts src/lib/dragMath.test.ts`. Deve falhar.
- [ ] Implementar `pickUpNext` reaproveitando `eventsOnDay` e `localParts` de `domain/events.ts`, e `toDateKey` para "hoje".
- [ ] Rodar. Tudo passa.
- [ ] Commit: `feat(domain): up-next picker and dial math`.

### Tarefa 4: `domain/blocks.ts` (bloco arrastável)

**Arquivos:**

- Criar: `src/domain/blocks.ts`, `src/domain/blocks.test.ts`

**Interfaces (produz):**

```ts
export interface MinuteRange {
  startMin: number;
  endMin: number;
} // minutos desde 00:00 local
export const BLOCK_STEP = 15,
  BLOCK_MIN = 15,
  BLOCK_MAX = 240,
  WINDOW_SPAN = 240,
  DAY_MIN = 1440;
export function initialWindow(now: Date): MinuteRange; // hora cheia anterior, 4 h, deslocada para caber em [0, 1440]
export function shiftWindow(window: MinuteRange, hours: number): MinuteRange; // limitada ao dia
export function canShiftWindow(window: MinuteRange, hours: number): boolean;
export function defaultBlock(now: Date): MinuteRange; // próximo quarto de hora, 30 min, cortado em 1440
export function moveBlock(block: MinuteRange, deltaMin: number, bounds: MinuteRange): MinuteRange;
export function resizeBlock(
  block: MinuteRange,
  edge: "start" | "end",
  deltaMin: number,
  bounds: MinuteRange,
): MinuteRange;
export function overlappingEvent(
  block: MinuteRange,
  dayEvents: CalendarEvent[],
): CalendarEvent | undefined;
export function blockToEventTimes(day: string, block: MinuteRange): { start: string; end: string }; // via localDateTime
export function formatMinuteOfDay(minute: number): string; // "16:30"; 1440 → "24:00"
```

`moveBlock` arredonda o delta ao passo, mantém a duração e prende o bloco dentro de `bounds`. `resizeBlock` arredonda ao passo e respeita 15 min–4 h e `bounds`.

- [ ] Testes:
  - `initialWindow(14:10)` = `{840, 1080}`. **(Revisão 3)** `initialWindow(22:40)` = `{1200, 1440}`, `canShiftWindow(.., +2)` é false e `defaultBlock(22:40)` = `{1365, 1395}`. `defaultBlock(23:50)` termina em 1440.
  - `moveBlock({990,1035}, 22, {840,1080})` = `{1005,1050}`; mover além do fim prende em `{1035,1080}`.
  - `resizeBlock(.., "end", -40)` respeita o mínimo de 15; `"start"` nunca passa de `endMin - 15`.
  - `overlappingEvent` acha um evento que começa dentro do bloco e não acusa um que termina exatamente no `startMin`.
  - `blockToEventTimes("2026-12-15", {990,1035})` bate com `localDateTime("2026-12-15","16:30")` / `"17:15"`.
- [ ] Rodar `npx vitest run src/domain/blocks.test.ts`. Deve falhar.
- [ ] Implementar. Para os eventos do dia, converta `start`/`end` com `localParts`.
- [ ] Rodar. Tudo passa.
- [ ] Commit: `feat(domain): draggable block rules`.

### Tarefa 5: `lib/focusStore.ts` e `lib/useTicker.ts`

**Arquivos:**

- Criar: `src/lib/focusStore.ts`, `src/lib/focusStore.test.ts`, `src/lib/useTicker.ts`

**Interfaces:**

- Consome: tudo de `domain/focus.ts`, `newId()` de `lib/ids.ts`.
- Produz:

```ts
export const FOCUS_STORAGE_KEY = "foco_focus_v1";
export const FOCUS_LAST_MINUTES_KEY = "foco_focus_last_minutes_v1";
export function readFocusSession(now?: Date): FocusSession | null; // descarta inválida ou stale
export function useFocusSession(): FocusSession | null; // useSyncExternalStore + evento "storage"
export const focusActions: {
  start(input: { title: string; taskId?: string; eventId?: string; durationMinutes: number }): void; // grava last minutes
  pause(): void;
  resume(): void;
  setDuration(minutes: number): void;
  extend(addMinutes: number): void;
  stop(): void;
};
export function readLastFocusMinutes(): number | undefined;
// useTicker.ts
export function useTicker(active: boolean): Date; // tique de 1 s só se active e visível; recalcula no visibilitychange
```

O `localStorage` pode lançar erro (modo privado): `try/catch` em leitura e escrita, como em `lib/theme.ts`.

- [ ] Testes (jsdom, `vi.useFakeTimers({ toFake: ["Date"] })`):
  - `start` grava, e `readFocusSession()` devolve a mesma sessão. **(Revisão 2)** Depois de 10 min de `Date` avançado, `remainingMs(readFocusSession()!, new Date())` = 15 min (simula reabrir).
  - `pause`, `resume` e `stop` alteram o valor guardado; `stop` remove a chave.
  - Valor corrompido na chave → `readFocusSession()` = `null` e a chave é removida.
  - **(Revisão 5)** Um hook renderizado com `renderHook(useFocusSession)` atualiza ao disparar `new StorageEvent("storage", { key: FOCUS_STORAGE_KEY })` depois de gravar direto no `localStorage`.
  - `readLastFocusMinutes()` devolve o último `durationMinutes` usado em `start`.
- [ ] Rodar `npx vitest run src/lib/focusStore.test.ts`. Deve falhar.
- [ ] Implementar. A store mantém uma lista de ouvintes e notifica em cada ação e no evento `storage`.
- [ ] Rodar. Tudo passa.
- [ ] Commit: `feat(focus): local focus session store`.

### Tarefa 6: arraste reutilizável, `DurationDial` e sheet de foco

**Arquivos:**

- Criar: `src/lib/usePointerDrag.ts`, `src/components/focus/DurationDial.tsx`, `src/components/focus/FocusSheet.tsx`, `src/components/focus/DurationDial.test.tsx`
- Modificar: `src/test/setup.ts` (stub de `PointerEvent` se não existir, como `class extends MouseEvent` com `pointerId`; `Element.prototype.setPointerCapture`/`releasePointerCapture` como no-op)

**Interfaces (produz):**

```ts
// lib/usePointerDrag.ts
export function usePointerDrag(handlers: {
  onStart?: (event: PointerEvent) => void;
  onMove: (info: { dx: number; dy: number; event: PointerEvent }) => void;
  onEnd?: (info: { dx: number; dy: number; velocityY: number }) => void;
}): { onPointerDown: (event: React.PointerEvent) => void };
// usa setPointerCapture; dx/dy desde o pointerdown; velocityY em px/ms nos últimos ~100 ms

// components/focus/DurationDial.tsx
export interface DurationDialProps {
  minutes: number;
  onChange: (minutes: number) => void;
  size?: number;
  viewTransitionName?: string;
}
// components/focus/FocusSheet.tsx
export interface FocusSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  minutes: number;
  onMinutesChange: (minutes: number) => void;
  onConfirm: () => void;
  confirmLabel: "Começar foco" | "Atualizar";
  replacingTitle?: string; // mostra "Substituir a sessão de <título>?"
}
```

`DurationDial`: SVG no mesmo estilo do `ProgressRing` (trilha `track`, arco `accent`), com o valor `mm` em `text-display` no centro e uma bolinha de arraste no fim do arco. `role="slider"`, `aria-valuemin={5}`, `aria-valuemax={120}`, `aria-valuenow`, `aria-valuetext="45 minutos"`, `tabIndex={0}`. Teclas: setas ±5, `PageUp`/`PageDown` ±15, `Home` 5, `End` 120. O arraste usa `angleFromCenter` e `dialMinutes`. `touch-action: none` (`touch-none`). A bolinha cresce de leve enquanto arrasta (`scale-110`, transição de 150 ms).
`FocusSheet`: `BottomSheet` com o dial, chips −5/+5/+15 (`Chip`), o aviso de substituição em `text-label text-secondary` e o `Button` primário.

- [ ] Escrever `DurationDial.test.tsx`: `ArrowRight` com 25 chama `onChange(30)`; `PageDown` com 25 chama `onChange(10)`; `End` chama `onChange(120)`; arrastar de topo para a direita, com `getBoundingClientRect` mockado em `{left:0, top:0, width:200, height:200}` e `pointerDown`/`pointerMove` em `(200,100)`, chama `onChange(15)`; `aria-valuetext` é `"25 minutos"`.
- [ ] Rodar `npx vitest run src/components/focus`. Deve falhar.
- [ ] Implementar `usePointerDrag`, `DurationDial` e `FocusSheet`.
- [ ] Rodar. Tudo passa.
- [ ] Commit: `feat(focus): draggable duration dial and focus sheet`.

### Tarefa 7: card "A seguir" e ligação em Hoje

**Arquivos:**

- Criar: `src/components/focus/UpNextCard.tsx`, `src/pages/Today/UpNextSection.tsx`, `src/lib/viewTransition.ts`, `src/lib/viewTransition.test.ts`
- Modificar: `src/pages/Today/TodayPage.tsx` (renderiza `<UpNextSection>` abaixo do `ProgressCard`), `src/pages/formatters.ts` (+ `formatFocusClock`), `src/pages/formatters.test.ts`, `src/pages/pages.test.tsx`

**Interfaces:**

- Consome: `pickUpNext`, `focusActions`, `useFocusSession`, `useTicker`, `initialFocusMinutes`, `readLastFocusMinutes`, `remainingMs`, `focusStatus`, `FocusSheet`, `setTaskDone`.
- Produz:

```ts
// lib/viewTransition.ts
export function runViewTransition(update: () => void): void;
// sem document.startViewTransition ou com reduced motion: chama update() direto;
// senão startViewTransition(() => flushSync(update))

// pages/formatters.ts
export function formatFocusClock(ms: number): string; // 1_499_000 → "24:59"; 3_600_000 → "1:00:00"; arredonda para cima ao segundo

// components/focus/UpNextCard.tsx
export type UpNextCardProps =
  | { state: "idle"; title: string; contextLabel: string; onFocus: () => void }
  | {
      state: "running" | "paused";
      title: string;
      clock: string;
      progress: number; // 0–1
      onToggle: () => void;
      onStop: () => void;
      onOpen: () => void;
    }
  | {
      state: "finished";
      title: string;
      canCompleteTask: boolean;
      onCompleteTask: () => void;
      onExtend: () => void;
      onDismiss: () => void;
    };
```

Visual: `Card` com `rounded-section`. O rótulo do estado ("A seguir", "Em foco", "Pausado", "Sessão concluída") fica em `text-label text-secondary`. O relógio em `text-display tabular-nums` leva `style={{ viewTransitionName: "focus-clock" }}`, o mesmo nome do centro do dial: abrir e fechar o sheet passa por `runViewTransition` e o número "voa" entre os dois. O `ProgressBar` existente vai em `accent`. Os botões de ícone (`Pause`/`Play`/`Square` do lucide) têm `aria-label` e `size-touch`.
`UpNextSection` monta `contextLabel` ("Agora · até 15:00", "13:00", "Atrasada", "Tarefa de hoje"), decide o estado pela sessão e liga as ações. Na transição para `"finished"` (detectada com um ref), chama `navigator.vibrate?.(200)` uma vez. `canCompleteTask` = a tarefa da sessão existe em `tasks` e não está feita.

- [ ] Testes de `formatFocusClock` (os três valores acima, mais `0` → `"0:00"`).
- [ ] Teste de `runViewTransition`: sem `startViewTransition` no `document`, chama `update` uma vez de forma síncrona.
- [ ] Teste em `pages.test.tsx` (relógio às 10:30 do seed). Antes de renderizar: `db.events.clear()` e `createTask({ title: "Revisar PR", dueDate: MOCK_TODAY, dueTime: "10:45" })`, para que a sugestão seja essa tarefa (regra 2). Renderizar `/`, ver "A seguir" e o título sugerido; clicar "Focar" → "Começar foco"; ver "Em foco" e `"25:00"`; avançar `Date` 60 s e disparar `visibilitychange` → `"24:00"`; clicar "Pausar" → "Pausado"; avançar `Date` 25 min, clicar "Retomar" → ainda `"24:00"`; avançar 24 min e disparar `visibilitychange` → "Sessão concluída" com "Concluir tarefa"; clicar → a tarefa aparece concluída (checkbox `aria-checked="true"`) e o card volta a "A seguir". Em `beforeEach`, limpar `localStorage`.
- [ ] Teste: apagar a tarefa da sessão pelo repositório → na conclusão, "Concluir tarefa" não aparece.
- [ ] Rodar `npx vitest run src/pages src/lib/viewTransition.test.ts`. Deve falhar.
- [ ] Implementar.
- [ ] Rodar. Tudo passa.
- [ ] Commit: `feat(today): up next card with live focus timer`.

### Tarefa 8: sheet "Novo bloco" com linha do tempo arrastável

**Arquivos:**

- Criar: `src/components/calendar/BlockTimeline.tsx`, `src/components/calendar/QuickBlockSheet.tsx`, `src/components/calendar/BlockTimeline.test.tsx`
- Modificar: `src/pages/Today/AgendaSection.tsx` ("Novo evento" vira botão que abre o sheet), `src/pages/Today/TodayPage.tsx` (estado `justCreatedEventId`), `src/components/calendar/Agenda.tsx` e `EventCard.tsx` (prop `isNew?: boolean`), `src/pages/pages.test.tsx`

**Interfaces:**

- Consome: tudo de `domain/blocks.ts`, `usePointerDrag`, `createEvent`.
- Produz:

```ts
export interface BlockTimelineProps {
  window: MinuteRange;
  block: MinuteRange;
  busy: Array<{ id: string; title: string; range: MinuteRange }>;
  nowMinute?: number;
  onBlockChange: (block: MinuteRange) => void;
}
export interface QuickBlockSheetProps {
  open: boolean;
  onClose: () => void;
  now: Date;
  dayEvents: CalendarEvent[];
  suggestions: string[]; // até 3 títulos de tarefas abertas de hoje
  onSubmit: (input: { title: string; block: MinuteRange }) => void;
  onMoreOptions: () => void;
}
```

`BlockTimeline` é horizontal e ocupa a largura do sheet. Os minutos viram `%` da janela (`left`/`width` por `style`, que são cálculos, não cores). Tem rótulos de hora em `text-caption text-secondary`, blocos ocupados em `bg-surface-dim rounded-tag` e o bloco novo em `bg-accent-tint border border-accent rounded-tag`, com o rótulo ao vivo. O corpo do bloco é um `role="slider"` "Mover bloco" (setas ±15 via `moveBlock`), e as duas alças ("Início do bloco", "Fim do bloco") são `role="slider"` com alvo `size-touch` invisível ao redor de uma barra de 4px. O arraste converte `dx` px em minutos pela largura medida. Enquanto arrasta, o bloco ganha `shadow-float` e as horas fazem _snap_ com transição de 120 ms.
`QuickBlockSheet` guarda `window` e `block` em estado local, com as setas `‹ ›` (`canShiftWindow`), o aviso "Choca com <título>" de `overlappingEvent`, o botão primário "Adicionar à agenda" (desabilitado sem título) e o link "Mais opções".
`EventCard` com `isNew` recebe a classe `animate-row-in` + `animate-highlight` (Tarefa 9). A página zera `justCreatedEventId` depois de 1600 ms.

- [ ] Testes de `BlockTimeline`: `ArrowRight` no "Mover bloco" chama `onBlockChange` com +15 nos dois lados; `ArrowLeft` no "Fim do bloco" com 30 min chama com `endMin - 15`; nenhum chamado abaixo de 15 min; arrastar o corpo +50px numa largura mockada de 400px (janela de 240 min, ou seja, 30 min) chama com +30.
- [ ] Teste em `pages.test.tsx`: em `/`, "Novo evento" abre o sheet "Novo bloco"; tocar na sugestão preenche o título; `ArrowRight` duas vezes no "Mover bloco"; "Adicionar à agenda" fecha o sheet e o evento aparece na Agenda com o horário esperado (11:15–11:45, porque o padrão às 10:30 é 10:45–11:15). "Mais opções" navega para `/agenda/novo?data=2026-12-14`.
- [ ] Rodar `npx vitest run src/components/calendar src/pages`. Deve falhar.
- [ ] Implementar.
- [ ] Rodar. Tudo passa.
- [ ] Commit: `feat(agenda): quick block sheet with draggable timeline`.

### Tarefa 9: microinterações

**Arquivos:**

- Modificar: `src/styles/index.css` (keyframes + bloco `prefers-reduced-motion`), `src/components/ui/ProgressRing.tsx`, `src/pages/Today/ProgressCard.tsx`, `src/components/ui/Checkbox.tsx`, `src/components/ui/BottomSheet.tsx`, `src/components/ui/BottomSheet.test.tsx` (criar se não existir)

**Animações (nomes fixos):**

| Classe              | Efeito                                                                                  | Onde                               |
| ------------------- | --------------------------------------------------------------------------------------- | ---------------------------------- |
| `animate-bump`      | "+1" sobe 12px e some, 600 ms                                                           | `ProgressCard`, ao aumentar `done` |
| `animate-check`     | traço do `Check` desenhado (`stroke-dasharray` 24 → 0), 180 ms                          | `Checkbox` ao marcar               |
| `animate-row-in`    | entra com `translateY(6px)` + opacidade, 200 ms                                         | `EventCard` com `isNew`            |
| `animate-highlight` | fundo `accent-tint` → `surface`, 1200 ms                                                | `EventCard` com `isNew`            |
| (transição no SVG)  | `stroke-dashoffset` e segmentos do `ProgressRing` com `transition` de 250 ms `ease-out` | `ProgressRing`                     |

O `ProgressCard` compara `progress.done` com o valor anterior (ref). Quando aumenta, renderiza `<span key={contador} className="animate-bump ...">+1</span>` em `accent-text` ao lado do número. Diminuir não mostra nada.

`BottomSheet`: a alça e a faixa superior (altura `size-touch`) recebem `usePointerDrag`. Arrastar para baixo (só se `scrollTop === 0`) aplica `translateY(dy)` sem transição. Ao soltar, `dy > 96` ou `velocityY > 0.5` chama `onClose`; senão volta com transição de 180 ms. Arrastar para cima não move. A alça ganha `aria-hidden` mantido (fechar continua pelo Esc e pelo scrim).

- [ ] Testes do `BottomSheet`: `pointerDown` na alça, `pointerMove` com `clientY` +120 e `pointerUp` → `onClose` uma vez; +40 → não chama; −80 → não chama.
- [ ] Teste do `Checkbox`: ao passar de desmarcado para marcado, o ícone tem a classe `animate-check`.
- [ ] Teste do `ProgressCard`: re-renderizar com `done` 3 → 4 mostra "+1"; 4 → 3 não mostra.
- [ ] Rodar `npx vitest run src/components/ui src/pages/Today`. Deve falhar.
- [ ] Implementar. Todas as classes novas entram no bloco `@media (prefers-reduced-motion: reduce)` com `animation: none`, e o `ProgressRing`/`BottomSheet` usam `motion-safe:` nas transições.
- [ ] Rodar. Tudo passa.
- [ ] Commit: `feat(ui): progress bump, check draw and draggable sheet`.

### Tarefa 10: documentação, revisão e entrega

**Arquivos:**

- Modificar: `AGENTS.md` (estrutura: `components/focus/`; camada de dados: sessão de foco no `localStorage` com as duas chaves, `pickUpNext`, `blocks.ts`, `usePointerDrag`, `runViewTransition`; armadilha: stub de `PointerEvent` no `setup.ts`), `DESIGN.md` (seção 5: animações novas, duração e reduced motion; componentes: `UpNextCard`, `DurationDial`, `BlockTimeline`, sheet arrastável), `HANDOFF.md`

- [ ] Atualizar os três arquivos.
- [ ] Rodar `npm run typecheck`, `npm run lint`, `npm run test` e `npm run build`. Os quatro passam.
- [ ] Revisão completa do diff contra a `main` (`/review` ou subagente `reviewer`), com atenção aos cinco itens de "Foco da revisão" e às regras 1 e 5 do `AGENTS.md`. Corrigir em commits `fix: address review of focus sessions` e rodar os checks de novo.
- [ ] No `HANDOFF.md`, em "Sem validar no celular": arrastar o anel e o bloco sem rolar a página, a View Transition sheet ↔ card, a vibração no fim, o timer depois de travar a tela por 5 min e o sheet arrastado para fechar com o teclado aberto.
- [ ] Commit `docs: update handoff` e push em `feat/focus-sessions`. Abrir PR para a `main` (o CI roda no PR). Não fazer merge.
