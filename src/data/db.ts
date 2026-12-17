import { Dexie, type EntityTable } from "dexie";
import { DEFAULT_AREAS } from "./defaultAreas";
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
} from "./types";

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
  habitCounts!: EntityTable<HabitCount, "id">;
  events!: EntityTable<CalendarEvent, "id">;
  areas!: EntityTable<Area, "id">;
  focusSessions!: EntityTable<FocusRecord, "id">;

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

    // v2: project areas become records the user can create (they were a fixed list).
    this.version(2)
      .stores({ areas: "id, createdAt" })
      .upgrade((tx) => tx.table("areas").bulkAdd([...DEFAULT_AREAS]));

    // v3: daily counts of habits with a goal ("8 copos"); the HabitLog still means "day done".
    this.version(3).stores({ habitCounts: "id, habitId, &[habitId+date]" });

    // v4: sections inside a project. Projects gain optional `description`, `icon` and
    // `sections` (not indexed) and tasks an optional `sectionId`, indexed so deleting a section
    // finds its tasks. No data to move: old records simply have none of the new fields.
    this.version(4).stores({
      tasks: "id, dueDate, projectId, parentId, doneAt, sectionId, [projectId+dueDate], updatedAt",
    });

    // v5: history of finished focus sessions. Events also gain optional `repeat`,
    // `repeatUntil` and `skipDates` (not indexed): old events simply don't repeat.
    this.version(5).stores({ focusSessions: "id, startedAt" });

    // A brand-new database skips upgrades: give it the default areas too.
    this.on("populate", (tx) => tx.table("areas").bulkAdd([...DEFAULT_AREAS]));
  }
}

export const db = new FocoDB();
