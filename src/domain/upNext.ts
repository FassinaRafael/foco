import type { CalendarEvent, Task } from "../data/types";
import type { FocusTarget } from "./focusLaunch";
import { toDateKey } from "../lib/dates";
import { eventMinuteRange, formatMinuteOfDay, parseMinuteOfDay } from "./blocks";
import { PLAN_DAY_END } from "./dayPlanning";
import { eventsOnDay, localParts } from "./events";
import { clampFocusMinutes, FOCUS_MIN } from "./focus";
import { formatDuration, isFittedToday, minuteOfDay, taskMinutes } from "./fitDay";
import { compareTodayTasks } from "./todayTasks";

/**
 * Why a task is the one to do now:
 * - `slot`: its time (its own or the one "Encaixar o dia" gave it) covers now;
 * - `fits`: the most urgent loose task that fits in the free time before the next commitment;
 * - `urgent`: the most urgent loose task, though it doesn't fit;
 * - `later`: nothing loose is left, so the next task with a time today.
 */
export type UpNextReason = "slot" | "fits" | "urgent" | "later";

export type UpNext =
  | { kind: "event"; event: CalendarEvent; ongoing: boolean }
  | { kind: "task"; task: Task; overdue: boolean; reason: UpNextReason };

/** The free time from now to the next event or task with a time today (or to 22:00). */
export interface FreeTime {
  minutes: number;
  /** What comes next; absent when nothing else is on today's plan. */
  until?: { title: string; time: string };
}

const SOON_MS = 60 * 60_000;

function startMin(task: Task): number | null {
  return task.dueTime ? parseMinuteOfDay(task.dueTime) : null;
}

/** Overdue first (older days, then today's passed times), then today's loose tasks. */
function urgencyRank(task: Task, today: string): number {
  if (task.dueDate && task.dueDate < today) return 0;
  return task.dueTime ? 1 : 2;
}

/**
 * Free time from `now` until the next timed event or open task of today starts. An item
 * already under way doesn't count: it is what fills the time.
 */
export function freeTimeNow(tasks: Task[], events: CalendarEvent[], now: Date): FreeTime | null {
  const today = toDateKey(now);
  const nowMin = minuteOfDay(now);
  if (nowMin >= PLAN_DAY_END) return null;
  const starts: { min: number; title: string }[] = [];
  for (const event of eventsOnDay(events, today)) {
    if (event.allDay) continue;
    const range = eventMinuteRange(event);
    if (range.startMin > nowMin) starts.push({ min: range.startMin, title: event.title });
  }
  for (const task of tasks) {
    if (task.parentId || task.done || task.dueDate !== today) continue;
    const start = startMin(task);
    if (start !== null && start > nowMin) starts.push({ min: start, title: task.title });
  }
  starts.sort((a, b) => a.min - b.min);
  const next = starts.find((item) => item.min < PLAN_DAY_END);
  if (!next) return { minutes: PLAN_DAY_END - nowMin };
  return {
    minutes: next.min - nowMin,
    until: { title: next.title, time: formatMinuteOfDay(next.min) },
  };
}

/**
 * What to do now, in order: an ongoing event of today; the task whose time covers now;
 * the most urgent loose task (overdue, then today's without a time, by priority) that fits
 * before the next commitment, else the most urgent one; an event starting within 60
 * minutes; the next task with a time today. Subtasks never count. `skip` holds ids passed
 * over with "Agora não": they stay where they are and only leave this pick.
 */
export function pickUpNext(
  tasks: Task[],
  events: CalendarEvent[],
  now: Date,
  skip: ReadonlySet<string> = new Set(),
): UpNext | null {
  const today = toDateKey(now);
  const nowMs = now.getTime();
  const nowMin = minuteOfDay(now);
  const todayEvents = eventsOnDay(events, today).filter((event) => !skip.has(event.id));
  const open = tasks.filter((task) => !task.parentId && !task.done && !skip.has(task.id));

  const ongoing = todayEvents.find(
    (event) => event.end && Date.parse(event.start) <= nowMs && nowMs < Date.parse(event.end),
  );
  if (ongoing) return { kind: "event", event: ongoing, ongoing: true };

  const timedToday = open
    .filter((task) => task.dueDate === today && startMin(task) !== null)
    .sort(compareTodayTasks);
  const slot = timedToday.find((task) => {
    const start = startMin(task) ?? 0;
    return start <= nowMin && nowMin < start + taskMinutes(task);
  });
  if (slot) return { kind: "task", task: slot, overdue: false, reason: "slot" };

  const loose = open
    .filter((task) => {
      if (!task.dueDate || task.dueDate > today) return false;
      if (task.dueDate < today) return true;
      const start = startMin(task);
      return start === null || start + taskMinutes(task) <= nowMin;
    })
    .sort((a, b) => urgencyRank(a, today) - urgencyRank(b, today) || compareTodayTasks(a, b));
  const free = loose.length > 0 ? freeTimeNow(tasks, events, now) : null;
  const fitting = free ? loose.find((task) => taskMinutes(task) <= free.minutes) : undefined;
  const task = fitting ?? loose[0];
  if (task) {
    return {
      kind: "task",
      task,
      overdue: urgencyRank(task, today) < 2,
      reason: fitting ? "fits" : "urgent",
    };
  }

  const soon = todayEvents.find((event) => {
    const start = Date.parse(event.start);
    return start > nowMs && start - nowMs <= SOON_MS;
  });
  if (soon) return { kind: "event", event: soon, ongoing: false };

  const later = timedToday.find((task) => (startMin(task) ?? 0) > nowMin);
  if (later) return { kind: "task", task: later, overdue: false, reason: "later" };

  return null;
}

