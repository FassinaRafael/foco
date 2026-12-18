import type { Habit, HabitLog, HabitMove, ISODate } from "../data/types";
import { addDaysToKey, fromDateKey, toDateKey } from "../lib/dates";

/**
 * Moving one day of a "dias da semana" habit to another day, just that time ("a academia de
 * sexta vai para sábado"). The habit keeps its days; `Habit.moves` lists the exceptions:
 * - the day moved away (`from`) stops counting, so it is never a miss;
 * - the day it went to (`to`) counts as a normal scheduled day (done adds, not done breaks).
 * A move goes up to `MOVE_WINDOW_DAYS` after its day, never to the past, never to a day that
 * already has the habit. A day of this week that went by without it can still be moved.
 */

/** How far a day can go: the next 6 days. Also how far back a missed day can be moved. */
export const MOVE_WINDOW_DAYS = 6;

/** Only habits on specific weekdays can move a day ("todo dia" and "N vezes" have nowhere to go). */
export function canMoveHabitDays(habit: Habit): boolean {
  return !habit.archived && habit.schedule.type === "weekdays" && habit.schedule.days.length > 0;
}

/** Day the habit's `date` went to, if it was moved away. */
export function movedAwayTo(habit: Pick<Habit, "moves">, date: ISODate): ISODate | undefined {
  return habit.moves?.find((move) => move.from === date)?.to;
}

/** Original day of the habit on `date`, if `date` got it from a move. */
export function movedInFrom(habit: Pick<Habit, "moves">, date: ISODate): ISODate | undefined {
  return habit.moves?.find((move) => move.to === date)?.from;
}

/**
 * Whether a "dias da semana" habit is asked for on `date`, with its moves: its own weekdays
 * minus the days moved away, plus the days moved in. Ignores `archived`.
 */
export function isWeekdayHabitOn(habit: Habit, date: ISODate): boolean {
  if (habit.schedule.type !== "weekdays") return false;
  if (movedInFrom(habit, date) !== undefined) return true;
  return (
    habit.schedule.days.includes(fromDateKey(date).getDay()) &&
    movedAwayTo(habit, date) === undefined
  );
}

/**
 * The moves after moving the habit's day `from` to `to`. Moving a day that came from a move
 * changes that move (the original day stays the source), and bringing it back to its original
 * day removes the move. Sorted by original day.
 */
export function applyHabitMove(
  moves: readonly HabitMove[] | undefined,
  from: ISODate,
  to: ISODate,
): HabitMove[] {
  const list = [...(moves ?? [])];
  const index = list.findIndex((move) => move.to === from);
  const current = list[index];
  if (!current) {
    if (from !== to) list.push({ from, to });
  } else if (current.from === to) {
    list.splice(index, 1);
  } else {
    list[index] = { from: current.from, to };
  }
  return list.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
}

function isDone(habit: Habit, logs: readonly HabitLog[], date: ISODate): boolean {
  return logs.some((log) => log.habitId === habit.id && log.date === date);
}

function createdOn(habit: Habit): ISODate {
  const ms = Date.parse(habit.createdAt);
  return Number.isFinite(ms) ? toDateKey(new Date(ms)) : "";
}

/**
 * Days of the habit that can be moved: scheduled, not done, from `MOVE_WINDOW_DAYS` back (a
 * day that went by without it) to `MOVE_WINDOW_DAYS` ahead. In date order.
 */
export function habitMoveSources(
  habit: Habit,
  logs: readonly HabitLog[],
  today: ISODate,
): ISODate[] {
  if (!canMoveHabitDays(habit)) return [];
  const created = createdOn(habit);
  const days: ISODate[] = [];
  for (let offset = -MOVE_WINDOW_DAYS; offset <= MOVE_WINDOW_DAYS; offset += 1) {
    const date = addDaysToKey(today, offset);
    if (date < created || !isWeekdayHabitOn(habit, date) || isDone(habit, logs, date)) continue;
    days.push(date);
  }
  return days;
}

/**
 * Whether the habit's `date` can be moved (from an event of that day): one of its days, not
 * done, and at most `MOVE_WINDOW_DAYS` in the past.
 */
export function canMoveHabitDayFrom(
  habit: Habit,
  logs: readonly HabitLog[],
  date: ISODate,
  today: ISODate,
): boolean {
  return (
    canMoveHabitDays(habit) &&
    date >= addDaysToKey(today, -MOVE_WINDOW_DAYS) &&
    date >= createdOn(habit) &&
    isWeekdayHabitOn(habit, date) &&
    !isDone(habit, logs, date)
  );
}

