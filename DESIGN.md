# DESIGN.md — Foco

Design system for **Foco**, a personal mobile-first PWA that combines tasks, calendar, projects, notes and habits. Apply these rules to every screen. All UI text is in **Brazilian Portuguese**.

---

## 1. Design principles

- **Calm, clean, modern minimalism.** The interface should feel quiet, organized and easy on the eyes.
- **Light base, one vivid accent.** Almost everything is neutral; indigo is the primary action and selection accent, paired with two restrained semantic colors — emerald (`positive`) for completion/on-track states and burnt terracotta (`milestone`) for deadlines and the unified "now" marker — plus magenta (`urgent`) and red (`danger`).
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
| `accent`              | `#5E6AD2`                | `#5E6AD2`             | Primary buttons, progress, selected states, completed checks, high heatmap         |
| `accent-pressed`      | `#4651B8`                | `#4651B8`             | Pressed/hover fill of accent buttons                                               |
| `accent-text`         | `#4651B8`                | `#A5AEFA`             | Accent text links, active tab, text/icons on `accent-tint`                         |
| `accent-tint`         | `#E3E6FA`                | `#252A47`             | Selected chip/tab pill, project tag, countdown pill, current progress segment      |
| `heat-1`              | `#C5CAF2`                | `#343B66`             | Habit heatmap low intensity                                                        |
| `heat-2`              | `#8E97E2`                | `#4F59AE`             | Habit heatmap medium intensity                                                     |
| `urgent-bg`           | `#FDE7F1`                | `#3D1829`             | Urgent/overdue tag background                                                      |
| `urgent-text`         | `#B0105D`                | `#F9A8D0`             | Urgent/overdue tag text                                                            |
| `scrim`               | `rgba(22,24,29,0.3)`     | `rgba(0,0,0,0.55)`    | Bottom sheet backdrop                                                              |
| `track`               | `#E7EAF0`                | `#2B303C`             | Progress bar/ring track, inactive heatmap/trail cells                              |
| `danger`              | `#B42318`                | `#F97066`             | Destructive text actions and icons (delete, erase)                                 |
| `danger-tint`         | `#FEE4E2`                | `#3D1A18`             | Hover background of destructive text actions                                       |
| `danger-fill`         | `#D92D20`                | `#D92D20`             | Filled destructive confirmation ("Apagar tudo"), white text                        |
| `danger-fill-pressed` | `#912018`                | `#912018`             | Pressed state of `danger-fill`                                                     |
| `positive`            | `#127A5E`                | `#158063`             | Completed checks, 100% rings, done habit days, delivered projects, weekly % pill   |
| `positive-tint`       | `#E0F4EE`                | `#132F28`             | Weekly done bar fill, "em dia" pills on month calendar                             |
| `positive-text`       | `#0C5A45`                | `#7ADCC0`             | Text/numbers on `positive-tint` (and positive labels on `surface`)                 |
| `milestone`           | `#C05418`                | `#C05418`             | Project deadline markers, unified "now" / "today" line across Hoje, Agenda, Painel |
| `milestone-tint`      | `#FDEEE5`                | `#382014`             | `NowLine` time pill background, milestone marker outer ring                        |
| `milestone-text`      | `#913B0E`                | `#F8B58F`             | Time label on `milestone-tint` (and milestone labels on `surface`)                 |

**Color rules**

