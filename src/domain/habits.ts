import type { Habit, HabitLog, ISODate } from "../data/types";
import { addDaysToKey, fromDateKey, toDateKey } from "../lib/dates";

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
  if (schedule.type === "weekdays") return schedule.days.includes(fromDateKey(date).getDay());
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
