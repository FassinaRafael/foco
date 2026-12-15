import type { Habit, ISODate } from "../data/types";

/** Action id of the "Feito" button. */
export const DONE_ACTION = "done";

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
 * archived since the last sync, or it is already done today (the server may not know yet).
 */
export function buildReminderNotification(
  habit: Habit | undefined,
  doneToday: boolean,
  today: ISODate,
): ReminderNotification | null {
  if (!habit || habit.archived || doneToday) return null;
  return {
    title: habit.name,
    options: {
      body: "Hora do seu hábito.",
      tag: `habit-${habit.id}`,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      lang: "pt-BR",
      data: { url: `/habitos/${habit.id}`, habitId: habit.id, date: today },
      actions: [{ action: DONE_ACTION, title: "Feito" }],
    },
  };
}

/** The push body sent by api/reminders-deliver.ts, or null for anything else. */
export function parseReminderPush(text: string | undefined): { habitId: string } | null {
  if (!text) return null;
  try {
    const value: unknown = JSON.parse(text);
    if (
      typeof value === "object" &&
      value !== null &&
      "type" in value &&
      value.type === "habit-reminder" &&
      "habitId" in value &&
      typeof value.habitId === "string"
    ) {
      return { habitId: value.habitId };
    }
  } catch {
    // not JSON: ignore
  }
  return null;
}

export type NotificationTap =
  { kind: "markDone"; habitId: string; date: ISODate } | { kind: "open"; url: string };

/** What a tap on a reminder means: the "Feito" button marks the habit, anything else opens it. */
export function resolveNotificationTap(action: string, data: unknown): NotificationTap {
  const record = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
  const url = typeof record.url === "string" ? record.url : "/";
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
