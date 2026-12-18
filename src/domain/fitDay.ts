import type { CalendarEvent, ID, ISODate, Task } from "../data/types";
import { eventMinuteRange, formatMinuteOfDay, parseMinuteOfDay, type MinuteRange } from "./blocks";
import { PLAN_DAY_END, TASK_SLOT_MIN } from "./dayPlanning";
import { compareTodayTasks } from "./todayTasks";

/** Rest kept after each event or task before the next fitted task starts. */
export const FIT_GAP = 10;
/** How long a task takes when it has no duration of its own. */
export const DEFAULT_TASK_MIN = 30;
/** The duration stepper on "Planejar o dia": 15 min to 4 h, in quarter hours. */
export const TASK_MIN_STEP = 15;
export const MIN_TASK_STEPS = 1;
export const MAX_TASK_STEPS = 16;
/** Fitted starts land on 5-minute marks: 14:05, never 14:07. */
const START_STEP = 5;
/** An event with no end blocks this much. */
const OPEN_EVENT_MIN = 15;

export interface FitItem {
  id: ID;
  minutes: number;
}

export interface FitPlacement {
  id: ID;
  startMin: number;
  endMin: number;
}

export interface FitResult {
  /** In the order the items came. */
  placed: FitPlacement[];
  /** Items with no room left before 22:00. */
  unplaced: ID[];
}

function ceilTo(minute: number, step: number): number {
  return Math.ceil(minute / step) * step;
}

export function minuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** How long a task takes on the plan: its own duration, or 30 min. */
export function taskMinutes(task: Pick<Task, "minutes">): number {
  return task.minutes ?? DEFAULT_TASK_MIN;
}

/** A task the foco fitted into today, and that still counts as fitted. */
export function isFittedToday(task: Task, today: ISODate): boolean {
  return (
    task.fitted === today &&
    task.dueDate === today &&
    task.dueTime !== undefined &&
    !task.done &&
    !task.parentId
  );
}

/**
 * What is already taken today: timed events (all-day ones take no time) and open tasks with a
 * time that the foco didn't fit (they take their own duration, or 30 min).
 */
export function dayBusy(
  todayEvents: readonly CalendarEvent[],
  tasks: readonly Task[],
  today: ISODate,
): MinuteRange[] {
  const busy: MinuteRange[] = [];
  for (const event of todayEvents) {
    if (event.allDay) continue;
    const range = eventMinuteRange(event);
    busy.push(
      range.endMin > range.startMin ? range : { ...range, endMin: range.startMin + OPEN_EVENT_MIN },
    );
  }
  for (const task of tasks) {
    if (task.parentId || task.done || task.dueDate !== today || !task.dueTime) continue;
    if (isFittedToday(task, today)) continue;
    const start = parseMinuteOfDay(task.dueTime);
    if (start === null) continue;
    busy.push({ startMin: start, endMin: start + (task.minutes ?? TASK_SLOT_MIN) });
  }
  return busy;
}

/** Each busy span blocks from its start to its end plus the rest after it. */
function blockedSpans(busy: readonly MinuteRange[]): MinuteRange[] {
  return busy.map((range) => ({
    startMin: range.startMin,
    endMin: Math.max(range.endMin, range.startMin) + FIT_GAP,
  }));
}

/**
 * Puts each item, in order, in the first spot from `fromMin` that is long enough, keeping
 * FIT_GAP after anything that ends before it. A task may end right where an event starts.
 * Nothing goes past `dayEnd` (22:00).
 */
export function fitDay(
  items: readonly FitItem[],
  busy: readonly MinuteRange[],
  fromMin: number,
  dayEnd: number = PLAN_DAY_END,
): FitResult {
  const blocked = blockedSpans(busy);
  const placed: FitPlacement[] = [];
  const unplaced: ID[] = [];
  const first = ceilTo(fromMin, START_STEP);

  for (const item of items) {
    blocked.sort((a, b) => a.startMin - b.startMin);
    let start = first;
    for (const range of blocked) {
      if (range.endMin <= start) continue;
      if (start + item.minutes <= range.startMin) break;
      start = ceilTo(range.endMin, START_STEP);
    }
    const end = start + item.minutes;
    if (end > dayEnd) {
      unplaced.push(item.id);
      continue;
    }
    placed.push({ id: item.id, startMin: start, endMin: end });
    blocked.push({ startMin: start, endMin: end + FIT_GAP });
  }
  return { placed, unplaced };
}

/**
 * Today's open tasks that "Encaixar no dia" can place: no time yet, or a time the foco gave
 * them earlier today (fitting again may move it).
 */
export function fitCandidatesToday(tasks: readonly Task[], today: ISODate): Task[] {
  return tasks
    .filter(
      (task) =>
        !task.parentId &&
        !task.done &&
        task.dueDate === today &&
        (!task.dueTime || isFittedToday(task, today)),
    )
    .sort(compareTodayTasks);
}

/**
 * Other starts a task of `minutes` could take: now, and right after each event or task (with
 * the rest), wherever it fits before 22:00. Earliest first, at most `limit`.
 */