/** Title of a focus session started with nothing suggested. */
export const FREE_FOCUS_TITLE = "Foco";

/** The focus sheet's item for a suggestion; with none, a free session. */
export function upNextFocusTarget(next: UpNext | null): FocusTarget {
  if (!next) return { title: FREE_FOCUS_TITLE };
  if (next.kind === "event") {
    return {
      title: next.event.title,
      eventId: next.event.id,
      eventEnd: next.ongoing ? next.event.end : undefined,
    };
  }
  return { title: next.task.title, taskId: next.task.id };
}

/**
 * How long the focus for a suggestion starts at: the rest of a task's time slot, or its
 * duration cut to the free time. Null = no suggestion of its own (an ongoing event ends
 * with the event; the rest use the sheet's usual default).
 */
export function suggestedFocusMinutes(
  next: UpNext | null,
  free: FreeTime | null,
  now: Date,
): number | null {
  if (!next || next.kind === "event") return null;
  const { task } = next;
  if (next.reason === "slot") {
    const start = startMin(task) ?? minuteOfDay(now);
    return clampFocusMinutes(start + taskMinutes(task) - minuteOfDay(now));
  }
  if (next.reason === "fits" && free && free.minutes >= FOCUS_MIN) {
    return clampFocusMinutes(Math.min(taskMinutes(task), free.minutes));
  }
  return clampFocusMinutes(taskMinutes(task));
}

/** "Encaixada para agora · 17:50 às 18:20", the line above the suggestion's title. */
export function upNextReasonText(next: UpNext, now: Date): string {
  if (next.kind === "event") {
    const start = localParts(next.event.start).time;
    if (next.ongoing) {
      return next.event.end
        ? `Acontecendo agora · ${start} às ${localParts(next.event.end).time}`
        : "Acontecendo agora";
    }
    return `Às ${start} · começa em ${formatDuration(
      Math.max(1, Math.round((Date.parse(next.event.start) - now.getTime()) / 60_000)),
    )}`;
  }
  const { task } = next;
  const today = toDateKey(now);
  if (next.reason === "slot" || next.reason === "later") {
    const start = startMin(task) ?? 0;
    const range = `${formatMinuteOfDay(start)} às ${formatMinuteOfDay(start + taskMinutes(task))}`;
    if (next.reason === "later") return `A seguir · ${range}`;
    return `${isFittedToday(task, today) ? "Encaixada para agora" : "Para agora"} · ${range}`;
  }
  const urgency =
    task.dueDate && task.dueDate < today
      ? "Atrasada"
      : task.dueTime
        ? `Era às ${task.dueTime}`
        : "Vence hoje";
  return next.reason === "fits" ? `${urgency} · cabe agora` : urgency;
}

/** "40 min livres até Academia, às 18:30", or how long an ongoing event still runs. */
export function freeTimeText(next: UpNext | null, free: FreeTime | null, now: Date): string | null {
  if (next?.kind === "event" && next.ongoing && next.event.end) {
    const left = Math.max(1, Math.ceil((Date.parse(next.event.end) - now.getTime()) / 60_000));
    return `Faltam ${formatDuration(left)}. O foco termina junto com o evento.`;
  }
  if (!free || free.minutes <= 0) return null;
  const amount = `${formatDuration(free.minutes)} ${free.minutes === 1 ? "livre" : "livres"}`;
  const until = free.until
    ? `${amount} até ${free.until.title}, às ${free.until.time}`
    : `${amount} até as ${formatMinuteOfDay(PLAN_DAY_END)}`;
  if (next?.kind === "task" && next.reason === "urgent") {
    return `${until}. A tarefa leva ${formatDuration(taskMinutes(next.task))}.`;
  }
  return until;
}

/** "Ler capítulo de testes, 19:40": what the sheet suggests after the current pick. */
export function upNextLabel(next: UpNext, now: Date): string {
  if (next.kind === "event") return `${next.event.title}, ${localParts(next.event.start).time}`;
  const { task } = next;
  return task.dueTime && task.dueDate === toDateKey(now)
    ? `${task.title}, ${task.dueTime}`
    : task.title;
}