- Supports **Sistema / Claro / Escuro** (user preference in Settings; `color-scheme` follows the active theme).
- **Indigo (`accent*`):** reserved for primary actions, selection, focus, and in-progress indicators (including Today's `ProgressRing` while `< 100%`). Never for decoration or large background areas. Only the FAB uses an indigo-tinted shadow in light mode.
- **Emerald green (`positive*`):** reserved for completion, on-track days, and delivered items — every completed checkbox (tasks and habits), `ProgressRing` only upon reaching `100%` (Hoje and project detail), done days of the habit week strip, 7-day trail and month calendar, the "Feito hoje" state and "Igual ao recorde" chip of habits, past weekly bars and "em dia" day pills in Painel/Calendário (including the `/agenda` sidebar month), and delivered project bars and "Entregue" tags (`100%`). The habit heatmap keeps its indigo intensity scale. Never paint entire card backgrounds.
- **Burnt terracotta (`milestone*`):** reserved for project deadlines (dots/diamonds in Painel and Calendário, upcoming deadline tags in Projetos and the project detail) and the unified **"agora" / "hoje"** marker across the entire app (`NowLine` in Hoje, the current-time line in `/agenda`, and the vertical today line on the timeline in `/painel`). Never for general actions or errors.
- **Magenta (`urgent-*`):** appears **only** for urgency (overdue, due today). Never more than 2–3 per screen.
- **Red (`danger*`):** **only** for actions that destroy data: delete buttons (`Button variant="danger-text"`), the area trash icon, and the final confirmation (`variant="danger"`). Archiving or replacing data is not destruction and stays neutral or indigo.
- **No decorative gradients (one named stripe exception):** gradients remain forbidden across surfaces and cards. The sole named exception is `bg-track-striped` (`--foco-track-stripe`), a subtle low-contrast diagonal stripe pattern permitted **only** on the empty/remaining portions of progress bars and timeline bars. Elsewhere, empty tracks use solid `bg-track`.
- Text on `surface` or `surface-tint` always uses `text-primary`, `text-secondary`, `accent-text`, `positive-text`, or `milestone-text` (all WCAG AA in both light and dark). White text on `accent`, `positive`, `milestone`, and `danger-fill` also passes WCAG AA in both themes.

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
- **Subtle motion:** short entrance animations for scrim (150ms fade), bottom sheet (180ms slide-up), and toast (180ms slide-down from the top), all disabled when `@media (prefers-reduced-motion: reduce)` matches. Interactive elements use restrained tactile press transitions (`active:scale-95` on FAB/toolbar actions, `active:scale-[0.98]` on buttons/chips, `active:scale-[0.99]` on interactive cards/rows, `active:scale-90` on checkboxes).
- **Microinteractions (150–250 ms, `ease-out`, all off with `prefers-reduced-motion: reduce`):** `animate-bump` ("+1" beside today's progress rises 12px in 250 ms, holds, then fades in 200 ms; hidden under reduced motion), `animate-check` (check stroke drawn, 180 ms, only when a box turns checked, not on load), `animate-row-in` + `animate-highlight` (a just-created agenda event slides in 6px in 200 ms, keeps the `accent-tint` for about a second, then fades in 250 ms back to its own background, `surface` or `surface-dim`). Every move stays within 150–250 ms; longer effects use a hold (delay), never a slower animation, `ProgressRing` arc/segments transition 250 ms (`motion-safe:`), and `animate-bar-grow` grows `/painel` weekly bars from the bottom in 250 ms (disabled under reduced motion).
- **Drag:** Pointer Events only, `touch-none` just on the draggable area (never on the page). Every drag has a keyboard twin (`role="slider"` with `aria-valuetext`). Handles keep a 44px hit area even when drawn thinner. While dragging, the dragged element may gain `shadow-float`; positions snap with a 120 ms transition.
- **View Transitions:** sheet ↔ card changes go through `runViewTransition` (`lib/viewTransition.ts`); the focus clock carries `view-transition-name: focus-clock` in exactly one place at a time. Without the API (or with reduced motion) the change is instant.

---

## 6. Components

### Section container

Tinted (`surface-tint`) box, 16px radius, 6px padding (`p-list`), label at top (Label style, `text-secondary`, 8px top / 10px left padding), white rows inside with 6px gaps. Supports an optional `count` pill (`bg-surface`, `rounded-pill`, `shadow-hairline`, Caption bold `text-primary`, `aria-hidden`) next to the label (outside `<h2>`) and an optional trailing `action`.

### List row (task / habit)

- **TaskRow:** 12px radius, 14px horizontal padding, min height 48px (`min-h-row-min`), checkbox → title (Body, flex) → optional trailing urgent/project tags and due metadata (with `Clock` icon). Active rows use `bg-surface` + `shadow-hairline`; completed rows recede to `bg-transparent border border-border-subtle` with `text-secondary line-through`.
- **HabitRow:** `bg-surface` + `shadow-hairline`, 12px radius, min height 58px (`min-h-14.5`), circle checkbox → stacked `name` + `streakLabel` (Caption `text-secondary`, outside the `<Link>`) → optional trailing 7-day dot trail (`size-1.5` circles: `bg-positive` when done, `bg-track` when not, `accent-tint` ring on today's dot).

### Segmented control

Inline pill track (`bg-surface-tint`, `rounded-pill`, `p-0.75`, `gap-0.5`). Each option (`min-h-8 px-3 rounded-pill text-label`) may include a 14px icon; active option uses `bg-surface text-primary shadow-hairline`, inactive uses `text-secondary hover:text-primary`. Supports `tablist` (e.g. Projects status filter) and `radiogroup` (e.g. Settings theme picker).

### Checkboxes

- **Task:** 22px rounded square, 1.5px `control-off` outline. Checked: filled `positive` everywhere, white check, task text becomes `text-secondary` with strikethrough.
- **Habit:** 22px circle, same rules.

### Progress

- **Bar (`ProgressBar`):** 6px tall (`h-progress-bar`), `bg-track` (or `bg-track-striped` on project bars in Projetos/Painel and dashboard/timeline remaining tracks), `bg-accent` fill (or `bg-positive` for delivered projects / dashboard daily focus), fully rounded. When `segments` (`{ done, total }`) is passed with `1..12` items, renders discrete pill segments (`gap-0.75`); otherwise renders a continuous bar.
- **Ring (`ProgressRing`):** 7px stroke, `stroke-track` track, `stroke-accent` arc while `< 100%` (turning `stroke-positive` at `100%`) with rounded caps, value text beside it. When `segments` (`{ done, total }`) is passed with `1..20` items, renders discrete arc segments (`stroke-accent` for done, `stroke-accent-tint` for the active next segment, `stroke-track` for remaining; all `stroke-positive` once every segment is done).

### Buttons

- **Primary:** `accent` fill, white text, 15px / 500, 48px tall, 12px radius.
- **Secondary:** `surface` fill, 1px `border-subtle`, `text-primary`.
- **Text link:** `accent-pressed` color, no underline.

### FAB (quick capture)

56×56, `accent` fill, 18px radius, white "+" line icon, bottom-right, 16px above the tab bar. When it opens a sheet (quick capture in Hoje and the project detail) it carries `aria-expanded` and the "+" turns 45° in 200 ms while the sheet is open (`motion-safe:` only).

### Tags

12px / 600 text (`text-caption font-semibold`), 3px 8px padding, 6px radius (`rounded-tag`), optional leading `dot` (`size-1.25 rounded-full bg-current`) and optional 12px `icon` (e.g. `Calendar` on active project deadlines).

- Neutral: `surface-tint` bg, `text-secondary` text.
- Project: `accent-tint` bg, `accent-text` text.
- Urgent: `urgent-bg` bg, `urgent-text` text (with `dot` on urgent tasks).
- Milestone: `milestone-tint` bg, `milestone-text` text, `Calendar` icon — upcoming project deadlines (Projetos, project detail).
- Positive: `positive-tint` bg, `positive-text` text, `Check` icon — delivered project ("Entregue").

### Chips / filters

Pill shape, 36px tall (`h-chip`), `active:scale-[0.98]`. Default: `surface` + `border-subtle` + `text-secondary`. Selected: `accent-tint` bg, `accent-text` text. Supports an optional `count` badge (`text-caption font-semibold`, `aria-hidden`) inside the pill.

### Search / input

White, 12px radius, 1px `border-subtle`, 44px tall, line magnifier icon, placeholder in `text-secondary`. Focus: 1.5px `accent` border.

### Bottom tab bar

Translucent `bg-surface-glass` with `backdrop-blur-md`, 1px `border-subtle` top divider, 5 tabs: **Hoje, Projetos, Notas, Hábitos, Ajustes**. Line icon inside a `w-14 h-7.5 rounded-pill` pill wrapper (`bg-accent-tint` when active) + Caption label. Active: `accent-text` (`font-semibold`); inactive: `text-secondary`.

### Calendar / agenda

- **EventCard:** 2-column grid (`52px` start time on the left, event card on the right). Active/upcoming events use `bg-surface shadow-hairline`; past events recede to `bg-surface-dim text-secondary`. Subtitle shows time range (plus `dateLabel` when outside today); trailing slot shows either a relative countdown pill (`bg-accent-tint text-accent-text rounded-pill`) or duration label (`text-label text-secondary`).
- **NowLine & CalendarNowLine:** `52px` (`w-time-gutter`) left column displays `timeLabel` in a `bg-milestone-tint text-milestone-text` pill; right column displays a `milestone` dot (`ring-4 ring-milestone-tint`) + thin 1.5px `milestone` line, unified across Hoje, `/agenda`, and `/painel`. In Week view, a 40%-opacity continuous `milestone` line spans the remaining columns.
- **Calendar screen (`/agenda`):**
  - `CalendarHeader`: focused date title with year in `text-secondary`, `‹ ›` period steppers, `Hoje` button (disabled when today is visible), `SegmentedControl` (**Dia · Semana · Mês**), and **Novo evento** trigger.
  - `WeekDayStrip` (mobile Day view): 7-column Mon–Sun strip (`bg-surface-tint rounded-section`) with focused day in `bg-surface shadow-hairline`, today in `accent-text`, and subtle dots for events (`control-off`) / project deadlines (`milestone`).
  - `TimeGrid`: scrollable 24-hour grid (`h-hour` 56px mobile, `h-hour-lg` 64px desktop) with sticky translucent header (`bg-surface-glass backdrop-blur-md`) showing local GMT offset (`formatTimezoneOffset`) and clickable day columns in Week view. `EventBlock` uses `bg-accent-tint text-accent-text border-l-[3px] border-accent` (`bg-surface-dim text-secondary border-control-off` when past, `shadow-hairline` when current) and splits overlapping events side-by-side (`lane/lanes`) with `>= 44px` hit areas. Tapping an empty slot opens `QuickBlockSheet` on that day/time.
  - `MonthGrid`, `MiniMonth` & `DayEventList`: desktop month cells list up to 2 events (`+N` overflow) and milestone chips; mobile month cells show event/milestone dots with `DayEventList` below (`line-through text-secondary` for past events). Desktop (`>= 1024px`, `max-w-calendar` 1200px) renders a sticky left sidebar (`w-calendar-sidebar`, `bg-surface-tint rounded-section`) containing `MiniMonth` (focused week in `bg-surface rounded-pill`, focused day ringed) and `DayEventList`.
  - `EventDetails` & `Dialog`: opens inside `BottomSheet` on mobile or centered `Dialog` (`max-w-app rounded-section shadow-float`) on desktop, with breadcrumb `"Agenda"`, status chip, 2-column **Data e hora** / **Duração** row, and **Focar**, **Editar**, and **Excluir evento** (with undo toast) actions.

### Dashboard (`/painel`)

- **Layout:** accessed from Hoje via the header `Painel` icon button (`size-touch`) and `ProgressCard`'s `"Ver semana"` link; hidden `TabBar`, `BackHeader` `"Painel"`, plain `bg-bg` canvas. Mobile stacks cards in order: **Foco do dia → Semana → Projetos no tempo → Em andamento → Mês**. Desktop (`>= 1024px`, `max-w-calendar`) splits into 2 columns (`ActiveProjectsSection`, `DailyFocusCard`, `WeekChart` on the left; `MonthCard`, `ProjectTimeline` on the right).
- **Cards (`DashboardCard`):** `bg-surface rounded-section p-card shadow-hairline` frame with a `size-9 bg-surface-tint rounded-card` icon badge, `text-heading` title, and `text-label text-secondary` subtitle.
- **`DailyFocusCard`:** normal `text-body-strong text-primary` headline (`"Você tem N itens hoje"`), subline, segmented `ProgressBar` in `bg-positive` over `bg-track-striped` with `done/total` ratio, and `min-h-touch` `"Focar"` / `"Ver foco"` action button.
- **`WeekChart`:** Monday–Sunday vertical pill tracks (`h-week-chart` 160px mobile, `lg:h-week-chart-lg` 220px desktop) using `bg-track-striped`, `bg-positive-tint` fill + `bg-positive` % pill on past days, `bg-primary` bar + %/day pills on today, future planned counts below, desktop 0/50/100% guides, and `"Feito"` / `"Hoje"` legend.
- **`ProjectTimeline`:** 14-day window (`3` before today, `10` after, shifted in 7-day steps via `size-touch` `‹ ›`), striped `h-9` pill tracks, dual-layer `bg-accent` / `bg-accent-tint` split across the unified vertical `milestone` today line, `bg-positive` + `Check` for 100%, `bg-urgent-bg` / `bg-urgent-text` for overdue, `bg-milestone` deadline dots, and `"Sem prazo: N projetos"` footer link.
- **`ActiveProjectsSection`:** up to 2 `bg-surface` cards side-by-side (never tinted green/lilac), `text-display` percentage, area tag, striped `ProgressBar`, `"Próxima: …"`, and `"N hoje"` chip.
- **`MonthCard`:** reuses `MiniMonth` (`hideHeader`, `todayStyle="solid"`, `alwaysShowLegend`, `touchCells` `min-h-touch` cells) showing `bg-positive-tint` on-track days, 6px `bg-milestone` deadline dots, solid `bg-primary text-bg` today pill, and `"Em dia"` / `"Prazo"` / `"Hoje"` legend; clicking a day opens `/agenda?data=AAAA-MM-DD`.

### Week strip & heatmap (habits)

- **Week strip:** `bg-surface rounded-section shadow-hairline`, 7 columns (S T Q Q S S D) with weekday letter above a 34px (`size-8.5`) circle: `done` = `bg-positive text-white` with `Check` icon; `today` = `border-2 border-accent` (and `accent-text` semibold letter); `missed` / `future` = `bg-surface-tint`.
- **Heatmap:** `bg-surface rounded-section p-card shadow-hairline`, 12-column × 7-row grid (`grid-flow-col`), 12px tall (`h-3`) rounded-sm cells across 4 intensity tokens (`track`, `heat-1`, `heat-2`, `accent`). Supports aligned `monthLabels` header row, `ring-[1.5px] ring-accent ring-offset-1 ring-offset-surface` on today's cell, and hollow cells (`bg-transparent border border-border-subtle`) for future dates.

### Bottom sheet & confirmation

Scrollable container (`max-h-[85dvh] overflow-y-auto overscroll-contain`), `bg-surface`, `rounded-t-section`, `border-t border-border-subtle`, `shadow-float`, top drag handle (`w-9 h-1 rounded-pill bg-control-off`, inside a 44px `touch-none` strip), and animated entrance (`animate-scrim-in` / `animate-sheet-up`). Dragging the strip down (only when scrolled to the top) follows the finger; releasing past 96px or faster than 0.5 px/ms closes it, otherwise it springs back in 180 ms. Esc and the scrim still close it. Destructive confirmations put the confirm button first and "Cancelar" (secondary) below, focusing "Cancelar" on open so a stray Enter never confirms.

### Focus (up next card, duration dial)

- **Collapsed task sections** (Hoje → "Concluídas hoje", below "Tarefas"; "Sem data", at the end): `Section` with the count badge and a text toggle "Mostrar" / "Ocultar" in `text-accent-text` (screen readers hear the section name and count). Toggling a task in Hoje announces where it went in a polite live region. Done rows use the completed `TaskRow` style (recessed, `line-through`). "Tarefas" lists only open tasks.
- **UpNextCard** (Hoje, below the progress card): `bg-surface rounded-section p-card shadow-hairline`, state label in Label `text-secondary` ("A seguir", "Em foco", "Pausado", "Sessão concluída"). Idle: title (Body strong) + context label + primary "Focar". Running/paused: tappable title + clock (`text-display tabular-nums`, `text-secondary` while paused), 44px icon buttons (`Pause`/`Play`, `Square`), continuous `ProgressBar`. Finished: "Concluir tarefa" (only for an open task), "+5 min" (secondary), "Fechar" (text).
- **FocusPill** (every screen but Hoje, while a session exists): `bg-surface rounded-pill shadow-float h-touch px-4`, Label text, accent icon (`Play`/`Pause`/`Check`), one line truncated with "…": "24:12 · Título", "Pausado · 24:12 · Título", "Concluída · Título" (clock `tabular-nums`). Sits in the FAB row above the tab bar, left of the FAB; on screens without the tab bar it sits at the bottom above the safe area. Enters with `animate-toast-in`. Tapping it opens Hoje; it has no controls of its own.
- **DurationDial:** 200px ring (12px `stroke-track` track, `stroke-accent` arc, round caps) with a `fill-surface stroke-accent` knob that grows to `scale-110` while dragged; minutes in Display at the centre. One turn = 60 min; past 60 the track turns `accent-tint`. Chips −5/+5/+15 below, primary button last.

### Quick block (Novo bloco)

Horizontal 4-hour `BlockTimeline` (`h-16 bg-surface-tint rounded-card`), hour ticks (`border-border-subtle`, Caption labels), existing events as `bg-surface-dim rounded-tag` bars, `accent` now line, and the new block in `bg-accent-tint border border-accent rounded-tag` with 4px `accent` edge handles. Live label "16:30–17:15 · 45 min" above (Body strong, `tabular-nums`). ‹ › move the window 2 h within the day; a clash shows "Choca com <título>" in Label `text-secondary` (warning only).

### Settings appearance

`AppearanceSection` embeds an inline full-width `SegmentedControl` (`role="radiogroup"`, options `Sistema`, `Claro`, `Escuro` with `Monitor`, `Sun`, `Moon` icons) inside the `Tema` card (`bg-surface rounded-card shadow-hairline`) instead of opening a separate picker sheet.

### Toast (undo)

App card at the **top** of the screen, below the safe area (`top: safe-area + gutter`), full width minus the gutters, above everything including open bottom sheets (`z-50`), so an error raised from a sheet stays readable: `bg-surface border border-border-subtle shadow-float rounded-card`, Body `text-primary` message, optional action as a text button in `text-accent-text` ("Desfazer", `hover:bg-accent-tint`). Drops in with `animate-toast-down` (180 ms). Closes after 6 s, paused while touched or focused. One toast at a time; a new one replaces the old.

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

- Keep indigo for primary actions/selection, emerald (`positive`) for completion/on-track states, and terracotta (`milestone`) for deadlines and the unified "now" line.
- Use tonal layering (`bg` → `surface-tint` → `surface` / `surface-dim`) paired with `shadow-hairline` for subtle structure.
- Keep generous whitespace and consistent 16px padding.

**Don't**

- Add heavy drop shadows to cards (only `shadow-hairline` on cards/rows, `shadow-fab` on FAB, and `shadow-float` on bottom sheets), unnecessary glassmorphism outside the tab bar, or unapproved accent colors.
- Use gradients outside the single named `bg-track-striped` exception (low-contrast diagonal stripes only on empty progress/timeline tracks).
- Paint entire card backgrounds in green, terracotta, or indigo.
- Use all-caps headers, emoji or decorative illustrations.
- Use magenta (`urgent-*`) for anything that isn't urgent.
