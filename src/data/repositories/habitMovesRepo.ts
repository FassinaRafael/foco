import { db } from "../db";
import type { CalendarEvent, Habit, ID, ISODate } from "../types";
import { applyHabitMove, checkHabitMove } from "../../domain/habitMoves";
import { findOccurrence, localParts, shiftEventDays } from "../../domain/events";
import { fromDateKey } from "../../lib/dates";
import { newId } from "../../lib/ids";
import { markRestored } from "../../lib/recentlyRestored";
import { todayKey } from "./clock";
import type { EventPatch } from "./eventsRepo";

/** What a move changed, to undo it with `undoHabitMove`. */
export interface HabitMoveSnapshot {
  habit: Habit;
  /** Events as they were before the move (changed or deleted by it). */
  events: CalendarEvent[];
  /** Events the move created (the copy of a repeating event's day). */
  createdIds: ID[];
}

export interface MoveHabitDayOptions {
  /** Take the habit's events of that day along (default true). */
  moveEvents?: boolean;
  /** Minutes to move the events' start (and end) on top of the change of day. */
  shiftMinutes?: number;
}

const MINUTE_MS = 60_000;

function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 86_400_000);
}

/** The event's times on another day, keeping the local times, plus `shiftMinutes`. */
function movedTimes(
  event: Pick<CalendarEvent, "start" | "end" | "allDay">,
  days: number,
  shiftMinutes: number,
): Pick<CalendarEvent, "start" | "end" | "allDay"> {
  const times = shiftEventDays(event, days);
  if (times.allDay || shiftMinutes === 0) return times;
  const shift = (iso: string) => new Date(Date.parse(iso) + shiftMinutes * MINUTE_MS).toISOString();
  return { start: shift(times.start), ...(times.end ? { end: shift(times.end) } : {}) };
}

async function loadMovableHabit(habitId: ID, from: ISODate, to: ISODate): Promise<Habit> {
  const habit = await db.habits.get(habitId);
  if (!habit) throw new Error("Hábito não encontrado.");
  const logs = await db.habitLogs.where("habitId").equals(habitId).toArray();
  const check = checkHabitMove(habit, logs, from, to, todayKey());
  if (!check.ok) throw new Error(`Não dá para mover este dia (${check.error}).`);
  return habit;
}

function withMoves(habit: Habit, from: ISODate, to: ISODate): Habit {
  const moves = applyHabitMove(habit.moves, from, to);
  const next: Habit = { ...habit, moves };
  if (moves.length === 0) delete next.moves;
  return next;
}

/**
 * Removes the day `day` from a repeating event's skipped days (the copy made for a move came
 * back). Returns the series as it was, or undefined when there was nothing to change.
 */
async function unskipSeriesDay(seriesId: ID, day: ISODate): Promise<CalendarEvent | undefined> {
  const series = await db.events.get(seriesId);
  if (!series?.skipDates?.includes(day)) return undefined;
  const rest = series.skipDates.filter((skipped) => skipped !== day);
  await db.events.update(seriesId, { skipDates: rest.length > 0 ? rest : undefined });
  return series;
}

/**
 * Moves the habit's day `from` to `to`, just that time, with its events of that day:
 * - a one-day event changes day (and keeps where it came from in `habitMove`);
 * - a repeating event skips `from` and a one-day copy goes to `to`;
 * - an event brought back to its original day loses the mark, and a copy comes back to its
 *   series (the copy is deleted and the series' day returns).
 * Throws when the move is not allowed (`checkHabitMove`). Undo with `undoHabitMove`.
 */
export async function moveHabitDay(
  habitId: ID,
  from: ISODate,
  to: ISODate,
  options: MoveHabitDayOptions = {},
): Promise<HabitMoveSnapshot> {
  const moveEvents = options.moveEvents ?? true;
  const shiftMinutes = options.shiftMinutes ?? 0;
  return db.transaction("rw", db.habits, db.habitLogs, db.events, async () => {
    const habit = await loadMovableHabit(habitId, from, to);
    await db.habits.put(withMoves(habit, from, to));

    const snapshot: HabitMoveSnapshot = { habit, events: [], createdIds: [] };
    if (!moveEvents) return snapshot;

    const days = daysBetween(from, to);
    const linked = (await db.events.toArray()).filter((event) => event.habitId === habitId);
    for (const event of linked) {
      if (event.repeat) {
        const occurrence = findOccurrence([event], `${event.id}~${from}`);
        if (!occurrence) continue;
        snapshot.events.push(event);
        await db.events.update(event.id, {
          skipDates: [...(event.skipDates ?? []), from].sort(),
        });
        const copy: CalendarEvent = {
          id: newId(),
          title: event.title,
          source: "local",
          habitId,
          ...movedTimes(occurrence, days, shiftMinutes),
          habitMove: { from, seriesId: event.id },
        };
        await db.events.add(copy);
        snapshot.createdIds.push(copy.id);
        continue;
      }

      if (localParts(event.start).date !== from) continue;
      snapshot.events.push(event);
      const original = event.habitMove?.from ?? from;
      const seriesId = event.habitMove?.seriesId;
      if (seriesId && to === original) {
        await db.events.delete(event.id);
        const series = await unskipSeriesDay(seriesId, original);
        if (series) snapshot.events.push(series);
        continue;
      }
      await db.events.update(event.id, {
        ...movedTimes(event, days, shiftMinutes),
        habitMove:
          to === original ? undefined : { from: original, ...(seriesId ? { seriesId } : {}) },
      });
    }
    return snapshot;
  });
}

/** Undoes `moveHabitDay` or `saveEventMovingHabit`: the habit and its events as they were. */
export async function undoHabitMove(snapshot: HabitMoveSnapshot): Promise<void> {
  markRestored([snapshot.habit.id, ...snapshot.events.map((event) => event.id)]);
  await db.transaction("rw", db.habits, db.events, async () => {
    await db.habits.put(snapshot.habit);
    if (snapshot.createdIds.length > 0) await db.events.bulkDelete(snapshot.createdIds);
    if (snapshot.events.length > 0) await db.events.bulkPut(snapshot.events);
  });
}

/**
 * Saves the form of a one-day event linked to a habit whose day changes from `from` to `to`,
 * taking the habit along (`planEventHabitMove` said `move`). A copy of a repeating event's day
 * brought back to that day goes back into its series: it is deleted (`deleted: true`).
 */
export async function saveEventMovingHabit(
  eventId: ID,
  patch: EventPatch,
  habitId: ID,
  from: ISODate,
  to: ISODate,
): Promise<{ deleted: boolean; snapshot: HabitMoveSnapshot }> {
  return db.transaction("rw", db.habits, db.habitLogs, db.events, async () => {
    const habit = await loadMovableHabit(habitId, from, to);
    const event = await db.events.get(eventId);
    if (!event) throw new Error("Evento não encontrado.");
    await db.habits.put(withMoves(habit, from, to));

    const snapshot: HabitMoveSnapshot = { habit, events: [event], createdIds: [] };
    const original = event.habitMove?.from ?? from;
    const seriesId = event.habitMove?.seriesId;
    if (seriesId && to === original) {
      await db.events.delete(eventId);
      const series = await unskipSeriesDay(seriesId, original);
      if (series) snapshot.events.push(series);
      return { deleted: true, snapshot };
    }
    await db.events.update(eventId, {
      ...patch,
      habitMove:
        to === original ? undefined : { from: original, ...(seriesId ? { seriesId } : {}) },
    });
    return { deleted: false, snapshot };
  });
}