/**
 * Day the move sheet starts on: today when it still waits, else the last day that went by
 * without it, else the next one. Undefined when nothing can move.
 */
export function defaultHabitMoveSource(
  habit: Habit,
  logs: readonly HabitLog[],
  today: ISODate,
): ISODate | undefined {
  const sources = habitMoveSources(habit, logs, today);
  if (sources.includes(today)) return today;
  const past = sources.filter((date) => date < today);
  if (past.length > 0) return past[past.length - 1];
  return sources[0];
}

export interface HabitMoveTarget {
  date: ISODate;
  /** The habit is already on this day ("já tem"): it can't be picked. */
  taken: boolean;
}

/** The days `from` can go to: the next `MOVE_WINDOW_DAYS`, today or later. */
export function habitMoveTargets(habit: Habit, from: ISODate, today: ISODate): HabitMoveTarget[] {
  const targets: HabitMoveTarget[] = [];
  for (let offset = 1; offset <= MOVE_WINDOW_DAYS; offset += 1) {
    const date = addDaysToKey(from, offset);
    if (date < today) continue;
    targets.push({ date, taken: isWeekdayHabitOn(habit, date) });
  }
  return targets;
}

export type HabitMoveCheck =
  { ok: true } | { ok: false; error: "notMovable" | "done" | "notScheduled" | "past" | "taken" };

/**
 * Whether `from` can go to `to`. Bringing a moved day back to its original day is always fine
 * (it undoes the move); any other day must be today or later and free of the habit.
 */
export function checkHabitMove(
  habit: Habit,
  logs: readonly HabitLog[],
  from: ISODate,
  to: ISODate,
  today: ISODate,
): HabitMoveCheck {
  if (!canMoveHabitDays(habit)) return { ok: false, error: "notMovable" };
  if (!isWeekdayHabitOn(habit, from)) return { ok: false, error: "notScheduled" };
  if (isDone(habit, logs, from)) return { ok: false, error: "done" };
  if (movedInFrom(habit, from) === to) return { ok: true };
  if (to < today) return { ok: false, error: "past" };
  if (to === from || isWeekdayHabitOn(habit, to)) return { ok: false, error: "taken" };
  return { ok: true };
}

/**
 * Moves still worth showing on the habit ("Voltar para sexta"): the new day is today or later
 * and not done yet.
 */
export function pendingHabitMoves(
  habit: Habit,
  logs: readonly HabitLog[],
  today: ISODate,
): HabitMove[] {
  return (habit.moves ?? []).filter((move) => move.to >= today && !isDone(habit, logs, move.to));
}

/** Habits whose `date` was moved away, with where it went (Hoje shows them apart, not counted). */
export function habitsMovedAwayOn(
  habits: readonly Habit[],
  date: ISODate,
): { habit: Habit; to: ISODate }[] {
  return habits.flatMap((habit) => {
    if (habit.archived || habit.schedule.type !== "weekdays") return [];
    const to = movedAwayTo(habit, date);
    if (to === undefined || isWeekdayHabitOn(habit, date)) return [];
    return [{ habit, to }];
  });
}

/**
 * What happens to the habit when a one-day event linked to it changes day from `oldDay` to
 * `newDay` in the event form:
 * - `move`: the habit goes along (`from` is the habit's day now, the event's old day);
 * - `taken`: the new day already has the habit, so the form doesn't save;
 * - `none`: the habit stays (not a "dias da semana" habit, the old day isn't one of its days or
 *   was already done, or the new day is in the past): the event moves alone.
 */
export type EventHabitMovePlan =
  { kind: "move"; from: ISODate; to: ISODate } | { kind: "taken" } | { kind: "none" };

export function planEventHabitMove(
  habit: Habit | undefined,
  logs: readonly HabitLog[],
  oldDay: ISODate,
  newDay: ISODate,
  today: ISODate,
): EventHabitMovePlan {
  if (!habit || oldDay === newDay) return { kind: "none" };
  const check = checkHabitMove(habit, logs, oldDay, newDay, today);
  if (check.ok) return { kind: "move", from: oldDay, to: newDay };
  if (check.error === "taken" && newDay !== oldDay) return { kind: "taken" };
  return { kind: "none" };
}
