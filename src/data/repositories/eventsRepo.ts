import { db } from "../db";
import type { CalendarEvent, ID, ISODateTime } from "../types";
import { newId } from "../../lib/ids";

export interface NewEvent {
  title: string;
  start: ISODateTime;
  end?: ISODateTime;
  allDay?: boolean;
}

export async function createEvent(input: NewEvent): Promise<CalendarEvent> {
  const event: CalendarEvent = {
    id: newId(),
    title: input.title.trim(),
    start: input.start,
    source: "local",
    ...(input.allDay ? { allDay: true as const } : input.end ? { end: input.end } : {}),
  };
  await db.events.add(event);
  return event;
}

export type EventPatch = Partial<Pick<CalendarEvent, "title" | "start" | "end" | "allDay">>;

/** `end: undefined` removes the end time; `allDay: undefined` makes the event timed again. */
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
  await db.events.put(event);
}
