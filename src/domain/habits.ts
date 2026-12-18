import type { Habit, HabitLog, ISODate } from "../data/types";
import { addDaysToKey, fromDateKey, toDateKey } from "../lib/dates";
import { isWeekdayHabitOn, movedAwayTo } from "./habitMoves";

/** "day" for daily/weekdays habits, "week" for times-per-week habits. */
export type StreakUnit = "day" | "week";

export interface HabitStats {
  /** Consecutive scheduled days (or weeks that hit the target) up to today. Today pending never breaks it. */
  currentStreak: number;
  bestStreak: number;
  streakUnit: StreakUnit;
  /** Distinct days with a completion. */
  totalDone: number;
  /** 0–100 over the last 30 days, measured against what the schedule asked for. */
  completionRate: number;
  /** "2026-12" for the month with most completions, null without logs. */
  bestMonthKey: string | null;
}

const COMPLETION_WINDOW_DAYS = 30;

export function isHabitScheduledOn(habit: Habit, date: ISODate): boolean {
  if (habit.archived) return false;
  const { schedule } = habit;
  if (schedule.type === "weekdays") return isWeekdayHabitOn(habit, date);
  return true;
}

export function computeHabitStats(
  habit: Habit,
  logs: ReadonlyArray<HabitLog>,
  today: ISODate,
): HabitStats {
  const done = new Set(logs.filter((log) => log.habitId === habit.id).map((log) => log.date));
  const dates = [...done].filter((date) => date <= today).sort();
  const first = dates[0];

  const streaks =
    habit.schedule.type === "timesPerWeek"
      ? weekStreaks(done, first, today, habit.schedule.count)
      : dayStreaks(done, first, today, (date) => isScheduledDay(habit, date));

  return {
    ...streaks,
    streakUnit: habit.schedule.type === "timesPerWeek" ? "week" : "day",
    totalDone: dates.length,
    completionRate: completionRate(habit, done, today),
    bestMonthKey: bestMonth(dates),
  };
}

/** Like isHabitScheduledOn, but ignores `archived` (stats of archived habits stay meaningful). */
function isScheduledDay(habit: Habit, date: ISODate): boolean {
  return isHabitScheduledOn({ ...habit, archived: false }, date);
}

function dayStreaks(
  done: ReadonlySet<ISODate>,
  first: ISODate | undefined,
  today: ISODate,
  scheduled: (date: ISODate) => boolean,
): { currentStreak: number; bestStreak: number } {
  if (!first) return { currentStreak: 0, bestStreak: 0 };

  let best = 0;
  let run = 0;
  let current = 0;
  for (let date = first; date <= today; date = addDaysToKey(date, 1)) {
    if (!scheduled(date)) continue;
    if (done.has(date)) {
      run += 1;
    } else if (date !== today) {
      run = 0;
    }
    best = Math.max(best, run);
    current = run;
  }
  return { currentStreak: current, bestStreak: best };
}

function weekStreaks(
  done: ReadonlySet<ISODate>,
  first: ISODate | undefined,
  today: ISODate,
  target: number,
): { currentStreak: number; bestStreak: number } {
  if (!first) return { currentStreak: 0, bestStreak: 0 };

  const currentWeek = startOfWeekKey(today);
  let best = 0;
  let run = 0;
  for (let week = startOfWeekKey(first); week <= currentWeek; week = addDaysToKey(week, 7)) {
    const count = countInRange(done, week, minKey(addDaysToKey(week, 6), today));
    if (count >= target) {
      run += 1;
    } else if (week !== currentWeek) {
      run = 0;
    }
    best = Math.max(best, run);
  }
  return { currentStreak: run, bestStreak: best };
}

function completionRate(habit: Habit, done: ReadonlySet<ISODate>, today: ISODate): number {
  const createdOn = toDateKey(new Date(habit.createdAt));
  const windowStart = maxKey(addDaysToKey(today, -(COMPLETION_WINDOW_DAYS - 1)), createdOn);
  if (windowStart > today) return 0;

  if (habit.schedule.type === "timesPerWeek") {
    const days = daysBetween(windowStart, today) + 1;
    const expected = (habit.schedule.count * days) / 7;
    const count = countInRange(done, windowStart, today);
    return expected === 0 ? 0 : Math.min(100, Math.round((count / expected) * 100));
  }

  let expected = 0;
  let hit = 0;
  for (let date = windowStart; date <= today; date = addDaysToKey(date, 1)) {
    if (!isScheduledDay(habit, date)) continue;
    if (done.has(date)) {
      expected += 1;
      hit += 1;
    } else if (date !== today) {
      expected += 1; // today still pending does not count against the rate
    }
  }
  return expected === 0 ? 0 : Math.round((hit / expected) * 100);
}

