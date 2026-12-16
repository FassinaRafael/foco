import type { CalendarEvent, ISODate, ISODateTime } from "../data/types";
import { localDateTime, localParts } from "./events";

/** A span of a local day, in minutes since 00:00. */
export interface MinuteRange {
  startMin: number;
  endMin: number;
}

export const BLOCK_STEP = 15,
  BLOCK_MIN = 15,
  BLOCK_MAX = 240,
  WINDOW_SPAN = 240,
  DAY_MIN = 1440;

const DEFAULT_BLOCK = 30;

function minuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

function snap(delta: number): number {
  return Math.round(delta / BLOCK_STEP) * BLOCK_STEP;
}

function windowAt(startMin: number): MinuteRange {
  const start = Math.min(Math.max(0, startMin), DAY_MIN - WINDOW_SPAN);
  return { startMin: start, endMin: start + WINDOW_SPAN };
}

/** Four hours from the previous full hour, moved back so it never passes midnight. */
export function initialWindow(now: Date): MinuteRange {
  return windowAt(now.getHours() * 60);
}

/** The window moved by whole hours, kept within the day. */
export function shiftWindow(window: MinuteRange, hours: number): MinuteRange {
  return windowAt(window.startMin + hours * 60);
}

/** Whether shifting would move the window at all. */
export function canShiftWindow(window: MinuteRange, hours: number): boolean {
  return shiftWindow(window, hours).startMin !== window.startMin;
}

/** 30 minutes from the next quarter hour after now, cut at midnight (never under 15 min). */
export function defaultBlock(now: Date): MinuteRange {
  const nextQuarter = Math.floor(minuteOfDay(now) / BLOCK_STEP) * BLOCK_STEP + BLOCK_STEP;
  const startMin = Math.min(nextQuarter, DAY_MIN - BLOCK_MIN);
  return { startMin, endMin: Math.min(startMin + DEFAULT_BLOCK, DAY_MIN) };
}

/** A block and the 4 h window around it, for the quick block sheet. */
export interface BlockSelection {
  block: MinuteRange;
  window: MinuteRange;
}

/** Morning start for a new block on a day other than today: 09:00. */
export const OTHER_DAY_START = 9 * 60;

/**
 * A tap on the hour grid: 30 minutes from the quarter hour at or before `minute`, kept
 * within the day, in a window that starts one hour before the tapped hour.
 */
export function slotSelection(minute: number): BlockSelection {
  const startMin = Math.min(
    DAY_MIN - DEFAULT_BLOCK,
    Math.max(0, Math.floor(minute / BLOCK_STEP) * BLOCK_STEP),
  );
  return {
    block: { startMin, endMin: startMin + DEFAULT_BLOCK },
    window: windowAt(Math.floor(startMin / 60) * 60 - 60),
  };
}

/** "Novo evento": today starts after now; any other day starts at 09:00. */
export function newBlockSelection(day: ISODate, today: ISODate, now: Date): BlockSelection {
  if (day === today) return { block: defaultBlock(now), window: initialWindow(now) };
  return slotSelection(OTHER_DAY_START);
}

/** Moves by whole steps, keeping the duration, without leaving `bounds`. */
export function moveBlock(block: MinuteRange, deltaMin: number, bounds: MinuteRange): MinuteRange {
  const duration = block.endMin - block.startMin;
  const start = Math.min(
    Math.max(block.startMin + snap(deltaMin), bounds.startMin),
    bounds.endMin - duration,
  );
  return { startMin: start, endMin: start + duration };
}

/** Moves one edge by whole steps, keeping 15 min–4 h and staying within `bounds`. */
export function resizeBlock(
  block: MinuteRange,
  edge: "start" | "end",
  deltaMin: number,
  bounds: MinuteRange,
): MinuteRange {
  const delta = snap(deltaMin);
  if (edge === "start") {
    const lowest = Math.max(bounds.startMin, block.endMin - BLOCK_MAX);
    const start = Math.min(Math.max(block.startMin + delta, lowest), block.endMin - BLOCK_MIN);
    return { startMin: start, endMin: block.endMin };
  }
  const highest = Math.min(bounds.endMin, block.startMin + BLOCK_MAX);
  const end = Math.max(Math.min(block.endMin + delta, highest), block.startMin + BLOCK_MIN);
  return { startMin: block.startMin, endMin: end };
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
  return dayEvents.map((event) => ({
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
