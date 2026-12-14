import { Dexie, type EntityTable } from "dexie";
import type { CalendarEvent, Habit, HabitLog, Note, Project, Task } from "./types";

/**
 * IndexedDB schema. Never edit an existing version: add `db.version(n + 1)`
 * with an `.upgrade()` when the schema changes (CLAUDE.md, rule 4).
 *
 * Note: IndexedDB cannot index booleans. `done`, `pinned` and `archived` are
 * filtered in memory (or via compound queries on other fields) instead.
 */
export class FocoDB extends Dexie {
  projects!: EntityTable<Project, "id">;
  tasks!: EntityTable<Task, "id">;
  notes!: EntityTable<Note, "id">;
  habits!: EntityTable<Habit, "id">;
  habitLogs!: EntityTable<HabitLog, "id">;
  events!: EntityTable<CalendarEvent, "id">;

  constructor(name = "foco") {
    super(name);

    this.version(1).stores({
      projects: "id, status, area, dueDate, updatedAt",
      tasks: "id, dueDate, projectId, parentId, doneAt, [projectId+dueDate], updatedAt",
      notes: "id, projectId, updatedAt",
      habits: "id, createdAt",
      habitLogs: "id, habitId, date, &[habitId+date]",
      events: "id, start",
    });
  }
}

export const db = new FocoDB();
