import type { Habit, HabitCount, HabitGoal, HabitLog, ISODate } from "../data/types";
import { nextCountOnTap } from "../domain/habitGoal";
import { computeHabitStats, weekProgress } from "../domain/habits";
import { formatHabitRowCaption } from "./formatters";

/** "de 8 copos", "de 8". */
export function formatHabitGoal(goal: HabitGoal): string {
  return goal.unit ? `de ${goal.amount} ${goal.unit}` : `de ${goal.amount}`;
}

/** "3 de 8 copos", "3 de 8". */
export function formatHabitCount(count: number, goal: HabitGoal): string {
  return `${count} ${formatHabitGoal(goal)}`;
}

/** Count of each habit with a goal on `date`. */
export function habitCountsOn(
  counts: ReadonlyArray<HabitCount>,
  date: ISODate,
): Map<string, number> {
  return new Map(
    counts.filter((item) => item.date === date).map((item) => [item.habitId, item.count]),
  );
}

export interface HabitRowModel {
  done: boolean;
  streakLabel: string;
  /** Present for habits with a goal: what the counter shows and the count after a tap. */
  counter?: { count: number; goal: number; label: string; next: number };
}

/** Data of a habit row in a day's list (Hábitos, Hoje, project): done state, caption, counter. */
export function buildHabitRowModel(
  habit: Habit,
  logs: ReadonlyArray<HabitLog>,
  countsToday: ReadonlyMap<string, number>,
  today: ISODate,
): HabitRowModel {
  const done = logs.some((log) => log.habitId === habit.id && log.date === today);
  const stats = computeHabitStats(habit, logs, today);
  const caption = formatHabitRowCaption(
    stats.currentStreak,
    stats.streakUnit,
    weekProgress(habit, logs, today),
  );
  if (!habit.goal) return { done, streakLabel: caption };

  // A day marked done without counts (old log, calendar) shows the goal as reached.
  const count = countsToday.get(habit.id) ?? (done ? habit.goal.amount : 0);
  const countText = formatHabitCount(count, habit.goal);
  const reached = count >= habit.goal.amount;
  return {
    done,
    streakLabel: `${countText} · ${caption}`,
    counter: {
      count,
      goal: habit.goal.amount,
      label: `${reached ? "Desfazer 1 em" : "Adicionar 1 em"} ${habit.name} (${countText})`,
      next: nextCountOnTap(count, habit.goal),
    },
  };
}
