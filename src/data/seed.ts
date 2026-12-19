import { db } from "./db";
import { DEFAULT_AREAS } from "./defaultAreas";
import type {
  Area,
  CalendarEvent,
  FocusRecord,
  Habit,
  HabitCount,
  HabitLog,
  ISODate,
  Note,
  Project,
  Task,
  VaultLink,
} from "./types";
import { addDaysToKey, fromDateKey } from "../lib/dates";
import {
  MOCK_TODAY,
  mockEvents,
  mockHabitLogs,
  mockHabits,
  mockNotes,
  mockProjects,
  mockTasks,
} from "../mocks/data";

export interface SeedData {
  areas: Area[];
  projects: Project[];
  tasks: Task[];
  notes: Note[];
  habits: Habit[];
  habitLogs: HabitLog[];
  habitCounts: HabitCount[];
  events: CalendarEvent[];
  /** Always empty: the example has no focus history. */
  focusSessions: FocusRecord[];
  /** Always empty: the example was never sent to an Obsidian vault. */
  vaultLinks: VaultLink[];
}

/**
 * Example data from src/mocks, moved so that MOCK_TODAY lands on `today`.
 * Keeps the demo meaningful on any day (overdue, today, upcoming).
 */
export function buildSeed(today: ISODate): SeedData {
  const offset = Math.round(
    (fromDateKey(today).getTime() - fromDateKey(MOCK_TODAY).getTime()) / 86_400_000,
  );
  const day = (key: ISODate): ISODate => addDaysToKey(key, offset);
  const stamp = (iso: string): string => {
    const date = new Date(iso);
    date.setDate(date.getDate() + offset);
    return date.toISOString();
  };
  const optionalDay = (key: ISODate | undefined) => (key ? { dueDate: day(key) } : {});

  return {
    areas: [...DEFAULT_AREAS],
    projects: mockProjects.map((p) => ({
      ...p,
      ...optionalDay(p.dueDate),
      createdAt: stamp(p.createdAt),
      updatedAt: stamp(p.updatedAt),
    })),
    tasks: mockTasks.map((t) => ({
      ...t,
      ...optionalDay(t.dueDate),
      ...(t.doneAt ? { doneAt: stamp(t.doneAt) } : {}),
      createdAt: stamp(t.createdAt),
      updatedAt: stamp(t.updatedAt),
    })),
    notes: mockNotes.map((n) => ({
      ...n,
      createdAt: stamp(n.createdAt),
      updatedAt: stamp(n.updatedAt),
    })),
    habits: mockHabits.map((h) => ({ ...h, createdAt: stamp(h.createdAt) })),
    habitLogs: mockHabitLogs.map((l) => ({ ...l, date: day(l.date) })),
    habitCounts: [],
    events: mockEvents.map((e) => ({
      ...e,
      start: stamp(e.start),
      ...(e.end ? { end: stamp(e.end) } : {}),
    })),
    focusSessions: [],
    vaultLinks: [],
  };
}

/** True when the user has no data at all. */
export async function isDatabaseEmpty(): Promise<boolean> {
  const counts = await Promise.all([
    db.projects.count(),
    db.tasks.count(),
    db.notes.count(),
    db.habits.count(),
    db.events.count(),
  ]);
  return counts.every((count) => count === 0);
}

/** Loads the example data. Does nothing if there is any data, so it never mixes with real data. */
export async function loadSeed(today: ISODate): Promise<boolean> {
  return db.transaction(
    "rw",
    [db.areas, db.projects, db.tasks, db.notes, db.habits, db.habitLogs, db.habitCounts, db.events],
    async () => {
      if (!(await isDatabaseEmpty())) return false;
      const seed = buildSeed(today);
      // The example projects use the default areas: bring back any the user deleted.
      const existing = new Set(await db.areas.toCollection().primaryKeys());
      await db.areas.bulkAdd(DEFAULT_AREAS.filter((area) => !existing.has(area.id)));
      await db.projects.bulkAdd(seed.projects);
      await db.tasks.bulkAdd(seed.tasks);
      await db.notes.bulkAdd(seed.notes);
      await db.habits.bulkAdd(seed.habits);
      await db.habitLogs.bulkAdd(seed.habitLogs);
      await db.habitCounts.bulkAdd(seed.habitCounts);
      await db.events.bulkAdd(seed.events);
      return true;
    },
  );
}
