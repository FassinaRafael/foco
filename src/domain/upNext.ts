import type { CalendarEvent, Task } from "../data/types";
import type { FocusTarget } from "./focusLaunch";
import { toDateKey } from "../lib/dates";
import { eventsOnDay, localParts } from "./events";

export type UpNext =
  | { kind: "event"; event: CalendarEvent; ongoing: boolean }
  | { kind: "task"; task: Task; overdue: boolean };

const SOON_MS = 60 * 60_000;

function byCreated(a: Task, b: Task): number {
  return a.createdAt.localeCompare(b.createdAt);
}

/**
 * What to focus on now, in order: an ongoing event of today; the earliest open task of
 * today whose time has not passed; an event of today starting within 60 minutes; the
 * oldest overdue task; the first open task of today without a time. Subtasks never count.
 */
export function pickUpNext(tasks: Task[], events: CalendarEvent[], now: Date): UpNext | null {
  const today = toDateKey(now);
  const nowMs = now.getTime();
  const nowTime = localParts(now.toISOString()).time;
  const todayEvents = eventsOnDay(events, today);
  const open = tasks.filter((task) => !task.parentId && !task.done);

  const ongoing = todayEvents.find(
    (event) => event.end && Date.parse(event.start) <= nowMs && nowMs < Date.parse(event.end),
  );
  if (ongoing) return { kind: "event", event: ongoing, ongoing: true };

  const timed = open
    .filter((task) => task.dueDate === today && task.dueTime && task.dueTime >= nowTime)
    .sort((a, b) => (a.dueTime ?? "").localeCompare(b.dueTime ?? "") || byCreated(a, b));
  if (timed[0]) return { kind: "task", task: timed[0], overdue: false };

  const soon = todayEvents.find((event) => {
    const start = Date.parse(event.start);
    return start > nowMs && start - nowMs <= SOON_MS;
  });
  if (soon) return { kind: "event", event: soon, ongoing: false };

  const overdue = open
    .filter((task) => task.dueDate && task.dueDate < today)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? "") || byCreated(a, b));
  if (overdue[0]) return { kind: "task", task: overdue[0], overdue: true };

  const untimed = open.filter((task) => task.dueDate === today && !task.dueTime).sort(byCreated);
  if (untimed[0]) return { kind: "task", task: untimed[0], overdue: false };

  return null;
}

/** Title of a focus session started with nothing suggested (the "Focar" shortcut). */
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
