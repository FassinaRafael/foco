import { db } from "../db";
import type { ISODateTime } from "../types";
import { DEFAULT_AREAS } from "../defaultAreas";
import type { BackupData } from "../../lib/backup";

const TABLES = () => [
  db.areas,
  db.projects,
  db.tasks,
  db.notes,
  db.habits,
  db.habitLogs,
  db.habitCounts,
  db.events,
  db.focusSessions,
];

/** Every record, as one consistent snapshot. Used for export and for undo. */
export async function readAllData(): Promise<BackupData> {
  return db.transaction("r", TABLES(), async () => ({
    areas: await db.areas.orderBy("createdAt").toArray(),
    projects: await db.projects.toArray(),
    tasks: await db.tasks.toArray(),
    notes: await db.notes.toArray(),
    habits: await db.habits.toArray(),
    habitLogs: await db.habitLogs.toArray(),
    habitCounts: await db.habitCounts.toArray(),
    events: await db.events.toArray(),
    focusSessions: await db.focusSessions.toArray(),
  }));
}

/** Replaces everything with `data`, atomically: on any error nothing changes. */
export async function replaceAllData(data: BackupData): Promise<void> {
  await db.transaction("rw", TABLES(), async () => {
    await Promise.all(TABLES().map((table) => table.clear()));
    await db.areas.bulkAdd(data.areas);
    await db.projects.bulkAdd(data.projects);
    await db.tasks.bulkAdd(data.tasks);
    await db.notes.bulkAdd(data.notes);
    await db.habits.bulkAdd(data.habits);
    await db.habitLogs.bulkAdd(data.habitLogs);
    await db.habitCounts.bulkAdd(data.habitCounts);
    await db.events.bulkAdd(data.events);
    await db.focusSessions.bulkAdd(data.focusSessions);
  });
}

/**
 * Deletes every record (areas go back to the defaults). Returns the previous data so the
 * caller can offer undo.
 */
export async function clearAllData(): Promise<BackupData> {
  const previous = await readAllData();
  await db.transaction("rw", TABLES(), async () => {
    await Promise.all(TABLES().map((table) => table.clear()));
    await db.areas.bulkAdd([...DEFAULT_AREAS]);
  });
  return previous;
}

// Last export date: device-local preference (not part of the data, not in the backup).
const LAST_BACKUP_KEY = "foco_last_backup_v1";

export function getLastBackupAt(): ISODateTime | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

export function setLastBackupAt(value: ISODateTime): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, value);
  } catch {
    // Private mode or full storage: the date is only informative.
  }
}

// "Depois" on Hoje's backup card: device-local, not in the backup.
const BACKUP_SNOOZE_KEY = "foco_backup_snooze_v1";

export function getBackupSnoozedUntil(): ISODateTime | null {
  try {
    return localStorage.getItem(BACKUP_SNOOZE_KEY);
  } catch {
    return null;
  }
}

export function setBackupSnoozedUntil(value: ISODateTime): void {
  try {
    localStorage.setItem(BACKUP_SNOOZE_KEY, value);
  } catch {
    // Private mode: the card can show again on the next visit, which is harmless.
  }
}
