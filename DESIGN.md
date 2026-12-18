# DESIGN.md — Foco

Design system for **Foco**, a personal mobile-first PWA that combines tasks, calendar, projects, notes and habits. Apply these rules to every screen. All UI text is in **Brazilian Portuguese**.

---

## 1. Design principles

- **Calm, clean, modern minimalism.** The interface should feel quiet, organized and easy on the eyes.
- **Light base, one vivid accent.** Almost everything is neutral; indigo is the primary action and selection accent, and it also marks every "hoje" and "agora". Two semantic colors appear only in small doses — emerald (`positive`) when something is 100% done and a terracotta (`milestone`) dot for project deadlines — plus magenta (`urgent`) and red (`danger`).
- **Depth through tone and hairline separation.** Layers are created by `bg` → `surface-tint` → `surface` (with `surface-dim` for receded/past items and `surface-glass` for the translucent tab bar), paired with ultra-subtle hairline elevation (`shadow-hairline`).
- **Content first.** Generous spacing, clear type hierarchy, no decoration that doesn't carry meaning.
- **Mobile-first.** Design at 390×844; larger screens center the content in a max-width column (480px on tablet, 2-column layout from 1024px).

---

## 2. Color tokens

| Token                 | Light                    | Dark                  | Use                                                                                |
| --------------------- | ------------------------ | --------------------- | ---------------------------------------------------------------------------------- |
| `bg`                  | `#F7F8FA`                | `#111318`             | App background                                                                     |
| `surface-dim`         | `#F3F5F8`                | `#1A1D25`             | Receded surface for past agenda events                                             |
| `surface-tint`        | `#EEF1F6`                | `#181B22`             | Grouped section containers, segmented control track, empty states                  |
| `surface`             | `#FFFFFF`                | `#1F232C`             | Cards, active list rows, inputs, active segmented option, bottom sheets            |
| `surface-glass`       | `rgba(255,255,255,0.86)` | `rgba(31,35,44,0.86)` | Translucent bottom tab bar (`backdrop-blur-md`)                                    |
| `text-primary`        | `#16181D`                | `#F1F3F6`             | Titles, body text                                                                  |
| `text-secondary`      | `#5A606B`                | `#9CA3B0`             | Labels, metadata, placeholders                                                     |
| `border-subtle`       | `#E4E7EC`                | `#2B303C`             | Only where a divider is truly needed (tab bar top, inputs, completed rows, sheets) |
| `control-off`         | `#C3C8D2`                | `#484F5E`             | Unchecked checkbox outlines, inactive dots, sheet handle                           |
| `accent`              | `#5E6AD2`                | `#5E6AD2`             | Primary buttons, progress `< 100%`, selection, checked boxes, done habit days      |
| `accent-pressed`      | `#4651B8`                | `#4651B8`             | Pressed/hover fill of accent buttons                                               |
| `accent-text`         | `#4651B8`                | `#A5AEFA`             | Links, active tab, text on `accent-tint`, "hoje" number, "agora" line/dot/time     |
| `accent-tint`         | `#E3E6FA`                | `#252A47`             | Selected chip/tab pill, project tag, countdown pill, past days in the week chart   |
| `heat-1`              | `#C5CAF2`                | `#343B66`             | Habit heatmap low intensity                                                        |
| `heat-2`              | `#8E97E2`                | `#4F59AE`             | Habit heatmap medium intensity                                                     |
| `urgent-bg`           | `#FDE7F1`                | `#3D1829`             | Urgent/overdue tag background                                                      |
| `urgent-text`         | `#B0105D`                | `#F9A8D0`             | Urgent/overdue tag text                                                            |
| `scrim`               | `rgba(22,24,29,0.3)`     | `rgba(0,0,0,0.55)`    | Bottom sheet backdrop                                                              |
| `viewer`              | `#0B0C0F`                | `#0B0C0F`             | Full-screen photo viewer (attachments), dark in both themes                        |
| `track`               | `#E7EAF0`                | `#2B303C`             | Progress bar/ring track, inactive heatmap/trail cells                              |
| `danger`              | `#B42318`                | `#F97066`             | Destructive text actions and icons (delete, erase)                                 |
| `danger-tint`         | `#FEE4E2`                | `#3D1A18`             | Hover background of destructive text actions                                       |
| `danger-fill`         | `#D92D20`                | `#D92D20`             | Filled destructive confirmation ("Apagar tudo"), white text                        |
| `danger-fill-pressed` | `#912018`                | `#912018`             | Pressed state of `danger-fill`                                                     |
| `positive`            | `#127A5E`                | `#158063`             | Only "closed": 100% ring/bar, delivered project bar on the timeline                |
| `milestone`           | `#C05418`                | `#C05418`             | Only the small project-deadline dot (`size-1.5`/`size-2`)                          |

**Color rules**

