import type { CalendarEvent, ISODate, ISODateTime } from "../data/types";
import { allDayEventTimes, localDateTime, localParts } from "./events";

/** A span of a local day, in minutes since 00:00. */
export interface MinuteRange {
  startMin: number;
  endMin: number;
}

export const BLOCK_STEP = 15,
  BLOCK_MIN = 15,
  DAY_MIN = 1440;

const DEFAULT_BLOCK = 30;

function minuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** 30 minutes from the next quarter hour after now, cut at midnight (never under 15 min). */
export function defaultBlock(now: Date): MinuteRange {
  const nextQuarter = Math.floor(minuteOfDay(now) / BLOCK_STEP) * BLOCK_STEP + BLOCK_STEP;
  const startMin = Math.min(nextQuarter, DAY_MIN - BLOCK_MIN);
  return { startMin, endMin: Math.min(startMin + DEFAULT_BLOCK, DAY_MIN) };
}

/** Morning start for a new block on a day other than today: 09:00. */
export const OTHER_DAY_START = 9 * 60;

/** A tap on the hour grid: 30 minutes from the quarter hour at or before `minute`, kept within the day. */
export function slotSelection(minute: number): MinuteRange {
  const startMin = Math.min(
    DAY_MIN - DEFAULT_BLOCK,
    Math.max(0, Math.floor(minute / BLOCK_STEP) * BLOCK_STEP),
  );
  return { startMin, endMin: startMin + DEFAULT_BLOCK };
}

/** "Novo evento": today starts after now; any other day starts at 09:00. */
export function newBlockSelection(day: ISODate, today: ISODate, now: Date): MinuteRange {
  if (day === today) return defaultBlock(now);
  return slotSelection(OTHER_DAY_START);
}

/**
 * A new start for the block, keeping its duration. The start stays within the day and at
 * least 15 minutes before midnight; the end is cut at midnight.
 */
export function setBlockStart(block: MinuteRange, startMin: number): MinuteRange {
  const duration = block.endMin - block.startMin;
  const start = Math.min(Math.max(0, startMin), DAY_MIN - BLOCK_MIN);
  return { startMin: start, endMin: Math.min(start + duration, DAY_MIN) };
}

/** A new end for the block: never under 15 minutes after the start, never past midnight. */
export function setBlockEnd(block: MinuteRange, endMin: number): MinuteRange {
  const end = Math.min(Math.max(endMin, block.startMin + BLOCK_MIN), DAY_MIN);
  return { startMin: block.startMin, endMin: end };
}

/** The quarter hour before (-1) or after (+1) `minute`: 10:07 goes to 10:00 or 10:15. */
export function stepMinute(minute: number, direction: -1 | 1): number {
  const quarter = Math.floor(minute / BLOCK_STEP) * BLOCK_STEP;
  if (direction === 1) return quarter + BLOCK_STEP;
  return quarter === minute ? minute - BLOCK_STEP : quarter;
}

/** "16:30" as minutes since 00:00, or null when it isn't a time. */
export function parseMinuteOfDay(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/** An event's span on its own day; an end on a later day counts as midnight. */
export function eventMinuteRange(event: CalendarEvent): MinuteRange {
  const start = localParts(event.start);
  const startMin = timeToMinutes(start.time);
  if (!event.end) return { startMin, endMin: startMin };
  const end = localParts(event.end);
  return { startMin, endMin: end.date > start.date ? DAY_MIN : timeToMinutes(end.time) };
}

function timeToMinutes(time: string): number {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/** An event of the day as a plain span, so components never see stored records. */
export interface BusySlot {
  id: string;
  title: string;
  range: MinuteRange;
}

export function busySlots(dayEvents: CalendarEvent[]): BusySlot[] {
  return dayEvents
    .filter((event) => !event.allDay)
    .map((event) => ({
      id: event.id,
      title: event.title,
      range: eventMinuteRange(event),
    }));
}

/** The first slot that overlaps the block (a zero-length slot is an instant). */
export function overlappingSlot(block: MinuteRange, slots: BusySlot[]): BusySlot | undefined {
  return slots.find(({ range }) => {
    if (range.endMin === range.startMin) {
      return range.startMin >= block.startMin && range.startMin < block.endMin;
    }
    return range.startMin < block.endMin && range.endMin > block.startMin;
  });
}

/** The first event of the day that overlaps the block (an event without end is an instant). */
export function overlappingEvent(
  block: MinuteRange,
  dayEvents: CalendarEvent[],
): CalendarEvent | undefined {
  const slot = overlappingSlot(block, busySlots(dayEvents));
  return slot && dayEvents.find((event) => event.id === slot.id);
}

/**
 * Stored timestamps for a block on a local day. 24:00 is stored as 23:59, keeping the
 * event on one day like the event form requires.
 */
export function blockToEventTimes(
  day: ISODate,
  block: MinuteRange,
): { start: ISODateTime; end: ISODateTime } {
  const toIso = (minute: number) =>
    minute >= DAY_MIN ? localDateTime(day, "23:59") : localDateTime(day, formatMinuteOfDay(minute));
  return { start: toIso(block.startMin), end: toIso(block.endMin) };
}

/** How a new event is timed: start and end, start only, or the whole day. */
export type EventTiming = "range" | "start" | "allDay";

/** The times to save for a block, by timing: no end for "start", only the day for "allDay". */
export function timedEventFields(
  day: ISODate,
  block: MinuteRange,
  timing: EventTiming,
): { start: ISODateTime; end?: ISODateTime; allDay?: true } {
  if (timing === "allDay") return allDayEventTimes(day);
  const times = blockToEventTimes(day, block);
  return timing === "start" ? { start: times.start } : times;
}

/** "16:30"; 1440 is "24:00". */
export function formatMinuteOfDay(minute: number): string {
  const hours = String(Math.floor(minute / 60)).padStart(2, "0");
  const minutes = String(minute % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/** "16:30–17:15", the block's time range. */
export function formatBlockRange(block: MinuteRange): string {
  return `${formatMinuteOfDay(block.startMin)}–${formatMinuteOfDay(block.endMin)}`;
}

/** "16:30–17:15 · 45 min" ("1 h", "1 h 15" from an hour on). */
export function formatBlockLabel(block: MinuteRange): string {
  const total = block.endMin - block.startMin;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const duration =
    hours === 0 ? `${minutes} min` : minutes === 0 ? `${hours} h` : `${hours} h ${minutes}`;
  return `${formatBlockRange(block)} · ${duration}`;
}
