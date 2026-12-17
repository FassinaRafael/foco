import type { HabitMarkState } from "../../components/calendar/habitMarkText";
import { useHabitLogs, useHabits } from "../../data/hooks/useCollections";
import { setHabitDone } from "../../data/repositories/habitsRepo";
import type { CalendarEvent, Habit, HabitLog, ISODate } from "../../data/types";
import { eventHabitState, type EventHabitState } from "../../domain/eventHabits";
import { tapFeedback } from "../../lib/haptics";

/** What the agenda needs to show the habits linked to its events. */
export interface EventHabitData {
  habits: readonly Habit[];
  logs: readonly HabitLog[];
}

/** Habits and their logs; undefined while they load. */
export function useEventHabitData(): EventHabitData | undefined {
  const habits = useHabits();
  const logs = useHabitLogs();
  return habits && logs ? { habits, logs } : undefined;
}

/** Mark for a block reserved for a habit; undefined for an ordinary event. */
export function habitMarkOf(
  data: EventHabitData,
  event: CalendarEvent,
  today: ISODate,
): HabitMarkState | undefined {
  const state = eventHabitState(event, data.habits, data.logs, today);
  if (!state) return undefined;
  return state.done ? "done" : "pending";
}

/** The habit linked to the event, for the details' habit row; undefined for an ordinary event. */
export function habitStateOf(
  data: EventHabitData,
  event: CalendarEvent,
  today: ISODate,
): EventHabitState | undefined {
  return eventHabitState(event, data.habits, data.logs, today);
}

/** Marks the event's habit done (or not) on the event's day. */
export function toggleEventHabit(state: EventHabitState): void {
  tapFeedback();
  void setHabitDone(state.habitId, state.day, !state.done);
}

/** Shown instead of the button when the habit can't be marked from the event. */
export const HABIT_BLOCKED_LABELS: Record<NonNullable<EventHabitState["blockedBy"]>, string> = {
  future: "Marca no dia",
  archived: "Arquivado",
};
