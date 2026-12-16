import type { HabitGoal } from "../data/types";

/**
 * Rules of habits with a daily goal ("8 copos"). The day is done when the count reaches the
 * goal; the count can go past it (10 of 8) but never below 0 or above HABIT_COUNT_MAX.
 */

export const HABIT_GOAL_MIN = 2;
export const HABIT_COUNT_MAX = 999;
export const HABIT_GOAL_DEFAULT = 8;

export function clampHabitCount(count: number): number {
  if (!Number.isFinite(count)) return 0;
  return Math.max(0, Math.min(HABIT_COUNT_MAX, Math.round(count)));
}

export function clampHabitGoal(amount: number): number {
  if (!Number.isFinite(amount)) return HABIT_GOAL_DEFAULT;
  return Math.max(HABIT_GOAL_MIN, Math.min(HABIT_COUNT_MAX, Math.round(amount)));
}

export function isGoalReached(count: number, goal: HabitGoal): boolean {
  return count >= goal.amount;
}

/**
 * Count after a tap on a habit row: +1 until the goal; once reached, the tap undoes one
 * (like unchecking a checkbox, without wiping the day).
 */
export function nextCountOnTap(count: number, goal: HabitGoal): number {
  return clampHabitCount(isGoalReached(count, goal) ? count - 1 : count + 1);
}
