import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { CalendarEvent, Habit, ID, Note, Project, Task } from "../types";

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

export function useHabit(id: ID | undefined): Habit | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.habits.get(id)) ?? null) : null), [id]);
}

export function useEvent(id: ID | undefined): CalendarEvent | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.events.get(id)) ?? null) : null), [id]);
}