export function fitStarts(
  minutes: number,
  busy: readonly MinuteRange[],
  fromMin: number,
  limit = 4,
  dayEnd: number = PLAN_DAY_END,
): number[] {
  const blocked = blockedSpans(busy);
  const first = ceilTo(fromMin, START_STEP);
  const candidates = [first, ...blocked.map((range) => ceilTo(range.endMin, START_STEP))]
    .filter((start) => start >= first && start + minutes <= dayEnd)
    .filter((start) =>
      blocked.every((range) => start + minutes <= range.startMin || start >= range.endMin),
    );
  return [...new Set(candidates)].sort((a, b) => a - b).slice(0, limit);
}

/** A start the person picked on the preview: a time ("16:00"), or null for no time. */
export type FitOverride = string | null;

export interface FitPreview extends FitResult {
  /** Tasks the person left with no time. */
  untimed: ID[];
}

/**
 * The day as "Encaixar no dia" shows it before saving: starts the person picked stay put, and
 * the other tasks fit around them and everything else.
 */
export function previewFit(
  items: readonly FitItem[],
  overrides: ReadonlyMap<ID, FitOverride>,
  busy: readonly MinuteRange[],
  fromMin: number,
): FitPreview {
  const picked: FitPlacement[] = [];
  const untimed: ID[] = [];
  for (const item of items) {
    if (!overrides.has(item.id)) continue;
    const time = overrides.get(item.id);
    const start = time ? parseMinuteOfDay(time) : null;
    if (start === null) untimed.push(item.id);
    else picked.push({ id: item.id, startMin: start, endMin: start + item.minutes });
  }
  const rest = items.filter((item) => !overrides.has(item.id));
  const auto = fitDay(rest, [...busy, ...picked], fromMin);
  const spots = new Map([...picked, ...auto.placed].map((spot) => [spot.id, spot]));
  return {
    placed: items.flatMap((item) => {
      const spot = spots.get(item.id);
      return spot ? [spot] : [];
    }),
    unplaced: auto.unplaced,
    untimed,
  };
}

/** One fitted task moved by a refit, with its time before and after. */
export interface RefitMove {
  id: ID;
  from: string;
  to: string;
}

export interface RefitPlan {
  /** Fitted tasks that ended before now and are still open. */
  late: ID[];
  /** New times; empty when nothing moves. */
  moves: RefitMove[];
  /** Late tasks with no room left today (they keep their old time). */
  unplaced: ID[];
}

/**
 * When a fitted task is still open after its time ended, the rest of the day is fitted again
 * from now: the late tasks first, then the fitted tasks still ahead, in their current order.
 * A fitted task under way stays where it is, and so does everything else on the day.
 * A task ahead never loses its place to a late one: a late task that would push one off the day
 * doesn't fit instead.
 */
export function planRefit(
  tasks: readonly Task[],
  todayEvents: readonly CalendarEvent[],
  now: Date,
  today: ISODate,
): RefitPlan {
  const nowMin = minuteOfDay(now);
  const late: { task: Task; start: number }[] = [];
  const ahead: { task: Task; start: number }[] = [];
  const busy = dayBusy(todayEvents, tasks, today);

  for (const task of tasks) {
    if (!isFittedToday(task, today)) continue;
    const start = parseMinuteOfDay(task.dueTime ?? "");
    if (start === null) continue;
    const end = start + taskMinutes(task);
    if (end <= nowMin) late.push({ task, start });
    else if (start <= nowMin) busy.push({ startMin: start, endMin: end });
    else ahead.push({ task, start });
  }
  const byStart = (a: { start: number }, b: { start: number }) => a.start - b.start;
  late.sort(byStart);
  ahead.sort(byStart);
  const lateIds = late.map(({ task }) => task.id);
  if (late.length === 0) return { late: [], moves: [], unplaced: [] };

  let tryLate = late;
  for (;;) {
    const items = [...tryLate, ...ahead].map(({ task }) => ({
      id: task.id,
      minutes: taskMinutes(task),
    }));
    const result = fitDay(items, busy, nowMin);
    const lostAhead = ahead.some(({ task }) => result.unplaced.includes(task.id));
    if (lostAhead && tryLate.length > 0) {
      tryLate = tryLate.slice(0, -1);
      continue;
    }
    if (lostAhead) return { late: lateIds, moves: [], unplaced: lateIds };

    const starts = new Map(result.placed.map((spot) => [spot.id, spot.startMin]));
    const moves: RefitMove[] = [];
    for (const { task, start } of [...tryLate, ...ahead]) {
      const next = starts.get(task.id);
      if (next === undefined || next === start) continue;
      moves.push({ id: task.id, from: task.dueTime ?? "", to: formatMinuteOfDay(next) });
    }
    const unplaced = lateIds.filter((id) => !starts.has(id));
    // Nothing late found a spot: the times stay, and Hoje says what didn't fit.
    if (unplaced.length === lateIds.length) return { late: lateIds, moves: [], unplaced };
    return { late: lateIds, moves, unplaced };
  }
}

/** "1 h 15", "45 min", "2 h": a duration as the stepper shows it. */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest}`;
}