- Supports **Sistema / Claro / Escuro** (user preference in Settings; `color-scheme` follows the active theme).
- **One meaning per color, the same on every screen** (spec `docs/specs/2026-12-16-color-system.md`). Everything else is neutral (`bg`, `surface*`, `track`, `primary`, `secondary`).
- **Indigo (`accent*`):** primary actions, selection, focus, progress while `< 100%`, every checked checkbox (tasks and habits), done habit days (week strip, 7-day trail, month), "Feito hoje". Never decoration or large background areas. Only the FAB uses an indigo-tinted shadow in light mode.
- **Hoje (a day):** the day number/label in `text-accent-text font-semibold`, **no fill**. Pills (`accent-tint`, or `surface` + ring) are only for **selection** (focused day, tab, chip).
- **Agora (a time):** 1.5px line, 8px dot and semibold time text, all in `accent-text` (6.7:1 on event blocks in dark). No pill, no halo. Same in Hoje (`NowLine`), `/agenda` and the `/painel` timeline. In the lists (Hoje's agenda and the Week list on a phone) the line only shows when no event is happening; while one is, that event's card carries "agora" instead: "faltam 15 min" in `accent-text` semibold after its time range, and a 3px bar along its bottom edge (`track`, filled in `accent` up to now; `ProgressEdge`). The hour grid keeps its line.
- **Emerald (`positive`):** **only "closed"** — `ProgressRing`/`ProgressBar` at 100% (the components switch by themselves) and delivered project bars on the timeline. No green tints or green text.
- **Terracotta (`milestone`):** **only the project-deadline dot** (Painel, `/agenda`, mini month). Never a line, background, text or ring. Deadline tags and chips are neutral (`surface-tint` + `text-secondary`).
- **Magenta (`urgent-*`):** appears **only** for urgency (overdue, due today). Never more than 2–3 per screen.
- **Red (`danger*`):** **only** for actions that destroy data: delete buttons (`Button variant="danger-text"`), the area trash icon, and the final confirmation (`variant="danger"`). Archiving or replacing data is not destruction and stays neutral or indigo.
- **No gradients or patterns:** empty tracks are always solid `bg-track`. No `bg-primary` highlight (the "black pill"), no colored % pills, no colored-dot legends. ESLint blocks `bg-primary`, `text-bg`, `track-striped`, `positive-tint/text` and `milestone-tint/text` in `src/components`, `src/pages` and `src/app`.
- Text on `surface` or `surface-tint` always uses `text-primary`, `text-secondary` or `accent-text` (all WCAG AA in both light and dark). White text on `accent`, `positive` and `danger-fill` also passes WCAG AA in both themes.

---

## 3. Typography

Font family: **Geist** (fallback: Inter, system-ui, sans-serif). Numbers use tabular figures. The only exception is code inside notes (inline code and code blocks), which uses the system monospace stack (`ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`). Users cannot change the font; size changes in notes come from the three heading levels (Title, Section number, Heading styles).

| Style          | Size / Line height | Weight  | Letter-spacing | Use                              |
| -------------- | ------------------ | ------- | -------------- | -------------------------------- |
| Display number | 40 / 44            | 600     | -0.03em        | Big stats (streaks, percentages) |
| Screen title   | 28 / 34            | 600     | -0.03em        | "Hoje", "Projetos"…              |
| Section number | 24 / 30            | 600     | -0.02em        | Progress card values             |
| Heading        | 18 / 24            | 600     | -0.01em        | Card titles, project names       |
| Body           | 15 / 22            | 400     | 0              | Task names, note previews        |
| Body strong    | 15 / 22            | 500     | 0              | Emphasized list items            |
| Label          | 13 / 18            | 500     | 0              | Section labels, metadata, dates  |
| Caption        | 12 / 16            | 500–600 | 0              | Tags, tab bar labels             |

Rules: maximum 3 sizes per card. Section labels in sentence case ("Tarefas"), never all caps.

---

## 4. Spacing, layout and radius

- Base unit **4px**. Common steps: 4, 8, 12, 16, 20, 24, 32.
- Screen padding: **16px** horizontal; 24px top below the safe area.
- Gap between sections: **16px**. Gap between rows inside a section: **6px**.
- Card padding: **14–18px**.

| Element                  | Radius               |
| ------------------------ | -------------------- |
| Section container        | 16px                 |
| Card / list row          | 12px                 |
| Button                   | 12px                 |
| FAB                      | 18px                 |
| Input / search           | 12px                 |
| Tag                      | 6px                  |
| Chip / segmented control | 999px (pill)         |
| Habit checkbox           | circle               |
| Task checkbox            | 6px (rounded square) |

---

## 5. Elevation & motion

- **Primary hierarchy:** `bg` → `surface-tint` → `surface` (with `surface-dim` for receded/past cards).
- **Hairline elevation (`shadow-hairline`):** subtle edge definition on cards, active list rows, section count pills, and active segmented control options (`0 0 0 1px rgba(22,24,29,0.05), 0 1px 2px rgba(22,24,29,0.04)` in light; `inset 0 1px 0 rgba(255,255,255,0.04), 0 0 0 1px rgba(255,255,255,0.03)` in dark).
- **FAB (`shadow-fab`):** top-edge specular highlight + soft indigo shadow in light mode (`inset 0 1px 0 rgba(255,255,255,0.22), 0 8px 24px rgba(70,81,184,0.28)`), deeper shadow in dark mode (`inset 0 1px 0 rgba(255,255,255,0.16), 0 8px 24px rgba(0,0,0,0.45)`).
- **Bottom sheets (`shadow-float`):** `0 8px 24px rgba(22,24,29,0.08)` in light mode (`rgba(0,0,0,0.35)` in dark mode) + `1px` top `border-subtle`.
- **Tab bar translucency:** `bg-surface-glass` + `backdrop-blur-md` + `1px` top `border-subtle`.
- **Subtle motion:** short entrance animations for scrim (150ms fade), bottom sheet (220ms slide-up from below the screen's edge), and toast (180ms slide-up at the bottom, slide-down when it sits at the top over a sheet), all disabled when `@media (prefers-reduced-motion: reduce)` matches. Interactive elements use restrained tactile press transitions (`active:scale-95` on FAB/toolbar actions, `active:scale-[0.98]` on buttons/chips, `active:scale-[0.99]` on interactive cards/rows, `active:scale-90` on checkboxes).
- **Microinteractions (150–250 ms, `ease-out`, all off with `prefers-reduced-motion: reduce`):** `animate-check` (check stroke drawn in 220 ms, 70 ms after the tap; the task checkbox now uses the "Mola" moment below instead), `animate-row-in` + `animate-highlight` (a just-created agenda event slides in 6px in 200 ms, keeps the `accent-tint` for about a second, then fades in 250 ms back to its own background, `surface` or `surface-dim`). **Exits and direction (2026-12-18 motion pass):** sheets slide back down (`animate-sheet-down`, 180 ms `ease-in`) and the scrim fades out (`animate-scrim-out`, 180 ms); the desktop `Dialog` grows in and shrinks out (`animate-dialog-in` 180 ms / `animate-dialog-out` 150 ms). `useExitTransition` (`lib/useExitTransition.ts`) holds a closing sheet, dialog or the focus pill on screen for its exit, `inert`, without `role="dialog"`/`aria-modal`, and with the last content it had (`useKeptWhileOpen`); without `matchMedia`/`Element.animate` (tests) or with reduced motion it closes at once. Detail screens step in 12px from the right and back out 12px from the left (`animate-page-forward`/`-back`, 200 ms, with `left`; `src/app/pageMove.ts`); a replace between detail screens (a new note getting its id) does not move. The Agenda's day list (phone) and the habit calendar's month come in 16px from the side time moved to (`animate-slide-from-right`/`-left`, 180 ms); a day just marked in the habit calendar pops like a checkbox (`moment-pop`). Hoje's notice drops in and lifts away on "Agora não" (`animate-notice-in`/`-out`, 200 ms, 8px). A collapsed task list opened with a tap brings its rows in (`animate-row-in`). In "Encaixar no dia", a time that changed drops into place (`animate-time-moved`, 200 ms). The focus pill sinks away when it stops being shown (`animate-pill-out`, 180 ms). Every other move stays within 150–250 ms; longer effects use a hold (delay), never a slower animation, and `ProgressRing` arc/segments transition 250 ms (`motion-safe:`).
- **Moments (the one exception, approved 2026-12-16, spec `docs/specs/2026-12-16-motion-moments.md`):** four moments may go up to **420 ms per move**, with an overshoot at the end (`cubic-bezier(0.34, 1.56, 0.64, 1)` or an `ease-out` keyframe above 1) and a soft settle (`cubic-bezier(0.22, 1, 0.36, 1)`). They live only in `src/styles/moments.css` (`moment-*` classes) and nowhere else:
  1. **Task done / day closed:** the checkbox pops (380 ms) while the `accent` fill grows from the center with a spring (300 ms) and the check bounces in as it is drawn (320 ms, 140 ms later; "Mola", chosen 2026-12-16); the same moment marks a habit and a habit goal reached, so every check in the app looks alike; a row ticked in a `TaskList` holds the `accent-tint` like a habit row and stays struck through for 650 ms, then folds away (240 ms; 300 ms still with reduced motion), and its section (`TaskSection`: Atrasadas, Tarefas, a project's Tarefas) stays on screen until its last ticked row has gone; the title's strike is drawn left to right (280 ms); the ring segment just done sweeps in (320 ms). Hoje's "X de Y feitos" just updates its number for each item (no "+1" or nudge since 2026-12-18: a moment on every tap was too much); only the last item rises the headline. Finishing the task in focus (2026-12-18): Hoje's focus card shows "Foco concluído" for 1.8 s with the same fill, check and the 8 `positive` strokes, then moves on. Closing the day on Hoje: the ring beats (400 ms), 8 short `positive` strokes leave it (420 ms), headline and subtitle rise again, and the phone vibrates twice (`celebrateFeedback`). The texts do not change.
  2. **Habit goal:** each tap squeezes the counter (280 ms) and the new number rises in (220 ms); reaching the goal plays the "Mola" check (the circle pops, the fill springs from the center, the check bounces in) and vibrates twice. The row holds `accent-tint` and fades back (320 ms), today's trail dot pops (360 ms), the streak rises with its new value.
  3. **Dashboard:** on the Painel's first open of the day only (`components/dashboard/dashboardMoment.ts`, localStorage `foco_dashboard_moment_v1`), cards enter as a cascade, 24px up (420 ms each, 80 ms apart); week bars grow with an overshoot (380 ms, 40 ms apart); progress bars fill from the left (320 ms); numbers count up from 0 (`useCountUp`, 520 ms; later changes show at once). Later opens that day just fade in (`animate-fade-in`, 150 ms) with the final numbers.
  4. **Tabs:** one `accent-tint` indicator slides to the new tab (320 ms), with no stretch, icon hop or vibration (removed 2026-12-18: switching tabs is frequent and should feel calm); the new tab's screen comes in 18px from its side (240 ms), moved with `left`, never `transform`, so fixed children (FAB, focus pill) keep their place.
  - Anything new that wants this treatment needs the same approval and goes in `moments.css`. Under `prefers-reduced-motion: reduce` every moment shows its final state at once: no ripple, burst, strike drawing, cascade, sliding or counting.
- **Drag:** Pointer Events only, `touch-none` just on the draggable area (never on the page). Every drag has a keyboard twin (`role="slider"` with `aria-valuetext`). Handles keep a 44px hit area even when drawn thinner. While dragging, the dragged element may gain `shadow-float`; positions snap with a 120 ms transition.
- **View Transitions:** sheet ↔ card changes go through `runViewTransition` (`lib/viewTransition.ts`); the focus clock carries `view-transition-name: focus-clock` in exactly one place at a time. Without the API (or with reduced motion) the change is instant.

---

## 6. Components

### Section container

Tinted (`surface-tint`) box, 16px radius, 6px padding (`p-list`), label at top (Label style, `text-secondary`, 8px top / 10px left padding), white rows inside with 6px gaps. Supports an optional `count` pill (`bg-surface`, `rounded-pill`, `shadow-hairline`, Caption bold `text-primary`, `aria-hidden`) next to the label (outside `<h2>`) and an optional trailing `action`.

### List row (task / habit)

- **TaskRow:** 12px radius, 14px horizontal padding, min height 48px (`min-h-row-min`), checkbox → a column with the title (Body) and, under it, a wrapping metadata line: urgent/project tags, due time (with `Clock` icon), and neutral `Flag` (high priority only), `Repeat`, `ListChecks` + "2/5" subtasks; the title never shares its line with tags, so it survives 390px → optional quick action (a `size-touch` icon button in `text-secondary`, e.g. "Adiar para amanhã", "Fazer hoje", or the `Trash2` "Excluir" on subtask rows, which stays neutral because the toast offers Desfazer). The overdue tag says how late ("ontem", "há 3 dias"). Active rows use `bg-surface` + `shadow-hairline`; completed rows recede to `bg-transparent border border-border-subtle` with `text-secondary line-through`.
- **HabitRow:** `bg-surface` + `shadow-hairline`, 12px radius, min height 58px (`min-h-14.5`), circle checkbox → stacked `name` + `streakLabel` (Caption `text-secondary`, outside the `<Link>`) → optional trailing 7-day dot trail (`size-1.5` circles: `bg-accent` when done, `bg-track` when not, `accent-tint` ring on today's dot).

### Segmented control

Inline pill track (`bg-surface-tint`, `rounded-pill`, `p-0.75`, `gap-0.5`). Each option (`min-h-8 px-3 rounded-pill text-label`) may include a 14px icon; active option uses `bg-surface text-primary shadow-hairline`, inactive uses `text-secondary hover:text-primary`. Supports `tablist` (e.g. Projects status filter) and `radiogroup` (e.g. Settings theme picker).

### Checkboxes

- **Task:** 22px rounded square, 1.5px `control-off` outline. Checked: filled `accent` everywhere, white check, task text becomes `text-secondary` with strikethrough.
- **Habit:** 22px circle, same rules.

### Progress

- **Bar (`ProgressBar`):** 6px tall (`h-progress-bar`), solid `bg-track`, `bg-accent` fill that turns `bg-positive` when complete (100%, or every segment done), `tone="urgent"` fill `bg-urgent-text` for overdue projects; fully rounded. When `segments` (`{ done, total }`) is passed with `1..12` items, renders discrete pill segments (`gap-0.75`); otherwise renders a continuous bar.
- **Ring (`ProgressRing`):** 7px stroke, `stroke-track` track, `stroke-accent` arc while `< 100%` (turning `stroke-positive` at `100%`) with rounded caps, value text beside it. When `segments` (`{ done, total }`) is passed with `1..20` items, renders discrete arc segments (`stroke-accent` for done, `stroke-accent-tint` for the active next segment, `stroke-track` for remaining; all `stroke-positive` once every segment is done).

### Buttons

- **Primary:** `accent` fill, white text, 15px / 500, 48px tall, 12px radius.
- **Secondary:** `surface` fill, 1px `border-subtle`, `text-primary`.
- **Text link:** `accent-pressed` color, no underline.

### FAB (quick capture)

56×56, `accent` fill, 18px radius, white "+" line icon, bottom-right, 16px above the tab bar. When it opens a sheet (quick capture in Hoje and the project detail) it carries `aria-expanded` and the "+" turns 45° in 200 ms while the sheet is open (`motion-safe:` only).

### Tags

12px / 600 text (`text-caption font-semibold`), 3px 8px padding, 6px radius (`rounded-tag`), optional leading `dot` (`size-1.25 rounded-full bg-current`) and optional 12px `icon` (`Calendar` on project deadlines, `Check` on "Entregue").

- Neutral: `surface-tint` bg, `text-secondary` text.
- Project: `accent-tint` bg, `accent-text` text.
- Urgent: `urgent-bg` bg, `urgent-text` text (with `dot` on urgent tasks).
- Project deadlines (Projetos, project detail) use Neutral: `Calendar` icon when upcoming, `Check` icon for "Entregue"; Urgent when overdue or due today (`PROJECT_DEADLINE_TONE`).

### Chips / filters

Pill shape, 36px tall (`h-chip`), `active:scale-[0.98]`. Default: `surface` + `border-subtle` + `text-secondary`. Selected: `accent-tint` bg, `accent-text` text. Supports an optional `count` badge (`text-caption font-semibold`, `aria-hidden`) inside the pill.

### Search / input

White, 12px radius, 1px `border-subtle`, 44px tall, line magnifier icon, placeholder in `text-secondary`. Focus: 1.5px `accent` border.

### Bottom tab bar

Translucent `bg-surface-glass` with `backdrop-blur-md`, 1px `border-subtle` top divider, 5 tabs: **Hoje, Agenda, Projetos, Notas, Hábitos**. Ajustes is not a tab: it opens from the gear icon button (`size-touch`) in the Hoje header, with hidden `TabBar` and `BackHeader` `"Ajustes"` back to Hoje. Line icon inside a `w-14 h-7.5 rounded-pill` pill wrapper (`bg-accent-tint` when active) + Caption label. Active: `accent-text` (`font-semibold`); inactive: `text-secondary`.

### Calendar / agenda

- **EventCard:** 2-column grid (`52px` start time on the left, event card on the right). Active/upcoming events use `bg-surface shadow-hairline`; past events recede to `bg-surface-dim text-secondary`. Subtitle shows time range (plus `dateLabel` when outside today); trailing slot shows either a relative countdown pill (`bg-accent-tint text-accent-text rounded-pill`) or duration label (`text-label text-secondary`).
- **NowLine & CalendarNowLine:** `52px` (`w-time-gutter`) left column displays `timeLabel` as plain `text-caption font-semibold text-accent-text`; right column displays an 8px `accent-text` dot + thin 1.5px `accent-text` line, unified across Hoje, `/agenda`, and `/painel`. In Week view, a 40%-opacity continuous `accent-text` line spans the remaining columns. Event status chips: "Agora"/countdown in `accent-tint`, "Concluído" neutral.
- **Calendar screen (`/agenda`):**
  - **Layout:** `/agenda` fills the screen (`h-dvh` frame, `min-h-0` down the tree): the header stays put and only the hour grid scrolls (at least `min-h-60`); the Month view scrolls its own area (grid + day list) and the desktop sidebar scrolls inside itself. ‹ ›, Hoje, the view switcher, the week strip, the month and the keyboard shortcuts **replace** the history entry, so Back leaves the Agenda.
  - `CalendarHeader`: **"Agenda"** is the page's only `h1` (visible on mobile, `sr-only` on desktop); the focused date title is an `h2`, with year in `text-secondary`, `‹ ›` period steppers, `Hoje` button (disabled when today is visible), `SegmentedControl` (**Dia · Semana · Mês** from 1024px; **Semana · Mês** on a phone, where the Week view already shows one day and a `vista=dia` link opens it), and **Novo evento** trigger. Mobile uses three lines so the hour grid keeps most of the screen: "Agenda" with `‹ › Hoje` on its right, the date title, then the view switcher with **Novo evento** (`accent-text` link) beside it. Desktop keeps one line (date and steppers left, switcher and the filled **Novo evento** right).
  - `WeekDayStrip` (phone Week view): 7-column Mon–Sun strip (`bg-surface-tint rounded-section`) with focused day in `bg-surface shadow-hairline`, today as `accent-text` semibold number, and subtle dots for events (`control-off`) / project deadlines (`milestone`).
  - `TimeGrid`: scrollable 24-hour grid (`h-hour` 56px mobile, `h-hour-lg` 64px desktop) with sticky translucent header (`bg-surface-glass backdrop-blur-md`) showing local GMT offset (`formatTimezoneOffset`) and clickable day columns in Week view. `EventBlock` uses `bg-accent-tint text-accent-text border-l-[3px] border-accent` (`bg-surface-dim text-secondary border-control-off` when past, `shadow-hairline` when current) and splits overlapping events side-by-side (`lane/lanes`) with `>= 44px` hit areas. In the Day view a block under 60 min puts title and time on one line. The grid opens on a whole hour, 12px under the sticky header, so the first hour label is never cut in half; in the Day view the sticky header holds only the GMT offset and "Agora · hh:mm" on mobile (the date is already in the title and the week strip). The Week view shows the hour grid only from 1024px, with all seven days side by side; on narrower screens it becomes the day list below. Week blocks use `text-caption font-semibold`, wrap their title over as many lines as their height allows (1 line under 45 min, 2 from 45, 3 from 75) and add the time from 60 min. Tapping an empty slot opens `QuickBlockSheet` on that day/time; **Novo evento** starts after now on today and at 09:00 on any other day; **Mais opções** carries the title and the block to `/agenda/novo`. The grid scrolls by itself only when the view or period changes.
  - **Week view on a phone (`WeekDayAgenda`, below 1024px, MedFlow style):** the `WeekDayStrip` on top (a tap moves the focused day and stays in the Week view), then the focused day as a list that scrolls on its own: **Dia todo** (deadline rows in `surface-tint` with the `milestone` dot, then the tasks without a time) and then **Manhã · Tarde · Noite** (`text-label font-semibold text-secondary`, cut at 12:00 and 18:00). Events are `min-h-touch` rows with the title in full (`text-body-strong`, wraps), the time range under it and an "Agora" pill while running (`bg-surface shadow-hairline border-l-[3px] border-accent`; past: `bg-surface-dim text-secondary border-control-off`); tasks are compact checklist lines grouped in one card (`bg-surface rounded-card shadow-hairline divide-y divide-border-subtle`): circle `Checkbox` (marks done), the title in `text-body` (wraps), the project as a `Tag tone="project"` under it and, for timed tasks, the time on the right; consecutive timed tasks share a card. Finished tasks leave their place and fold into one **N concluídas** line (chevron, `aria-expanded`) at the end of the day, which opens them struck through so they can be unmarked. Free gaps of 1 h or more between 08:00 and 22:00 show as `surface-tint` rows "Livre · 14:00–16:00 · 2 h" with **+ Criar**, which opens `QuickBlockSheet` at the gap's start; today shows them only from the next quarter hour and past days show none. Today gets the now marker (time, dot and line in `accent-text`) at its place in the list, only when no event is happening; a running event shows "faltam N min" after the "Agora" pill and the `ProgressEdge` bar along its bottom edge instead. A sideways swipe moves a day. Empty day: "Nada marcado neste dia."
  - **Tasks on the grid:** top-level tasks with a time sit at their time as a 30-min `TaskBlock` (`bg-surface border border-border-subtle shadow-hairline text-primary`, never accent; done: `text-secondary line-through`), sharing columns with events. Day view: the circle `Checkbox` marks it done (toast "<título> concluída." + Desfazer) and the rest opens `/tarefas/:id`; Week view: the whole block opens it. A **Dia todo** row under the sticky header ("Dia todo" in the gutter) lists project deadlines (neutral `surface-tint` chip with the `milestone` dot, opens the project) and tasks without a time; the Week view shows 2 per day, each title wrapping over up to 2 lines, and `+N` opens the day; the row is left out when no visible day has any.
  - `MonthGrid`, `MiniMonth` & `DayEventList`: desktop month cells list up to 2 events (`+N` overflow) and neutral deadline chips with a `milestone` dot; today is the `accent-text` semibold number; mobile month cells show event/milestone dots with `DayEventList` below (`line-through text-secondary` for past events, then the day's tasks with their time or "Dia todo", titles in full, opening `/tarefas/:id`); the month grid and that list keep their full height and scroll together, so the last week is never cut. Month cells read as "Quarta, 16 de dezembro, 1 evento". Desktop (`>= 1024px`, `max-w-calendar` 1200px) renders a left sidebar (`w-calendar-sidebar`, `bg-surface-tint rounded-section`) containing `MiniMonth` (focused week in `bg-surface rounded-pill`, focused day ringed) and `DayEventList`.
  - `EventDetails` & `Dialog`: opens inside `BottomSheet` on mobile or centered `Dialog` (`max-w-app rounded-section shadow-float`) on desktop, with breadcrumb `"Agenda"`, status chip, 2-column **Data e hora** / **Duração** row, and **Focar**, **Editar**, **Duplicar para amanhã** / **Duplicar para a próxima semana** (`text` buttons with the `Copy` icon; the Agenda moves to the copy's day, toast "Evento duplicado para <dia>." + Desfazer) and **Excluir evento** ("Evento excluído." + Desfazer) actions.

### Dashboard (`/painel`)

- **Layout:** accessed from Hoje via the day card's `"Ver semana"` link (`ProgressSummary`); hidden `TabBar`, `BackHeader` `"Painel"`, plain `bg-bg` canvas. Mobile stacks cards in order: **Foco do dia → Semana → Projetos no tempo → Em andamento → Mês**. Desktop (`>= 1024px`, `max-w-calendar`) splits into 2 columns (`ActiveProjectsSection`, `DailyFocusCard`, `WeekChart` on the left; `MonthCard`, `ProjectTimeline` on the right).
- **Cards (`DashboardCard`):** `bg-surface rounded-section p-card shadow-hairline` frame with a `size-9 bg-surface-tint rounded-card` icon badge, `text-heading` title, and `text-label text-secondary` subtitle.
- **`DailyFocusCard`:** normal `text-body-strong text-primary` headline (`"Você tem N itens hoje"`), subline, segmented `ProgressBar` (accent, positive only when complete) with `done/total` ratio, and `min-h-touch` `"Focar"` / `"Ver foco"` action button.
- **`WeekChart`:** Monday–Sunday vertical pill tracks (`h-week-chart` 160px mobile, `lg:h-week-chart-lg` 220px desktop) on solid `bg-track`: past days filled `bg-accent-tint`, today `bg-accent`, future only the track with planned counts below. % above each bar as plain text (`text-caption text-secondary`; today `text-accent-text font-semibold`), day labels the same; desktop 0/50/100% guides; no legend and no pills.
- **`ProjectTimeline`:** 14-day window (`3` before today, `10` after, shifted in 7-day steps via `size-touch` `‹ ›`), solid `bg-track` `h-9` pill tracks, dual-layer `bg-accent` / `bg-accent-tint` split across the vertical `accent-text` today line (today on the axis as the `accent-text` number), `bg-positive` + `Check` for 100%, `bg-urgent-bg` / `bg-urgent-text` for overdue, `bg-milestone` deadline dots (no ring), and `"Sem prazo: N projetos"` footer link.
- **`ActiveProjectsSection`:** up to 2 `bg-surface` cards side-by-side (never tinted green/lilac), `text-display` percentage, area tag, `ProgressBar` (urgent tone when overdue), `"Próxima: …"`, and `"N hoje"` chip.
- **`MonthCard`:** reuses `MiniMonth` (`hideHeader`, `alwaysShowLegend`, `touchCells` `min-h-touch` cells) showing 6px `bg-milestone` deadline dots, today as the `accent-text` semibold number, and a single `"Prazo"` legend (no "em dia": the week chart already shows it); clicking a day opens `/agenda?data=AAAA-MM-DD`.

### Week strip & heatmap (habits)

- **Week strip:** `bg-surface rounded-section shadow-hairline`, 7 columns (S T Q Q S S D) with weekday letter above a 34px (`size-8.5`) circle, from the day's done/total habits: `done` (all) = `bg-accent text-white` with `Check` icon; `partial` = 3px `stroke-accent` arc over a `stroke-track` ring, proportional; `today` with nothing done = `border-2 border-accent`; `missed` / `future` / `empty` (no habits) = `bg-surface-tint`. Today's letter is `accent-text` semibold in every state.
- **Month calendar (habit detail):** `MonthCalendar` with `‹ ›` (`size-touch`, disabled at the current month and at the habit's first month) and no legend. Days are 44px toggles up to today (future days are plain): `done` = `bg-accent text-white`; `missed` (scheduled past day) = `bg-surface-tint text-secondary`; `off` (not scheduled, or before the habit existed) = `text-secondary opacity-40`; `open` = `text-primary`; today not done = `border-2 border-accent text-accent-text` semibold; `moved` (a day sent to another day just once) = `border border-dashed border-secondary text-secondary`, not a toggle. Caption under the grid: "Toque num dia para marcar ou desmarcar." The detail no longer repeats the 12-week heatmap.
- **Goal habits (count toward a daily amount):** in rows the circle checkbox becomes `HabitCounterButton`, a 32px (`size-8`) control in a 44px touch area: below the goal, a 3px `stroke-accent` arc over `stroke-track` with the count in `text-caption font-semibold`; at the goal, `bg-accent text-white` with `Check`. The caption reads "3 de 8 copos · 5 dias". The detail swaps the "Marcar como feito hoje" button for `HabitDayCounter`: a `bg-surface rounded-section` card with 48px round `−` (`bg-surface-tint`) and `+` (`bg-accent text-white`), the count in `text-display` plus "de 8 copos", and "Falta N" / "Meta do dia batida" (`accent-text` with check).
- **Heatmap:** `bg-surface rounded-section p-card shadow-hairline`, 12-column × 7-row grid (`grid-flow-col`), 12px tall (`h-3`) rounded-sm cells across 4 intensity tokens (`track`, `heat-1`, `heat-2`, `accent`). Supports aligned `monthLabels` header row, `ring-[1.5px] ring-accent ring-offset-1 ring-offset-surface` on today's cell, and hollow cells (`bg-transparent border border-border-subtle`) for future dates.

### Moving a habit day (Mudar o dia desta vez)

- **Entry points:** habit detail `text` button **Mudar o dia desta vez** (`CalendarSync`) above **Reservar horário na Agenda**; in `EventDetails`, **Mover para outro dia** (`text`, `CalendarSync`) under **Editar** when the habit can move that day. Not on Hoje.
- **Sheet (`HabitMoveSheet`, `BottomSheet` "Mudar o dia desta vez"):** "Qual dia sai" `Chip`s when more than one day can move; a 3-column grid of the next 6 days (`min-h-14 rounded-card`, weekday in `text-caption`, number in `text-body-strong`; selected `bg-accent text-white`; a day that already has the habit reads "já tem" in `bg-surface-tint text-secondary opacity-60`, disabled); a `surface-tint` card "Levar o evento da Agenda" with `Switch` and an **Início** `Stepper` (15 min); a `text-caption` note on the reminder and the streak; primary **Mover para sábado**. Toast "Academia foi para sábado." + Desfazer.
- **Hoje:** the day moved away shows as a quiet row (`border border-dashed border-border-subtle text-secondary`, "Movida para sábado"), outside the count; the day moved in prefixes the caption with "Vinda de sexta ·".
- **Habit detail:** a card lists pending moves ("Sexta → sábado") with **Voltar para sexta**.

### Notes

- **List (`/notas`):** search, then area chips (an area with no notes has no chip unless selected), then `Section`s with count: **Fixadas**, **Hoje**, **Últimos 7 dias**, **Últimos 30 dias**, **Mais antigas** (empty ones hidden). The pin does not repeat on cards inside "Fixadas"; the project detail list, without sections, keeps it.
- **NoteCard:** title (Heading; a note without title shows its first line, then "Sem título"), 2-line preview, footer with the project tag, a neutral `ListChecks` tag "3 de 5" when the note has task lists, and the date on the right ("Hoje, 10:30", "Ontem", "14 dez", "14 dez 2025"). While searching, the preview starts near the first match ("…") and matches are `<mark>` in `bg-accent-tint text-accent-text`.
- **Editor header:** back, project pill, pin and "Mais opções" (`Ellipsis`, `size-touch`, only for a saved note), which opens "Opções da nota": Compartilhar, Duplicar (rows in `surface-tint`) and Excluir nota (`danger-text`). No delete button at the end of the note.
- **Toolbar:** first group Desfazer / Refazer (disabled with nothing to undo), then the format groups; Link sits with the inline marks. With the cursor in a link, a row under the toolbar (`bg-surface rounded-card shadow-hairline`, 44px) shows the address in Label `text-secondary` and "Abrir" (`accent-text`, opens in a new tab). Typing in a link never opens it.
- **Link sheet:** "Adicionar link" / "Editar link", one address field (no browser validation: `normalizeLinkUrl` decides; "Endereço inválido." in `text-danger`), Salvar (primary), then Remover link or Cancelar (secondary).

### Bottom sheet & confirmation

Scrollable container (`max-h-[85dvh] overflow-y-auto overscroll-contain`), `bg-surface`, `rounded-t-section`, `border-t border-border-subtle`, `shadow-float`, top drag handle (`w-9 h-1 rounded-pill bg-control-off`, inside a 44px `touch-none` strip), and animated entrance (`animate-scrim-in` / `animate-sheet-up`). Dragging the strip down (only when scrolled to the top) follows the finger; releasing past 96px or faster than 0.5 px/ms closes it, otherwise it springs back in 180 ms. Esc and the scrim still close it. Destructive confirmations put the confirm button first and "Cancelar" (secondary) below, focusing "Cancelar" on open so a stray Enter never confirms.

### Focus (up next card, duration dial)

- **Collapsed task sections** (Hoje → "Concluídas hoje", below "Tarefas"): `Section` with the count badge and a text toggle "Mostrar" / "Ocultar" in `text-accent-text` (screen readers hear the section name and count). Toggling a task in Hoje announces where it went in a polite live region. Done rows use the completed `TaskRow` style (recessed, `line-through`). "Tarefas" lists only open tasks.
- **Hoje's order** (spec `docs/specs/2026-12-17-today-tidy.md`): header, one notice strip, the day card, Atrasadas, Tarefas, Concluídas hoje, Hábitos, Agenda, and the "Sem data" line last. Nothing else stacks above the lists.
- **NoticeStrip** (Hoje, under the header): one notice at a time, never stacked. `bg-surface rounded-card shadow-hairline` row: 32px `accent-tint` icon tile, title (Body strong) over a one-line summary (Caption `text-secondary`), a small filled action ("Revisar", "Planejar") and a 44px `X` "Agora não". The week review (Sundays) comes before Planejar o dia; dismissing one lets the other show. The backup reminder is not a notice: it lives on Ajustes' backup line, in `text-primary`, while the last backup is over 7 days old or missing.
- **Day card** (Hoje): one `Card` `rounded-section` that holds the progress (`ProgressSummary`: ring, "X de Y feitos", "Ver semana", the subtitle and one Caption line "2 de 5 tarefas · 1 de 3 hábitos") and, under a 1px `border-subtle` divider, the UpNext slot. The slot keeps its place whether or not the progress shows, so a running focus session never remounts. The card is absent only when there is neither progress nor anything up next.
- **"Sem data" and "Próximos 7 dias" lines** (Hoje): `min-h-touch` `bg-surface rounded-card shadow-hairline` link rows, Label `text-secondary` with a `ChevronRight`. "Sem data · N tarefas" (with "Planejar" in `accent-text`) opens Planejar o dia, which lists every undated task, with its project's name when it has one. "Próximos 7 dias · N eventos" sits at the end of the Agenda section, which shows only today, and opens the Agenda's Week view from tomorrow.
- **UpNextCard** (Hoje, inside the day card, `embedded`): on its own it is `bg-surface rounded-section p-card shadow-hairline`; embedded it drops the surface and keeps the content. State label in Label `text-secondary` ("A seguir", "Em foco", "Pausado", "Sessão concluída"). Idle: title (Body strong) + context label + primary "Focar". Running/paused: tappable title + clock (`text-display tabular-nums`, `text-secondary` while paused), 44px icon buttons (`Pause`/`Play`, `Square`), continuous `ProgressBar`. Finished: "Concluir tarefa" (only for an open task), "+5 min" (secondary), "Fechar" (text).
- **FocusPill** (every screen but Hoje, while a session exists): `bg-surface rounded-pill shadow-float h-touch px-4`, Label text, accent icon (`Play`/`Pause`/`Check`), one line truncated with "…": "24:12 · Título", "Pausado · 24:12 · Título", "Concluída · Título" (clock `tabular-nums`). Sits in the FAB row above the tab bar, left of the FAB; on screens without the tab bar it sits at the bottom above the safe area. Enters with `animate-toast-in`. Tapping it opens Hoje; it has no controls of its own.
- **DurationDial:** 200px ring (12px `stroke-track` track, `stroke-accent` arc, round caps) with a `fill-surface stroke-accent` knob that grows to `scale-110` while dragged; minutes in Display at the centre. One turn = 60 min; past 60 the track turns `accent-tint`. Chips −5/+5/+15 below, primary button last.

### Quick block (Novo bloco)

`BlockTimePicker` in a `bg-surface-tint rounded-card p-3` box: three rows, **Dia**, **Início** and **Fim** (Label `text-secondary` above each), each a `size-touch` round `bg-surface shadow-hairline` `−` button, a native `<input type="time" step="900">` (`h-touch bg-surface rounded-input shadow-hairline`, Heading, `tabular-nums`, centred; a tap opens the phone's own clock) and a `+` button. On Dia, − and + move one day and the field is `<input type="date">`; the heading's subtitle names the day ("Hoje", "Qua, 16 dez"). On Início and Fim, − and + move 15 min to the previous or next quarter hour; moving the start keeps the duration; the end stays at least 15 min after the start and never past midnight (shown as 23:59). Below, "16:30–17:15 · 45 min" (Label `text-secondary`, `tabular-nums`) and on the right "Livre" in `text-secondary` or "Bate com <título>" in `text-primary` (warning only, no magenta). The same sheet opens from Hoje ("Novo evento") and from the Agenda (button or a tap on the grid). No dragging, and no "Mais opções": the sheet holds everything the full form had, so its only button is "Adicionar à agenda". Above the picker, a full-width `SegmentedControl` (`role="radiogroup"`, label "Horário"): **Com fim** (default), **Sem fim** (hides Fim; the line reads "10:45 · sem fim" and checks clashes at the start only) and **Dia todo** (hides Início and Fim; the line reads "Dia todo", with no Livre/Bate com). The full form has a "Dia todo" `Switch` that hides the times.

### All-day events

Stored with `allDay: true`, `start` at local midnight and no `end`. They never sit in the hour grid or a Manhã/Tarde/Noite period, and never clash with a block. They lead the "Dia todo" row (grid) and the "Dia todo" group (phone Week list) as event chips: `bg-accent-tint text-accent-text` with the 3px `border-accent` left edge (`bg-surface-dim text-secondary border-control-off` once the day has passed). Elsewhere their time reads "Dia todo": first on Hoje (no countdown), in the Month list and cell, and in the details, whose status reads "Hoje" on the day.

### Settings appearance

`AppearanceSection` embeds an inline full-width `SegmentedControl` (`role="radiogroup"`, options `Sistema`, `Claro`, `Escuro` with `Monitor`, `Sun`, `Moon` icons) inside the `Tema` card (`bg-surface rounded-card shadow-hairline`) instead of opening a separate picker sheet.

### Toast (undo)

App card at the **bottom** of the screen (option A, chosen 2026-12-18, spec `docs/specs/2026-12-18-toast-redesign.md`), full width minus the gutters, so it never covers the back button, the title or the header actions. It sits above whatever the screen keeps at the bottom: tab bar + FAB row (`above-tabbar-fab`, also when only the focus pill is there), tab bar alone (`above-tabbar`, the Agenda), the focus pill without tab bar (`above-fab`), or the safe area (`bottom`); `RootLayout` picks it. While a bottom sheet or dialog is open (`aria-modal="true"`), it moves to the **top** (`top: safe-area + gutter`) so it never covers the sheet's buttons, and stays above it (`z-50`). `bg-surface border border-border-subtle shadow-float rounded-card`, Body `text-primary` message, optional action as a text button in `text-accent-text` ("Desfazer", `hover:bg-accent-tint`), then a `size-touch` `X` button ("Fechar aviso", `text-secondary`) that closes it without running the action. A 3px `bg-accent` **life line** along the bottom edge empties from right to left over the toast's 6 s (`animate-toast-life`, linear: a timer, not a move, so the 150–250 ms rule does not apply); hidden with reduced motion. Rises in with `animate-toast-in` (180 ms), or drops in with `animate-toast-down` at the top. Paused while touched or focused: the line stops and the toast resumes with the time it had left. One toast at a time; a new one replaces the old and starts a full line. **After Desfazer** (idea 4, "rebobina e volta ao lugar", chosen 2026-12-18): the line refills from where it was (`animate-toast-rewind`, 220 ms), the message turns into a `text-positive` check (drawn with `animate-check`) and "Desfeito" (or the caller's `undoneMessage`, e.g. "Tarefa de volta"), the buttons fade in place, and after 720 ms the toast leaves the way it came (`animate-toast-out`, 180 ms; up at the top). The same holds for **every** Desfazer in the app (tasks, subtasks, notes, projects, habits, areas, events, attachments): each repo's undo calls `markRestored(ids)` before writing, and the row or card that comes back checks `useJustRestored(id)` on mount and comes in like a new row holding the accent tint about a second (`animate-restored` = row-in + highlight, via `lib/recentlyRestored`). Blocks that are already tinted (calendar grid blocks, chips, photo tiles) only get `animate-row-in`. Undos that bring something back name it in `undoneMessage` ("Nota de volta", "Projeto de volta", "Tarefa reaberta"…); undos of a batch or a move keep "Desfeito". If the undo fails, its error toast replaces the confirmation. With reduced motion the confirmation still shows, without movement.

### Empty states

Centered 20px line icon inside a 40px `accent-tint` circle (`text-accent-text`), one short sentence in `text-secondary`, one secondary button. No illustrations.

---

## 7. Iconography

Thin line icons (1.5–2px stroke, rounded caps), 20–24px. Style similar to Lucide / SF Symbols. **No emoji, no filled multicolor icons.**

---

## 8. Content and tone

- Short, direct labels in Portuguese: "Hoje", "Tarefas", "Agenda", "Adicionar", "4 de 6 feitos".
- Dates: "Segunda, 14 dez"; times: "13:00"; deadlines: "20 dez", "vence hoje".
- Example context: computer science student + intern. Projects grouped as **Faculdade**, **Estágio**, **Pessoal**.

---

## 9. Do / Don't

**Do**

- Keep indigo for actions, selection, progress, checks, "hoje" and "agora"; emerald only at 100%; terracotta only as the deadline dot.
- Use tonal layering (`bg` → `surface-tint` → `surface` / `surface-dim`) paired with `shadow-hairline` for subtle structure.
- Keep generous whitespace and consistent 16px padding.

**Don't**

- Add heavy drop shadows to cards (only `shadow-hairline` on cards/rows, `shadow-fab` on FAB, and `shadow-float` on bottom sheets), unnecessary glassmorphism outside the tab bar, or unapproved accent colors.
- Use gradients, stripes, `bg-primary` highlights, colored % pills or colored-dot legends.
- Paint entire card backgrounds in green, terracotta, or indigo.
- Use all-caps headers, emoji or decorative illustrations.
- Use magenta (`urgent-*`) for anything that isn't urgent.
