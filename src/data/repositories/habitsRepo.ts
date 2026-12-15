import { db } from "../db";
import type { Habit, HabitLog, HabitSchedule, ID, ISODate } from "../types";
import { newId } from "../../lib/ids";
import { nowIso } from "./clock";

export interface NewHabit {
  name: string;
  schedule: HabitSchedule;
  reminderTime?: string;
  projectId?: ID;
}

export async function createHabit(input: NewHabit): Promise<Habit> {
  const habit: Habit = {
    id: newId(),
    name: input.name.trim(),
    schedule: input.schedule,
    archived: false,
    createdAt: nowIso(),
    ...(input.reminderTime ? { reminderTime: input.reminderTime } : {}),
    ...(input.projectId ? { projectId: input.projectId } : {}),
  };
  await db.habits.add(habit);
  return habit;
}

export type HabitPatch = Partial<
  Pick<Habit, "name" | "schedule" | "reminderTime" | "projectId" | "archived">
>;

/** `undefined` removes an optional field (reminder, project). */
export async function updateHabit(id: ID, patch: HabitPatch): Promise<void> {
  await db.habits.update(id, patch);
}

/** Marks a habit done or not done on a day. Idempotent (one log per habit per day). */
export async function setHabitDone(habitId: ID, date: ISODate, done: boolean): Promise<void> {
  await db.transaction("rw", db.habitLogs, async () => {
    const existing = await db.habitLogs.where("[habitId+date]").equals([habitId, date]).first();
    if (done && !existing) await db.habitLogs.add({ id: newId(), habitId, date });
    if (!done && existing) await db.habitLogs.delete(existing.id);
  });
}

export interface DeletedHabit {
  habit: Habit;
  logs: HabitLog[];
}

/** Deletes a habit and its logs. Returns a snapshot for `restoreHabit` (undo). */
export async function deleteHabit(id: ID): Promise<DeletedHabit | undefined> {
  return db.transaction("rw", db.habits, db.habitLogs, async () => {
    const habit = await db.habits.get(id);
    if (!habit) return undefined;
    const logs = await db.habitLogs.where("habitId").equals(id).toArray();
    await db.habitLogs.bulkDelete(logs.map((log) => log.id));
    await db.habits.delete(id);
    return { habit, logs };
  });
}

export async function restoreHabit(snapshot: DeletedHabit): Promise<void> {
  await db.transaction("rw", db.habits, db.habitLogs, async () => {
    await db.habits.put(snapshot.habit);
    await db.habitLogs.bulkPut(snapshot.logs);
  });
}
