import { db } from "../db";
import type { Habit, HabitSchedule, ID, ISODate } from "../types";
import { newId } from "../../lib/ids";
import { nowIso } from "./clock";

export interface NewHabit {
  name: string;
  schedule: HabitSchedule;
  reminderTime?: string;
}

export async function createHabit(input: NewHabit): Promise<Habit> {
  const habit: Habit = {
    id: newId(),
    name: input.name.trim(),
    schedule: input.schedule,
    archived: false,
    createdAt: nowIso(),
    ...(input.reminderTime ? { reminderTime: input.reminderTime } : {}),
  };
  await db.habits.add(habit);
  return habit;
}

export type HabitPatch = Partial<Pick<Habit, "name" | "schedule" | "reminderTime" | "archived">>;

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
