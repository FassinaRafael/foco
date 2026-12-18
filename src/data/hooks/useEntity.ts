import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { pickDayNote } from "../../domain/dayNote";
import type { CalendarEvent, Habit, ID, ISODate, Note, Project, Task } from "../types";

/*
 * One record by id. `undefined` = loading, `null` = not found.
 * (Dexie's `get` resolves to undefined for a missing id, which would look like loading.)
 */

export function useProject(id: ID | undefined): Project | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.projects.get(id)) ?? null) : null), [id]);
}

export function useTask(id: ID | undefined): Task | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.tasks.get(id)) ?? null) : null), [id]);
}

export function useNote(id: ID | undefined): Note | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.notes.get(id)) ?? null) : null), [id]);
}

/** The day note of `day` (outside the trash), `null` when it has none. */
export function useDayNote(day: ISODate | undefined): Note | null | undefined {
  return useLiveQuery(
    async () =>
      day
        ? (pickDayNote(await db.notes.filter((note) => note.day === day).toArray(), day) ?? null)
        : null,
    [day],
  );
}

export function useHabit(id: ID | undefined): Habit | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.habits.get(id)) ?? null) : null), [id]);
}

export function useEvent(id: ID | undefined): CalendarEvent | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.events.get(id)) ?? null) : null), [id]);
}
