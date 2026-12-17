import type { ID, Task } from "../data/types";
import { fromDateKey } from "../lib/dates";

/** One-off reminder the server should schedule for a task, at local device time. */
export interface TaskReminderItem {
  taskId: ID;
  /** "2026-12-18T14:50", in the device's time zone. */
  at: string;
}

/** The server keeps at most this many task reminders per device: the nearest ones go. */
export const MAX_TASK_REMINDERS = 50;

/** Choices of the "Lembrar" row, in the order a tap cycles through them. */
export const REMIND_BEFORE_OPTIONS: ReadonlyArray<number | undefined> = [
  undefined,
  0,
  10,
  30,
  60,
];

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function formatRemindBefore(minutes: number | undefined): string {
  if (minutes === undefined) return "Não lembrar";
  if (minutes === 0) return "Na hora";
  if (minutes % 60 === 0) return `${minutes / 60} h antes`;
  return `${minutes} min antes`;
}

/** The option after `current`; a value outside the list starts over at "Não lembrar". */
export function nextRemindBefore(current: number | undefined): number | undefined {
  const index = REMIND_BEFORE_OPTIONS.indexOf(current);
  return REMIND_BEFORE_OPTIONS[(index + 1) % REMIND_BEFORE_OPTIONS.length];
}

/** Local "YYYY-MM-DDTHH:mm" of `date`, comparable as a string. */
export function localDateTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/** When the task's reminder fires, or null when it has none (no date, time or reminder). */
export function taskReminderAt(task: Task): string | null {
  if (task.remindBefore === undefined || task.remindBefore < 0 || !task.dueDate || !task.dueTime) {
    return null;
  }
  const time = TIME.exec(task.dueTime);
  if (!time) return null;
  const at = fromDateKey(task.dueDate);
  at.setHours(Number(time[1]), Number(time[2]) - task.remindBefore, 0, 0);
  return localDateTime(at);
}

/**
 * Reminders of open tasks still ahead of `now`, the nearest first (ties by id, so the result
 * is stable), capped at MAX_TASK_REMINDERS.
 */
export function buildTaskReminderPlan(
  tasks: ReadonlyArray<Task>,
  now: Date,
): TaskReminderItem[] {
  const current = localDateTime(now);
  const plan: TaskReminderItem[] = [];
  for (const task of tasks) {
    if (task.done) continue;
    const at = taskReminderAt(task);
    if (at && at > current) plan.push({ taskId: task.id, at });
  }
  plan.sort((a, b) =>
    a.at !== b.at ? (a.at < b.at ? -1 : 1) : a.taskId < b.taskId ? -1 : a.taskId > b.taskId ? 1 : 0,
  );
  return plan.slice(0, MAX_TASK_REMINDERS);
}
