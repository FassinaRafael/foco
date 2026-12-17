import type { CalendarEvent, ID, ISODate, ISODateTime, RepeatRule } from "../data/types";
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

/** Events that start on a local day (repeating ones included), in start order. */
export function eventsOnDay(events: readonly CalendarEvent[], day: ISODate): CalendarEvent[] {
  return expandEvents(events, day, day)
    .filter((event) => localParts(event.start).date === day)
    .sort(byStart);
}

/** Events in the `days` days after `today` (today excluded, repeating ones included), in start order. */
export function upcomingEvents(
  events: readonly CalendarEvent[],
  today: ISODate,
  days: number,
): CalendarEvent[] {
  const last = addDaysToKey(today, days);
  return expandEvents(events, addDaysToKey(today, 1), last)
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

// ---------------------------------------------------------------------------
// Repeating events: the days are computed here, never stored. Each day of a series becomes an
// occurrence with its own `id` (`<seriesId>~<day>`) and `seriesId`; links and writes use the
// series id.

const DAY_MS = 86_400_000;
const OCCURRENCE_SEPARATOR = "~";

function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / DAY_MS);
}

/** Sunday of the key's week (weeks start on Sunday, as `RepeatRule` weekdays do). */
function weekSunday(key: ISODate): ISODate {
  return addDaysToKey(key, -fromDateKey(key).getDay());
}

/**
 * Whether a rule that starts on `startDay` falls on `day`. Weekly: the listed weekdays, every
 * `interval` weeks counted from the start's week. Monthly: the start's day of the month, or the
 * month's last day when it is shorter (as tasks do).
 */
export function occursOn(rule: RepeatRule, startDay: ISODate, day: ISODate): boolean {
  if (day < startDay) return false;
  const interval = Math.max(1, Math.floor(rule.interval));

  if (rule.type === "daily") return daysBetween(startDay, day) % interval === 0;

  if (rule.type === "weekly") {
    const weeks = Math.round(daysBetween(weekSunday(startDay), weekSunday(day)) / 7);
    return rule.days.includes(fromDateKey(day).getDay()) && weeks % interval === 0;
  }

  const start = fromDateKey(startDay);
  const date = fromDateKey(day);
  const months =
    (date.getFullYear() - start.getFullYear()) * 12 + (date.getMonth() - start.getMonth());
  if (months % interval !== 0) return false;
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return date.getDate() === Math.min(start.getDate(), lastDay);
}

/** Id of the stored event behind an event or an occurrence. */
export function seriesIdOf(event: Pick<CalendarEvent, "id" | "seriesId">): ID {
  return event.seriesId ?? event.id;
}

/** The stored event behind an event id, which may be one day of a repeating event. */
export function seriesIdFromId(id: string): ID {
  const at = id.lastIndexOf(OCCURRENCE_SEPARATOR);
  return at === -1 ? id : id.slice(0, at);
}

/** Whether the event (or the occurrence's series) repeats. */
export function isRepeating(event: Pick<CalendarEvent, "repeat">): boolean {
  return event.repeat !== undefined;
}

function isActiveDay(series: CalendarEvent, day: ISODate): boolean {
  if (!series.repeat) return false;
  if (series.repeatUntil && day > series.repeatUntil) return false;
  if (series.skipDates?.includes(day)) return false;
  return occursOn(series.repeat, localParts(series.start).date, day);
}

function occurrenceOf(series: CalendarEvent, day: ISODate): CalendarEvent {
  const startDay = localParts(series.start).date;
  const rest: CalendarEvent = { ...series };
  delete rest.end;
  delete rest.allDay;
  return {
    ...rest,
    ...shiftEventDays(series, daysBetween(startDay, day)),
    id: `${series.id}${OCCURRENCE_SEPARATOR}${day}`,
    seriesId: series.id,
  };
}

/**
 * The events with each repeating one replaced by its occurrences that start from the day before
 * `from` (so one crossing midnight still touches `from`) to `to`. Callers still filter by day.
 */
export function expandEvents(
  events: readonly CalendarEvent[],
  from: ISODate,
  to: ISODate,
): CalendarEvent[] {
  const first = addDaysToKey(from, -1);
  return events.flatMap((event) => {
    if (!event.repeat || event.seriesId) return [event];
    const startDay = localParts(event.start).date;
    let day = first > startDay ? first : startDay;
    const last = event.repeatUntil && event.repeatUntil < to ? event.repeatUntil : to;
    const occurrences: CalendarEvent[] = [];
    for (; day <= last; day = addDaysToKey(day, 1)) {
      if (isActiveDay(event, day)) occurrences.push(occurrenceOf(event, day));
    }
    return occurrences;
  });
}

/** The event or occurrence with this id (as `expandEvents` builds it), or undefined. */
export function findOccurrence(
  events: readonly CalendarEvent[],
  id: string,
): CalendarEvent | undefined {
  const at = id.lastIndexOf(OCCURRENCE_SEPARATOR);
  if (at === -1) return events.find((event) => event.id === id);
  const seriesId = id.slice(0, at);
  const day = id.slice(at + 1);
  const series = events.find((event) => event.id === seriesId);
  return series && isActiveDay(series, day) ? occurrenceOf(series, day) : undefined;
}
