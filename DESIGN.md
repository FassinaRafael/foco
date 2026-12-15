# DESIGN.md — Foco

Design system for **Foco**, a personal mobile-first PWA that combines tasks, calendar, projects, notes and habits. Apply these rules to every screen. All UI text is in **Brazilian Portuguese**.

---

## 1. Design principles

- **Calm, clean, modern minimalism.** The interface should feel quiet, organized and easy on the eyes.
- **Light base, one vivid accent.** Almost everything is neutral; indigo is the only color that pops.
- **Depth through tone, not shadow.** Layers are created by background → tinted section → white card.
- **Content first.** Generous spacing, clear type hierarchy, no decoration that doesn't carry meaning.
- **Mobile-first.** Design at 390×844; larger screens center the content in a max-width column (480px on tablet, 2-column layout from 1024px).

---

## 2. Color tokens

| Token            | Light                | Dark               | Use                                                                            |
| ---------------- | -------------------- | ------------------ | ------------------------------------------------------------------------------ |
| `bg`             | `#F7F8FA`            | `#111318`          | App background                                                                 |
| `surface-tint`   | `#EEF1F6`            | `#181B22`          | Grouped section containers, progress tracks, empty states                      |
| `surface`        | `#FFFFFF`            | `#1F232C`          | Cards, list rows, inputs, tab bar                                              |
| `text-primary`   | `#16181D`            | `#F1F3F6`          | Titles, body text                                                              |
| `text-secondary` | `#5A606B`            | `#9CA3B0`          | Labels, metadata, placeholders                                                 |
| `border-subtle`  | `#E4E7EC`            | `#2B303C`          | Only where a divider is truly needed (tab bar top, inputs, dark bottom sheets) |
| `control-off`    | `#C3C8D2`            | `#484F5E`          | Unchecked checkbox outlines, inactive dots                                     |
| `accent`         | `#5E6AD2`            | `#737EE6`          | Primary buttons, progress, selected states, completed checks                   |
| `accent-pressed` | `#4651B8`            | `#5E6AD2`          | Pressed/hover fill of accent buttons                                           |
| `accent-text`    | `#4651B8`            | `#A5AEFA`          | Accent text links, active tab, text/icons on `accent-tint`                     |
| `accent-tint`    | `#E3E6FA`            | `#252A47`          | Selected chip/row background, project tag, avatar background                   |
| `urgent-bg`      | `#FDE7F1`            | `#3D1829`          | Urgent/overdue tag background                                                  |
| `urgent-text`    | `#B0105D`            | `#F9A8D0`          | Urgent/overdue tag text                                                        |
| `scrim`          | `rgba(22,24,29,0.3)` | `rgba(0,0,0,0.55)` | Bottom sheet backdrop                                                          |
| `track`          | `#EEF1F6`            | `#2B303C`          | Progress ring track on `surface`                                               |
| `toast-bg`       | `#16181D`            | `#F1F3F6`          | High-contrast undo toast background                                            |
| `toast-text`     | `#FFFFFF`            | `#16181D`          | Undo toast message text                                                        |
| `toast-action`   | `#E3E6FA`            | `#4651B8`          | Undo toast action ("Desfazer")                                                 |

**Color rules**

- Supports **Sistema / Claro / Escuro** (user preference in Settings; `color-scheme` follows the active theme).
- Indigo is reserved for: primary action, progress indicators, completed checks, selected/active states. Never for decoration or large background areas.
- Magenta (`urgent-*`) appears **only** for urgency (overdue, due today). Never more than 2–3 per screen.
- No gradients, no colored shadows, no other accent colors.
- Text on `surface` or `surface-tint` always uses `text-primary`, `text-secondary`, or `accent-text` (WCAG AA in both light and dark).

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

## 5. Elevation

- Default: **no shadows**. Hierarchy = `bg` → `surface-tint` → `surface`.
- Only exceptions: FAB and bottom sheets may use a very soft shadow `0 8px 24px rgba(22,24,29,0.08)` in light mode (`0 8px 24px rgba(0,0,0,0.35)` + `1px` top `border-subtle` on bottom sheets in dark mode).

---

## 6. Components

### Section container

Tinted (`surface-tint`) box, 16px radius, 6px padding, label at top (Label style, `text-secondary`, 8px top / 10px left padding), white rows inside with 6px gaps.

### List row (task / habit)

White, 12px radius, 14px padding, horizontal layout: checkbox → name (Body, flex) → optional trailing tag or metadata. Min height 48px (touch target ≥ 44px).

### Checkboxes

- **Task:** 22px rounded square, 1.5px `control-off` outline. Checked: filled `accent`, white check, task text becomes `text-secondary` with strikethrough.
- **Habit:** 22px circle, same rules.

### Progress

- **Bar:** 6px tall, `surface-tint` track, `accent` fill, fully rounded.
- **Ring:** 7px stroke, `surface-tint` track, `accent` arc with rounded caps, value text beside it.

### Buttons

- **Primary:** `accent` fill, white text, 15px / 500, 48px tall, 12px radius.
- **Secondary:** `surface` fill, 1px `border-subtle`, `text-primary`.
- **Text link:** `accent-pressed` color, no underline.

### FAB (quick capture)

56×56, `accent` fill, 18px radius, white "+" line icon, bottom-right, 16px above the tab bar.

### Tags

12px / 600 text, 3px 8px padding, 6px radius.

- Neutral: `surface-tint` bg, `text-secondary` text.
- Project: `accent-tint` bg, `accent-pressed` text.
- Urgent: `urgent-bg` bg, `urgent-text` text.

### Chips / filters

Pill shape, 36px tall. Default: `surface` + `border-subtle`. Selected: `accent-tint` bg, `accent-pressed` text.

### Search / input

White, 12px radius, 1px `border-subtle`, 44px tall, line magnifier icon, placeholder in `text-secondary`. Focus: 1.5px `accent` border.

### Bottom tab bar

White, 1px `border-subtle` top divider, 5 tabs: **Hoje, Projetos, Notas, Hábitos, Ajustes**. Line icon + Caption label. Active: `accent`; inactive: `text-secondary`.

### Calendar / agenda

Vertical timeline. Time on the left (Label, `text-secondary`), white event card on the right. Current time = thin 1.5px `accent` line with a small dot.

### Week strip & heatmap (habits)

- Week strip: 7 circles (S T Q Q S S D). Done = `accent` fill; today = `accent` outline; future = `surface-tint`.
- Heatmap: small 12px squares, 3px gap, 4 shades from `surface-tint` to `accent`.

### Confirmation sheet

Destructive confirmations use a bottom sheet with the confirm button first and "Cancelar" (secondary) below. Focus starts on "Cancelar", so a stray Enter never confirms.

### Toast (undo)

Dark bar in light mode (`toast-bg`), light bar in dark mode (`toast-bg`), 12px radius, `toast-text` Body text, no shadow (the inverted tone already separates it). Optional action as a text button in `toast-action` ("Desfazer"). Full width minus the gutters; on screens with the tab bar it sits above the FAB. Closes after 6 s, paused while touched or focused. One toast at a time; a new one replaces the old.

### Empty states

Centered line icon in `control-off`, one short sentence in `text-secondary`, one secondary button. No illustrations.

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

- Keep indigo rare so it always means "action" or "progress".
- Use tonal layering for hierarchy.
- Keep generous whitespace and consistent 16px padding.

**Don't**

- Add shadows to cards, gradients, glassmorphism or extra accent colors.
- Use all-caps headers, emoji or decorative illustrations.
- Use magenta for anything that isn't urgent.
