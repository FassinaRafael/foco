import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { isDatabaseEmpty } from "../seed";
import type {
  Area,
  CalendarEvent,
  FocusRecord,
  Habit,
  HabitCount,
  HabitLog,
  Note,
  Project,
  Task,
} from "../types";

/*
 * Live lists. `undefined` means "still loading"; pages render nothing until data arrives.
 * Lists are small (personal app), so pages filter in memory with domain functions.
 */

export function useProjects(): Project[] | undefined {
  return useLiveQuery(() => db.projects.toArray(), []);
}

export function useTasks(): Task[] | undefined {
  return useLiveQuery(() => db.tasks.toArray(), []);
}

export function useNotes(): Note[] | undefined {
  return useLiveQuery(() => db.notes.toArray(), []);
}

export function useHabits(): Habit[] | undefined {
  return useLiveQuery(() => db.habits.orderBy("createdAt").toArray(), []);
}

/** Daily counts of habits with a goal (partial ones included). */
export function useHabitCounts(): HabitCount[] | undefined {
  return useLiveQuery(() => db.habitCounts.toArray(), []);
}

export function useHabitLogs(): HabitLog[] | undefined {
  return useLiveQuery(() => db.habitLogs.toArray(), []);
}

export function useEvents(): CalendarEvent[] | undefined {
  return useLiveQuery(() => db.events.orderBy("start").toArray(), []);
}

/** Focus sessions that started on or after `from` (ISO), oldest first. */
export function useFocusRecordsSince(from: string): FocusRecord[] | undefined {
  return useLiveQuery(
    () => db.focusSessions.where("startedAt").aboveOrEqual(from).sortBy("startedAt"),
    [from],
  );
}

/** True when there is no data at all (offers the example data). */
export function useIsDatabaseEmpty(): boolean | undefined {
  return useLiveQuery(() => isDatabaseEmpty(), []);
}

/** Project areas in creation order. */
export function useAreas(): Area[] | undefined {
  return useLiveQuery(() => db.areas.orderBy("createdAt").toArray(), []);
}
