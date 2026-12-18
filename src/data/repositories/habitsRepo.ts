import { db } from "../db";
import { clampHabitCount, isGoalReached } from "../../domain/habitGoal";
import type { Habit, HabitCount, HabitGoal, HabitLog, HabitSchedule, ID, ISODate } from "../types";
import { newId } from "../../lib/ids";
import { nowIso, todayKey } from "./clock";
import { markRestored } from "../../lib/recentlyRestored";

export interface NewHabit {
  name: string;
  schedule: HabitSchedule;
  reminderTime?: string;
  goal?: HabitGoal;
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
    ...(input.goal ? { goal: input.goal } : {}),
    ...(input.projectId ? { projectId: input.projectId } : {}),
  };
  await db.habits.add(habit);
  return habit;
}

export type HabitPatch = Partial<
  Pick<Habit, "name" | "schedule" | "reminderTime" | "goal" | "projectId" | "archived">
>;

/**
 * `undefined` removes an optional field (reminder, goal, project). A new goal re-checks today's
 * count against it (6 copos turns done when the goal drops from 8 to 5); past days stay as they were.
 */
export async function updateHabit(id: ID, patch: HabitPatch): Promise<void> {
  await db.transaction("rw", db.habits, db.habitLogs, db.habitCounts, async () => {
    await db.habits.update(id, patch);
    if (!patch.goal) return;
    const today = todayKey();
    const record = await db.habitCounts.where("[habitId+date]").equals([id, today]).first();
    if (record) await writeDone(id, today, isGoalReached(record.count, patch.goal));
  });
}

/**
 * Marks a habit done or not done on a day. Idempotent (one log per habit per day).
 * With a goal: done raises the day's count to the goal (never lowers it); not done clears the day.
 */
export async function setHabitDone(habitId: ID, date: ISODate, done: boolean): Promise<void> {
  await db.transaction("rw", db.habits, db.habitLogs, db.habitCounts, async () => {
    const habit = await db.habits.get(habitId);
    if (habit?.goal) {
      const current = await readCount(habitId, date);
      await writeCount(habitId, date, done ? Math.max(current, habit.goal.amount) : 0, habit.goal);
      return;
    }
    await writeDone(habitId, date, done);
  });
}

/**
 * Sets the count of a habit with a goal on a day (clamped to 0–999; 0 removes the record) and
 * keeps the HabitLog in step: the day is done when the count reaches the goal.
 * Habits without a goal are left alone.
 */
export async function setHabitCount(habitId: ID, date: ISODate, count: number): Promise<void> {
  await db.transaction("rw", db.habits, db.habitLogs, db.habitCounts, async () => {
    const habit = await db.habits.get(habitId);
    if (!habit?.goal) return;
    await writeCount(habitId, date, count, habit.goal);
  });
}

async function readCount(habitId: ID, date: ISODate): Promise<number> {
  const record = await db.habitCounts.where("[habitId+date]").equals([habitId, date]).first();
  return record?.count ?? 0;
}

/** Inside a transaction over habitLogs and habitCounts. */
async function writeCount(habitId: ID, date: ISODate, count: number, goal: HabitGoal) {
  const value = clampHabitCount(count);
  const existing = await db.habitCounts.where("[habitId+date]").equals([habitId, date]).first();
  if (value === 0) {
    if (existing) await db.habitCounts.delete(existing.id);
  } else if (existing) {
    await db.habitCounts.update(existing.id, { count: value });
  } else {
    await db.habitCounts.add({ id: newId(), habitId, date, count: value });
  }
  await writeDone(habitId, date, isGoalReached(value, goal));
}

/** Inside a transaction over habitLogs. */
async function writeDone(habitId: ID, date: ISODate, done: boolean) {
  const existing = await db.habitLogs.where("[habitId+date]").equals([habitId, date]).first();
  if (done && !existing) await db.habitLogs.add({ id: newId(), habitId, date });
  if (!done && existing) await db.habitLogs.delete(existing.id);
}

export interface DeletedHabit {
  habit: Habit;
  logs: HabitLog[];
  counts: HabitCount[];
}

/** Deletes a habit with its logs and counts. Returns a snapshot for `restoreHabit` (undo). */
export async function deleteHabit(id: ID): Promise<DeletedHabit | undefined> {
  return db.transaction("rw", db.habits, db.habitLogs, db.habitCounts, async () => {
    const habit = await db.habits.get(id);
    if (!habit) return undefined;
    const logs = await db.habitLogs.where("habitId").equals(id).toArray();
    const counts = await db.habitCounts.where("habitId").equals(id).toArray();
    await db.habitLogs.bulkDelete(logs.map((log) => log.id));
    await db.habitCounts.bulkDelete(counts.map((count) => count.id));
    await db.habits.delete(id);
    return { habit, logs, counts };
  });
}

export async function restoreHabit(snapshot: DeletedHabit): Promise<void> {
  markRestored([snapshot.habit.id]);
  await db.transaction("rw", db.habits, db.habitLogs, db.habitCounts, async () => {
    await db.habits.put(snapshot.habit);
    await db.habitLogs.bulkPut(snapshot.logs);
    await db.habitCounts.bulkPut(snapshot.counts);
  });
}