function bestMonth(sortedDates: readonly ISODate[]): string | null {
  const counts = new Map<string, number>();
  for (const date of sortedDates) {
    const month = date.slice(0, 7); // date keys are local "YYYY-MM-DD", so this is safe
    counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [month, count] of counts) {
    if (count > bestCount) {
      best = month;
      bestCount = count;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Day view of habits: what counts on a day, order, progress of the week.

export interface WeekTarget {
  /** Completions this week (Monday to `date`, inclusive). */
  done: number;
  target: number;
}

/** Weekly progress of a times-per-week habit up to `date`; null for other schedules. */
export function weekProgress(
  habit: Habit,
  logs: ReadonlyArray<HabitLog>,
  date: ISODate,
): WeekTarget | null {
  if (habit.schedule.type !== "timesPerWeek") return null;
  const done = habitDates(habit.id, logs);
  return { done: countInRange(done, startOfWeekKey(date), date), target: habit.schedule.count };
}

/**
 * Whether the habit is still asked for on `date`. Like `isHabitScheduledOn`, except that a
 * times-per-week habit stops counting once the week's target was reached on earlier days
 * (it still counts on a day it was done, so a done day never disappears).
 */
export function isHabitDueOn(habit: Habit, logs: ReadonlyArray<HabitLog>, date: ISODate): boolean {
  if (!isHabitScheduledOn(habit, date)) return false;
  if (habit.schedule.type !== "timesPerWeek") return true;
  const done = habitDates(habit.id, logs);
  if (done.has(date)) return true;
  const weekStart = startOfWeekKey(date);
  if (date === weekStart) return true;
  return countInRange(done, weekStart, addDaysToKey(date, -1)) < habit.schedule.count;
}

/** Habits that count on `date`: due (`isHabitDueOn`) and already created by then. */
export function habitsDueOn(
  habits: ReadonlyArray<Habit>,
  logs: ReadonlyArray<HabitLog>,
  date: ISODate,
): Habit[] {
  return habits.filter((habit) => createdOn(habit) <= date && isHabitDueOn(habit, logs, date));
}

/** How many of the habits that count on `date` were done that day. */
export function habitDayCounts(
  habits: ReadonlyArray<Habit>,
  logs: ReadonlyArray<HabitLog>,
  date: ISODate,
): { done: number; total: number } {
  const due = habitsDueOn(habits, logs, date);
  const doneIds = new Set(logs.filter((log) => log.date === date).map((log) => log.habitId));
  return { done: due.filter((habit) => doneIds.has(habit.id)).length, total: due.length };
}

export interface TopStreak {
  habit: Habit;
  stats: HabitStats;
}

/**
 * Habit with the longest current streak (ties: best record, then creation order). Day-based
 * habits win; weekly ones are used only when every active habit is times-per-week.
 * Null without active habits.
 */
export function pickTopStreak(
  habits: ReadonlyArray<Habit>,
  logs: ReadonlyArray<HabitLog>,
  today: ISODate,
): TopStreak | null {
  const active = habits.filter((habit) => !habit.archived);
  const all = active.map((habit) => ({ habit, stats: computeHabitStats(habit, logs, today) }));
  const dayBased = all.filter((item) => item.stats.streakUnit === "day");
  const pool = dayBased.length > 0 ? dayBased : all;
  let top: TopStreak | null = null;
  for (const item of pool) {
    if (
      !top ||
      item.stats.currentStreak > top.stats.currentStreak ||
      (item.stats.currentStreak === top.stats.currentStreak &&
        item.stats.bestStreak > top.stats.bestStreak)
    ) {
      top = item;
    }
  }
  return top;
}

/**
 * Order of a day's habit list: open first, done last; inside each group by reminder time
 * (habits without one last), then by creation.
 */
export function sortHabitsForDay(
  habits: ReadonlyArray<Habit>,
  doneIds: ReadonlySet<string>,
): Habit[] {
  return [...habits].sort((a, b) => {
    const doneDiff = Number(doneIds.has(a.id)) - Number(doneIds.has(b.id));
    if (doneDiff !== 0) return doneDiff;
    const timeA = a.reminderTime ?? "99:99";
    const timeB = b.reminderTime ?? "99:99";
    if (timeA !== timeB) return timeA < timeB ? -1 : 1;
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
  });
}

/**
 * State of one day in a habit's calendar:
 * - `done`: logged that day;
 * - `future`: after today;
 * - `off`: not on the schedule, or before the habit existed;
 * - `missed`: a scheduled past day without a log (daily / specific days only);
 * - `open`: today still pending, or any day of a times-per-week habit (no single day is owed);
 * - `moved`: a day of the schedule moved to another day just once (never a miss).
 */
export type HabitDayStatus = "done" | "future" | "off" | "missed" | "open" | "moved";

export function habitDayStatus(
  habit: Habit,
  logs: ReadonlyArray<HabitLog>,
  date: ISODate,
  today: ISODate,
): HabitDayStatus {
  if (logs.some((log) => log.habitId === habit.id && log.date === date)) return "done";
  if (movedAwayTo(habit, date) !== undefined && !isScheduledDay(habit, date)) return "moved";
  if (date > today) return "future";
  if (date < createdOn(habit) || !isScheduledDay(habit, date)) return "off";
  if (habit.schedule.type === "timesPerWeek" || date === today) return "open";
  return "missed";
}

/** First day of the habit's history: its creation day or an earlier backfilled log. */
export function firstHabitDay(habit: Habit, logs: ReadonlyArray<HabitLog>): ISODate {
  let first = createdOn(habit);
  for (const log of logs) {
    if (log.habitId === habit.id && (first === "" || log.date < first)) first = log.date;
  }
  return first;
}

function habitDates(habitId: string, logs: ReadonlyArray<HabitLog>): Set<ISODate> {
  return new Set(logs.filter((log) => log.habitId === habitId).map((log) => log.date));
}

/** Local day the habit was created ("" when `createdAt` is invalid, so it never hides days). */
function createdOn(habit: Habit): ISODate {
  const ms = Date.parse(habit.createdAt);
  return Number.isFinite(ms) ? toDateKey(new Date(ms)) : "";
}

/** Monday of the week that contains `date`. */
function startOfWeekKey(date: ISODate): ISODate {
  const offset = (fromDateKey(date).getDay() + 6) % 7;
  return addDaysToKey(date, -offset);
}

function countInRange(done: ReadonlySet<ISODate>, from: ISODate, to: ISODate): number {
  let count = 0;
  for (const date of done) if (date >= from && date <= to) count += 1;
  return count;
}

function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 86_400_000);
}

function minKey(a: ISODate, b: ISODate): ISODate {
  return a < b ? a : b;
}

function maxKey(a: ISODate, b: ISODate): ISODate {
  return a > b ? a : b;
}
