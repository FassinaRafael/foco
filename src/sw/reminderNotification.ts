import type { Habit } from "../data/types";

export interface ReminderNotification {
  title: string;
  options: NotificationOptions & { data: { url: string } };
}

/**
 * What to show for a habit reminder push, or null to stay silent: the habit was deleted or
 * archived since the last sync, or it is already done today (the server may not know yet).
 */
export function buildReminderNotification(
  habit: Habit | undefined,
  doneToday: boolean,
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
      data: { url: `/habitos/${habit.id}` },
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
