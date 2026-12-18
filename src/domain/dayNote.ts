import type { FocusRecord, Habit, HabitLog, ID, ISODate, Note, Task } from "../data/types";
import { toDateKey } from "../lib/dates";
import { dayPlan, type DayPlan } from "./dashboard";

/**
 * Rules of the day note ("Nota do dia"): one note per day, offered on Hoje when the day closes or
 * in the evening, with a summary of what was done that day. Nothing here reads the clock.
 */

/** From this hour on, Hoje offers the day note even if the day is not closed. */
export const DAY_NOTE_EVENING_HOUR = 20;

type DayNoteCandidate = Pick<Note, "day" | "deletedAt" | "createdAt">;

/**
 * The note of `day`, outside the trash. With more than one (two tabs, a restored backup), the one
 * created first wins, so every screen opens the same note.
 */
export function pickDayNote<T extends DayNoteCandidate>(
  notes: readonly T[],
  day: ISODate,
): T | undefined {
  let picked: T | undefined;
  for (const note of notes) {
    if (note.day !== day || note.deletedAt !== undefined) continue;
    if (!picked || note.createdAt < picked.createdAt) picked = note;
  }
  return picked;
}

export type DayNoteSlot = "written" | "closed-prompt" | "evening-prompt" | "row";

/**
 * What Hoje's day card shows for the day note:
 * - "written": the note has text (its preview);
 * - "closed-prompt": the day is closed, so the invitation takes the place of "A seguir";
 * - "evening-prompt": from 20h, the invitation at the end of the card;
 * - "row": the quiet row at the end of the card.
 */
export function dayNoteSlot(input: {
  hasText: boolean;
  allDone: boolean;
  /** A focus session is on: the day card keeps it in view, so no closed-day invitation. */
  focusRunning: boolean;
  hour: number;
}): DayNoteSlot {
  if (input.hasText) return "written";
  if (input.allDone && !input.focusRunning) return "closed-prompt";
  if (input.allDone || input.hour >= DAY_NOTE_EVENING_HOUR) return "evening-prompt";
  return "row";
}

export interface DaySummaryItem {
  id: ID;
  title: string;
  kind: "task" | "habit";
}

export interface DaySummary {
  /** Same numbers as Hoje's ring for that day. */
  plan: DayPlan;
  tasksDone: number;
  habitsDone: number;
  focusMinutes: number;
  /** Tasks in the order they were finished, then habits in their list order. */
  items: DaySummaryItem[];
}

function localDay(iso: string | undefined): ISODate | undefined {
  if (!iso) return undefined;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? toDateKey(new Date(ms)) : undefined;
}

/**
 * What was done on `day`: top-level tasks finished that day (local day of `doneAt`), habits marked
 * that day and the minutes of the focus sessions that started that day.
 */
export function daySummary(
  tasks: readonly Task[],
  habits: readonly Habit[],
  habitLogs: readonly HabitLog[],
  focusRecords: readonly FocusRecord[],
  day: ISODate,
  today: ISODate,
): DaySummary {
  const doneTasks = tasks
    .filter((task) => !task.parentId && task.done && localDay(task.doneAt) === day)
    .sort((a, b) => (a.doneAt ?? "").localeCompare(b.doneAt ?? ""));
  const loggedIds = new Set(
    habitLogs.filter((log) => log.date === day).map((log) => log.habitId),
  );
  const doneHabits = habits.filter((habit) => loggedIds.has(habit.id));
  const focusMinutes = focusRecords
    .filter((record) => localDay(record.startedAt) === day)
    .reduce((sum, record) => sum + record.minutes, 0);

  return {
    plan: dayPlan(tasks, habits, habitLogs, day, today),
    tasksDone: doneTasks.length,
    habitsDone: doneHabits.length,
    focusMinutes,
    items: [
      ...doneTasks.map((task) => ({ id: task.id, title: task.title, kind: "task" as const })),
      ...doneHabits.map((habit) => ({ id: habit.id, title: habit.name, kind: "habit" as const })),
    ],
  };
}
