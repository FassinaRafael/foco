import type {
  CalendarEvent,
  Habit,
  HabitLog,
  HabitSchedule,
  ID,
  ISODate,
  RepeatRule,
} from "../data/types";
import { localParts } from "./events";

/**
 * Repetition that matches a habit's days, offered when a block is reserved for it: every day,
 * or the habit's weekdays. "N vezes por semana" has no fixed days, so it gets none.
 */
export function habitRepeatRule(schedule: HabitSchedule): RepeatRule | undefined {
  if (schedule.type === "daily") return { type: "daily", interval: 1 };
  if (schedule.type === "weekdays" && schedule.days.length > 0) {
    return { type: "weekly", interval: 1, days: [...schedule.days].sort((a, b) => a - b) };
  }
  return undefined;
}

/** State of the habit linked to an event (or one day of a repeating event). */
export interface EventHabitState {
  habitId: ID;
  name: string;
  /** Local day of the event; marking the habit marks this day. */
  day: ISODate;
  /** The habit has a log on `day`. */
  done: boolean;
  /** The day has come (a future day can't be marked yet) and the habit is not archived. */
  canMark: boolean;
  /** Why it can't be marked; absent when it can. */
  blockedBy?: "future" | "archived";
}

/**
 * The habit linked to an event, with its state on the event's day. Undefined when the event has
 * no habit or the habit was deleted (the event then reads as an ordinary one).
 */
export function eventHabitState(
  event: Pick<CalendarEvent, "habitId" | "start">,
  habits: readonly Habit[],
  logs: readonly HabitLog[],
  today: ISODate,
): EventHabitState | undefined {
  if (!event.habitId) return undefined;
  const habit = habits.find((item) => item.id === event.habitId);
  if (!habit) return undefined;
  const day = localParts(event.start).date;
  const blockedBy = day > today ? "future" : habit.archived ? "archived" : undefined;
  return {
    habitId: habit.id,
    name: habit.name,
    day,
    done: logs.some((log) => log.habitId === habit.id && log.date === day),
    canMark: blockedBy === undefined,
    ...(blockedBy ? { blockedBy } : {}),
  };
}
