import { db } from "../db";
import type { CalendarEvent, ID, ISODate, ISODateTime, RepeatRule } from "../types";
import { newId } from "../../lib/ids";
import { markRestored } from "../../lib/recentlyRestored";

export interface NewEvent {
  title: string;
  start: ISODateTime;
  end?: ISODateTime;
  allDay?: boolean;
  repeat?: RepeatRule;
  /** Last day of the repetition; ignored without `repeat`. */
  repeatUntil?: ISODate;
  /** Habit the block is reserved for. */
  habitId?: ID;
}

export async function createEvent(input: NewEvent): Promise<CalendarEvent> {
  const event: CalendarEvent = {
    id: newId(),
    title: input.title.trim(),
    start: input.start,
    source: "local",
    ...(input.allDay ? { allDay: true as const } : input.end ? { end: input.end } : {}),
    ...(input.repeat ? { repeat: input.repeat } : {}),
    ...(input.repeat && input.repeatUntil ? { repeatUntil: input.repeatUntil } : {}),
    ...(input.habitId ? { habitId: input.habitId } : {}),
  };
  await db.events.add(event);
  return event;
}

export type EventPatch = Partial<
  Pick<
    CalendarEvent,
    "title" | "start" | "end" | "allDay" | "repeat" | "repeatUntil" | "skipDates" | "habitId"
  >
>;

/**
 * `end: undefined` removes the end time; `allDay: undefined` makes the event timed again;
 * `repeat: undefined` stops the repetition; `habitId: undefined` unlinks the habit.
 */
export async function updateEvent(id: ID, patch: EventPatch): Promise<void> {
  await db.events.update(id, patch);
}

/** Deletes an event. Returns it so the deletion can be undone with `restoreEvent`. */
export async function deleteEvent(id: ID): Promise<CalendarEvent | undefined> {
  return db.transaction("rw", db.events, async () => {
    const event = await db.events.get(id);
    if (event) await db.events.delete(id);
    return event;
  });
}

export async function restoreEvent(event: CalendarEvent): Promise<void> {
  markRestored([event.id]);
  await db.events.put(event);
}

/** Removes one day of a repeating event ("Só neste dia"). Undo with `unskipEventDay`. */
export async function skipEventDay(seriesId: ID, day: ISODate): Promise<void> {
  await db.transaction("rw", db.events, async () => {
    const event = await db.events.get(seriesId);
    if (!event || event.skipDates?.includes(day)) return;
    await db.events.update(seriesId, { skipDates: [...(event.skipDates ?? []), day].sort() });
  });
}

export async function unskipEventDay(seriesId: ID, day: ISODate): Promise<void> {
  markRestored([seriesId]);
  await db.transaction("rw", db.events, async () => {
    const event = await db.events.get(seriesId);
    if (!event?.skipDates?.includes(day)) return;
    const rest = event.skipDates.filter((skipped) => skipped !== day);
    await db.events.update(seriesId, { skipDates: rest.length > 0 ? rest : undefined });
  });
}
