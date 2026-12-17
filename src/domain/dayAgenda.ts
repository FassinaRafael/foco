import type { CalendarEvent, ISODate, Task } from "../data/types";
import { BLOCK_STEP, type MinuteRange } from "./blocks";
import {
  eventProgress,
  MIN_LAYOUT_MINUTES,
  minuteOfDay,
  type DayBlock,
  type EventProgress,
} from "./calendar";
import { layoutDayWithTasks, TASK_BLOCK_MINUTES } from "./calendarTasks";

/** Parts of the day the list is split into (same cut-offs as MedFlow's grade). */
export type DayPeriod = "Manhã" | "Tarde" | "Noite";

export type DayAgendaItem =
  /** `progress` is set while the event is happening (then the day has no "now" marker). */
  | { kind: "event"; startMin: number; block: DayBlock; progress: EventProgress | null }
  | { kind: "task"; startMin: number; task: Task }
  | { kind: "free"; startMin: number; range: MinuteRange }
  | { kind: "now"; startMin: number };

export interface DayAgendaSection {
  period: DayPeriod;
  items: DayAgendaItem[];
}

/** Free time is only offered between these hours. */
export const AGENDA_DAY_START = 8 * 60;
export const AGENDA_DAY_END = 22 * 60;
/** A gap shorter than this is not offered as free time. */
export const MIN_FREE_MINUTES = 60;

export function periodOf(minute: number): DayPeriod {
  if (minute < 12 * 60) return "Manhã";
  if (minute < 18 * 60) return "Tarde";
  return "Noite";
}

const KIND_ORDER: Record<DayAgendaItem["kind"], number> = { now: 0, event: 1, task: 2, free: 3 };

/** Gaps of at least `MIN_FREE_MINUTES` between `from` and `to` that no busy span covers. */
function freeRanges(busy: MinuteRange[], from: number, to: number): MinuteRange[] {
  const ranges: MinuteRange[] = [];
  let cursor = from;
  const sorted = [...busy].sort((a, b) => a.startMin - b.startMin);
  for (const span of sorted) {
    const gapEnd = Math.min(span.startMin, to);
    if (gapEnd - cursor >= MIN_FREE_MINUTES) ranges.push({ startMin: cursor, endMin: gapEnd });
    cursor = Math.max(cursor, span.endMin);
    if (cursor >= to) return ranges;
  }
  if (to - cursor >= MIN_FREE_MINUTES) ranges.push({ startMin: cursor, endMin: to });
  return ranges;
}

/**
 * The day as a list, MedFlow style: events and timed tasks in time order, split into
 * Manhã / Tarde / Noite, with the free gaps (08:00–22:00, 1 h or more) in between so a new
 * event can be created there, and a "now" marker on today. An event that is happening carries
 * its progress instead, and then there is no "now" marker (it would land after that event, as
 * if it were over). Past days offer no free time; today offers it only from the next quarter
 * hour. Empty periods are left out.
 */
export function buildDayAgenda(
  events: readonly CalendarEvent[],
  tasks: readonly Task[],
  day: ISODate,
  now: Date,
  today: ISODate,
): DayAgendaSection[] {
  const layout = layoutDayWithTasks(events, tasks, day, { now });
  const items: DayAgendaItem[] = [
    ...layout.events.map((block) => ({
      kind: "event" as const,
      startMin: block.topMin,
      block,
      progress: day === today ? eventProgress(block.event, now) : null,
    })),
    ...layout.tasks.map(({ task, block }) => ({
      kind: "task" as const,
      startMin: block.topMin,
      task,
    })),
  ];

  if (day >= today) {
    const busy: MinuteRange[] = [
      ...layout.events.map((block) => ({
        startMin: block.topMin,
        endMin: block.topMin + Math.max(block.heightMin, MIN_LAYOUT_MINUTES),
      })),
      ...layout.tasks.map(({ block }) => ({
        startMin: block.topMin,
        endMin: block.topMin + TASK_BLOCK_MINUTES,
      })),
    ];
    const nowMin = minuteOfDay(now);
    const from =
      day === today
        ? Math.max(AGENDA_DAY_START, Math.ceil(nowMin / BLOCK_STEP) * BLOCK_STEP)
        : AGENDA_DAY_START;
    for (const range of freeRanges(busy, from, AGENDA_DAY_END)) {
      items.push({ kind: "free", startMin: range.startMin, range });
    }
    const happening = items.some((item) => item.kind === "event" && item.progress !== null);
    if (day === today && !happening) items.push({ kind: "now", startMin: nowMin });
  }

  items.sort((a, b) => a.startMin - b.startMin || KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);

  const sections: DayAgendaSection[] = [];
  for (const item of items) {
    const period = periodOf(item.startMin);
    const last = sections[sections.length - 1];
    if (last && last.period === period) last.items.push(item);
    else sections.push({ period, items: [item] });
  }
  return sections;
}
