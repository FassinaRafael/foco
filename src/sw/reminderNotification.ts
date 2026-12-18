import type { Habit, ISODate, Task } from "../data/types";
import { isHabitScheduledOn } from "../domain/habits";
import { localDateTime, taskReminderAt } from "../domain/taskReminders";

/** Full-color logo shown as the notification's large icon. */
export const NOTIFICATION_ICON = "/icons/icon-192.png";
/**
 * Small icon in the status bar and notification header. Android paints it from the alpha channel
 * only, so it must be the white logo glyph on a transparent background: an opaque PNG shows up as
 * a white square.
 */
export const NOTIFICATION_BADGE = "/icons/badge-96.png";

/** Action id of the "Feito" button. */
export const DONE_ACTION = "done";
/** Action id of the "Concluir" button on task reminders. */
export const COMPLETE_TASK_ACTION = "complete-task";

export interface ReminderNotificationData {
  url: string;
  habitId: string;
  /** Day the reminder is for: "Feito" marks this day, even if tapped after midnight. */
  date: ISODate;
}

export interface ReminderNotification {
  title: string;
  /** `actions` is missing from TypeScript's NotificationOptions but supported on Android. */
  options: NotificationOptions & {
    data: ReminderNotificationData;
    actions: { action: string; title: string }[];
  };
}

/**
 * What to show for a habit reminder push, or null to stay silent: the habit was deleted or
 * archived since the last sync, it is already done today (the server may not know yet), or
 * today is a "dias da semana" habit's day moved to another day (or a day it was moved in on
 * that already passed, still on the server's schedule).
 */
export function buildReminderNotification(
  habit: Habit | undefined,
  doneToday: boolean,
  today: ISODate,
): ReminderNotification | null {
  if (!habit || habit.archived || doneToday) return null;
  if (habit.schedule.type === "weekdays" && !isHabitScheduledOn(habit, today)) return null;
  return {
    title: habit.name,
    options: {
      body: "Hora do seu hábito.",
      tag: `habit-${habit.id}`,
      icon: NOTIFICATION_ICON,
      badge: NOTIFICATION_BADGE,
      lang: "pt-BR",
      data: { url: `/habitos/${habit.id}`, habitId: habit.id, date: today },
      actions: [{ action: DONE_ACTION, title: "Feito" }],
    },
  };
}

export interface TaskReminderNotification {
  title: string;
  options: NotificationOptions & {
    data: { url: string; taskId: string };
    actions: { action: string; title: string }[];
  };
}

/** How far a task reminder may be from its time and still show (queue delay plus jitter). */
const TASK_EARLY_MS = 5 * 60 * 1000;
const TASK_LATE_MS = 75 * 60 * 1000;

/**
 * What to show for a task reminder push, or null to stay silent: the task was deleted or done,
 * lost its reminder, or was moved to another time since the server was told.
 */
export function buildTaskReminderNotification(
  task: Task | undefined,
  now: Date,
): TaskReminderNotification | null {
  if (!task || task.done) return null;
  const at = taskReminderAt(task);
  if (!at) return null;
  const earliest = localDateTime(new Date(now.getTime() - TASK_LATE_MS));
  const latest = localDateTime(new Date(now.getTime() + TASK_EARLY_MS));
  if (at < earliest || at > latest) return null;
  return {
    title: task.title,
    options: {
      body: task.remindBefore ? `Às ${task.dueTime}.` : `Agora, às ${task.dueTime}.`,
      tag: `task-${task.id}`,
      icon: NOTIFICATION_ICON,
      badge: NOTIFICATION_BADGE,
      lang: "pt-BR",
      data: { url: `/tarefas/${task.id}`, taskId: task.id },
      actions: [{ action: COMPLETE_TASK_ACTION, title: "Concluir" }],
    },
  };
}

export type ReminderPush = { kind: "habit"; habitId: string } | { kind: "task"; taskId: string };

/** The push body sent by api/reminders-deliver.ts, or null for anything else. */
export function parseReminderPush(text: string | undefined): ReminderPush | null {
  if (!text) return null;
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null || !("type" in value)) return null;
    if (
      value.type === "habit-reminder" &&
      "habitId" in value &&
      typeof value.habitId === "string"
    ) {
      return { kind: "habit", habitId: value.habitId };
    }
    if (value.type === "task-reminder" && "taskId" in value && typeof value.taskId === "string") {
      return { kind: "task", taskId: value.taskId };
    }
  } catch {
    // not JSON: ignore
  }
  return null;
}

export type NotificationTap =
  | { kind: "markDone"; habitId: string; date: ISODate }
  | { kind: "completeTask"; taskId: string }
  | { kind: "open"; url: string };

/**
 * What a tap on a reminder means: "Feito" marks the habit, "Concluir" completes the task,
 * anything else opens it.
 */
export function resolveNotificationTap(action: string, data: unknown): NotificationTap {
  const record = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
  const url = typeof record.url === "string" ? record.url : "/";
  if (action === COMPLETE_TASK_ACTION && typeof record.taskId === "string") {
    return { kind: "completeTask", taskId: record.taskId };
  }
  if (
    action === DONE_ACTION &&
    typeof record.habitId === "string" &&
    typeof record.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.date)
  ) {
    return { kind: "markDone", habitId: record.habitId, date: record.date };
  }
  return { kind: "open", url };
}
