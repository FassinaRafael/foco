import type { CalendarEvent, ISODate, ISODateTime } from "../data/types";
import { addDaysToKey, fromDateKey, toDateKey } from "../lib/dates";

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Local date key and "HH:mm" of a timestamp, in the device's time zone. */
export function localParts(iso: ISODateTime): { date: ISODate; time: string } {
  const date = new Date(iso);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return { date: toDateKey(date), time: `${hours}:${minutes}` };
}

/** Timestamp (UTC ISO, like the rest of the data) for a local date and "HH:mm". */
export function localDateTime(date: ISODate, time: string): ISODateTime {
  const match = TIME.exec(time);
  if (!match) throw new Error(`Invalid time: ${time}`);
  const local = fromDateKey(date);
  local.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return local.toISOString();
}

export interface EventTimesInput {
  date: ISODate;
  startTime: string;
  /** Optional; must be later than the start, on the same day. */
  endTime?: string;
}

export type EventTimesResult =
  | { ok: true; start: ISODateTime; end?: ISODateTime }
  | { ok: false; error: "invalid" | "endBeforeStart" };

/** Validates the form fields of an event and turns them into stored timestamps. */
export function buildEventTimes({ date, startTime, endTime }: EventTimesInput): EventTimesResult {
  if (!TIME.test(startTime) || (endTime && !TIME.test(endTime))) {
    return { ok: false, error: "invalid" };
  }
  try {
    fromDateKey(date);
  } catch {
    return { ok: false, error: "invalid" };
  }
  if (endTime && endTime <= startTime) return { ok: false, error: "endBeforeStart" };
  return {
    ok: true,
    start: localDateTime(date, startTime),
    ...(endTime ? { end: localDateTime(date, endTime) } : {}),
  };
}

/** Whether the event lasts the whole day (no start or end time). */
export function isAllDay(event: Pick<CalendarEvent, "allDay">): boolean {
  return event.allDay === true;
}

/** Stored times of an all-day event on a local day: midnight, with no end. */
export function allDayEventTimes(day: ISODate): { start: ISODateTime; allDay: true } {
  return { start: localDateTime(day, "00:00"), allDay: true };
}

function byStart(a: CalendarEvent, b: CalendarEvent): number {
  return Date.parse(a.start) - Date.parse(b.start);
}

/** Events that start on a local day, in start order. */
export function eventsOnDay(events: readonly CalendarEvent[], day: ISODate): CalendarEvent[] {
  return events.filter((event) => localParts(event.start).date === day).sort(byStart);
}

/** Events in the `days` days after `today` (today excluded), in start order. */
export function upcomingEvents(
  events: readonly CalendarEvent[],
  today: ISODate,
  days: number,
): CalendarEvent[] {
  const last = addDaysToKey(today, days);
  return events
    .filter((event) => {
      const day = localParts(event.start).date;
      return day > today && day <= last;
    })
    .sort(byStart);
}

/**
 * The event's times moved by whole days, keeping the local start and end times (so a
 * daylight-saving change in between doesn't shift the hour).
 */
export function shiftEventDays(
  event: Pick<CalendarEvent, "start" | "end" | "allDay">,
  days: number,
): { start: ISODateTime; end?: ISODateTime; allDay?: true } {
  const move = (iso: ISODateTime) => {
    const parts = localParts(iso);
    return localDateTime(addDaysToKey(parts.date, days), parts.time);
  };
  if (event.allDay) return { start: move(event.start), allDay: true };
  return { start: move(event.start), ...(event.end ? { end: move(event.end) } : {}) };
}
