import type { Habit, HabitLog, ID, ISODate } from "../data/types";
import { addDaysToKey, fromDateKey } from "../lib/dates";
import { MOVE_WINDOW_DAYS, isWeekdayHabitOn, movedAwayTo } from "./habitMoves";

/** One recurring reminder the server should keep scheduled for this device. */
export interface ReminderPlanItem {
  habitId: ID;
  /** Five-field cron in the device's time zone, e.g. "30 7 * * 1,3,5". */
  cron: string;
  /** Last date (inclusive) on which the reminder must not fire. */
  skipUntil?: ISODate;
}

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Reminders for every active habit with a valid reminder time, sorted by habit id so the
 * result is stable (the app compares plans to decide whether to sync).
 */
export function buildReminderPlan(
  habits: ReadonlyArray<Habit>,
  logs: ReadonlyArray<HabitLog>,
  today: ISODate,
): ReminderPlanItem[] {
  const plan: ReminderPlanItem[] = [];
  for (const habit of habits) {
    if (habit.archived || !habit.reminderTime) continue;
    const time = TIME.exec(habit.reminderTime);
    if (!time) continue;
    const cron = buildCron(habit, Number(time[1]), Number(time[2]), today);
    if (!cron) continue;

    const skipUntil = computeSkipUntil(habit, logs, today);
    plan.push({ habitId: habit.id, cron, ...(skipUntil ? { skipUntil } : {}) });
  }
  return plan.sort((a, b) => (a.habitId < b.habitId ? -1 : a.habitId > b.habitId ? 1 : 0));
}

/**
 * Weekdays habits also ring on the weekday of a day moved in this coming week ("academia de
 * sexta vai para sábado" adds Saturday until it passes). A day moved away is left to
 * `skipUntil` on the day itself and to the service worker, which stays quiet on days the habit
 * isn't on.
 */
function buildCron(habit: Habit, hour: number, minute: number, today: ISODate): string | null {
  const { schedule } = habit;
  if (schedule.type === "weekdays") {
    const movedIn = (habit.moves ?? [])
      .filter((move) => move.to >= today && move.to <= addDaysToKey(today, MOVE_WINDOW_DAYS))
      .map((move) => fromDateKey(move.to).getDay());
    const days = [...new Set([...schedule.days, ...movedIn])]
      .filter((d) => d >= 0 && d <= 6)
      .sort((a, b) => a - b);
    if (days.length === 0) return null;
    return `${minute} ${hour} * * ${days.join(",")}`;
  }
  // daily, and timesPerWeek (reminded every day until the week's target is met)
  return `${minute} ${hour} * * *`;
}

function computeSkipUntil(
  habit: Habit,
  logs: ReadonlyArray<HabitLog>,
  today: ISODate,
): ISODate | undefined {
  const done = new Set(logs.filter((log) => log.habitId === habit.id).map((log) => log.date));

  if (habit.schedule.type === "timesPerWeek") {
    const monday = addDaysToKey(today, -((fromDateKey(today).getDay() + 6) % 7));
    const sunday = addDaysToKey(monday, 6);
    let count = 0;
    for (const date of done) if (date >= monday && date <= today) count += 1;
    if (count >= habit.schedule.count) return sunday;
  }

  if (
    habit.schedule.type === "weekdays" &&
    movedAwayTo(habit, today) !== undefined &&
    !isWeekdayHabitOn(habit, today)
  ) {
    return today;
  }

  return done.has(today) ? today : undefined;
}
