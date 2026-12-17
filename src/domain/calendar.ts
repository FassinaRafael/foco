import type { CalendarEvent, ISODate } from "../data/types";
import { addDaysToKey, fromDateKey, toDateKey } from "../lib/dates";
import { expandEvents } from "./events";

/**
 * Date rules of the calendar screen (/agenda): periods of the Day, Week and Month views,
 * events per day, the position of each event in the hour grid and the "now" line.
 *
 * Days are local date keys ("2026-12-15"); instants are compared in milliseconds; minutes
 * of the day follow the local wall clock (what the grid shows), from 0 to 1440.
 * Nothing here reads the clock: `now` is always a parameter.
 */

export type CalendarView = "day" | "week" | "month";

/** 0 = Sunday, 1 = Monday. The app's weeks start on Monday. */
export type WeekStart = 0 | 1;

export const WEEK_STARTS_ON: WeekStart = 1;
export const DAY_MINUTES = 1440;
/** Length of an event without an end (or with an end not after its start). */
export const NO_END_MINUTES = 30;
/** Blocks shorter than this still collide as if they had it, since the grid draws a minimum height. */
export const MIN_LAYOUT_MINUTES = 30;

const MINUTE_MS = 60_000;

// ---------------------------------------------------------------------------
// Periods

/** First day of the week that contains `day`. */
export function startOfWeek(day: ISODate, weekStartsOn: WeekStart = WEEK_STARTS_ON): ISODate {
  const back = (fromDateKey(day).getDay() - weekStartsOn + 7) % 7;
  return addDaysToKey(day, -back);
}

/** The 7 days of the week that contains `day` (Monday to Sunday by default). */
export function weekDays(day: ISODate, weekStartsOn: WeekStart = WEEK_STARTS_ON): ISODate[] {
  const first = startOfWeek(day, weekStartsOn);
  return Array.from({ length: 7 }, (_, index) => addDaysToKey(first, index));
}

export interface MonthGridDay {
  date: ISODate;
  /** False for the days of the previous and next months that fill the first and last weeks. */
  inMonth: boolean;
}

export interface MonthGridOptions {
  weekStartsOn?: WeekStart;
  /** Always 6 weeks, so the grid keeps its height from month to month. Default: only the weeks needed (4 to 6). */
  fixedWeeks?: boolean;
}

/** Weeks (rows of 7 days) of the month that contains `day`. */
export function monthGrid(day: ISODate, options: MonthGridOptions = {}): MonthGridDay[][] {
  const { weekStartsOn = WEEK_STARTS_ON, fixedWeeks = false } = options;
  const date = fromDateKey(day);
  const first = toDateKey(new Date(date.getFullYear(), date.getMonth(), 1));
  const last = toDateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0));
  const month = first.slice(0, 7);

  const weeks: MonthGridDay[][] = [];
  let weekStart = startOfWeek(first, weekStartsOn);
  while (weekStart <= last || (fixedWeeks && weeks.length < 6)) {
    weeks.push(
      Array.from({ length: 7 }, (_, index) => {
        const key = addDaysToKey(weekStart, index);
        return { date: key, inMonth: key.startsWith(month) };
      }),
    );
    weekStart = addDaysToKey(weekStart, 7);
  }
  return weeks;
}

/**
 * Moves the focused day by `delta` days, weeks or months. A month move keeps the day of the
 * month when it exists and otherwise goes to the last day (31 Jan + 1 month = 28/29 Feb).
 */
export function shiftPeriod(day: ISODate, view: CalendarView, delta: number): ISODate {
  if (view === "day") return addDaysToKey(day, delta);
  if (view === "week") return addDaysToKey(day, delta * 7);
  const date = fromDateKey(day);
  const target = new Date(date.getFullYear(), date.getMonth() + delta, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return toDateKey(target);
}

/** Days shown by a view focused on `day`: 1, 7, or the whole month grid (with the filler days). */
export function visibleDays(
  day: ISODate,
  view: CalendarView,
  weekStartsOn: WeekStart = WEEK_STARTS_ON,
): ISODate[] {
  if (view === "day") return [day];
  if (view === "week") return weekDays(day, weekStartsOn);
  return monthGrid(day, { weekStartsOn })
    .flat()
    .map((cell) => cell.date);
}

/**
 * Whether `target` (usually today) belongs to the period the view is showing: the same day,
 * the same week, or the same month (filler days of the grid do not count). Used to disable "Hoje".
 */
export function isDayVisible(
  target: ISODate,
  day: ISODate,
  view: CalendarView,
  weekStartsOn: WeekStart = WEEK_STARTS_ON,
): boolean {
  if (view === "day") return target === day;
  if (view === "week") return startOfWeek(target, weekStartsOn) === startOfWeek(day, weekStartsOn);
  return target.slice(0, 7) === day.slice(0, 7);
}

// ---------------------------------------------------------------------------
// Events per period

export interface EventInterval {
  startMs: number;
  /** Exclusive. `start + NO_END_MINUTES` when the event has no valid end. */
  endMs: number;
  hasEnd: boolean;
}

/** Start and end of an event in milliseconds; a missing or non-positive end counts as 30 min. */
export function eventInterval(event: CalendarEvent): EventInterval {
  const startMs = Date.parse(event.start);
  if (event.allDay) {
    // The whole local day it starts on.
    const day = toDateKey(new Date(startMs));
    return { startMs, endMs: fromDateKey(addDaysToKey(day, 1)).getTime(), hasEnd: true };
  }
  const end = event.end === undefined ? Number.NaN : Date.parse(event.end);
  if (Number.isFinite(end) && end > startMs) return { startMs, endMs: end, hasEnd: true };
  return { startMs, endMs: startMs + NO_END_MINUTES * MINUTE_MS, hasEnd: false };
}

/** How far `now` is into an event that is happening. */
export interface EventProgress {
  /** From 0 (just started) to under 1. */
  fraction: number;
  /** Whole minutes left, rounded up (at least 1). */
  remainingMinutes: number;
}

/**
 * Progress of an event at `now`, or null when it is not happening then. Only timed events
 * with an end of their own count: an all-day event or one without an end has no progress.
 */
export function eventProgress(event: CalendarEvent, now: Date): EventProgress | null {
  if (event.allDay) return null;
  const { startMs, endMs, hasEnd } = eventInterval(event);
  const nowMs = now.getTime();
  if (!hasEnd || nowMs < startMs || nowMs >= endMs) return null;
  return {
    fraction: (nowMs - startMs) / (endMs - startMs),
    remainingMinutes: Math.max(1, Math.ceil((endMs - nowMs) / MINUTE_MS)),
  };
}

/** Local midnight that starts `day` and the one that starts the next day, in milliseconds. */
function dayBounds(day: ISODate): { startMs: number; endMs: number } {
  return {
    startMs: fromDateKey(day).getTime(),
    endMs: fromDateKey(addDaysToKey(day, 1)).getTime(),
  };
}

/**
 * The part of an event inside a local day, or null when they do not touch. An event without
 * an end stays on the day it starts (its 30 min are cut at midnight, never spill over).
 */
function clipToDay(
  interval: EventInterval,
  bounds: { startMs: number; endMs: number },
): { startMs: number; endMs: number } | null {
  const endMs = interval.hasEnd
    ? interval.endMs
    : Math.min(interval.endMs, endOfStartDay(interval));
  if (interval.startMs >= bounds.endMs || endMs <= bounds.startMs) return null;
  return {
    startMs: Math.max(interval.startMs, bounds.startMs),
    endMs: Math.min(endMs, bounds.endMs),
  };
}

function endOfStartDay(interval: EventInterval): number {
  return dayBounds(toDateKey(new Date(interval.startMs))).endMs;
}

function compareIntervals(a: EventInterval, b: EventInterval): number {
  return a.startMs - b.startMs || b.endMs - a.endMs;
}

/**
 * Events that touch any day from `from` to `to` (both included), in real start order (then
 * longer first). An event that crosses midnight belongs to every day it touches.
 */
export function eventsInRange(
  events: readonly CalendarEvent[],
  from: ISODate,
  to: ISODate,
): CalendarEvent[] {
  const bounds = { startMs: dayBounds(from).startMs, endMs: dayBounds(to).endMs };
  return expandEvents(events, from, to)
    .map((event) => ({ event, interval: eventInterval(event) }))
    .filter(({ interval }) => clipToDay(interval, bounds) !== null)
    .sort((a, b) => compareIntervals(a.interval, b.interval))
    .map(({ event }) => event);
}

/** Events of each given day (as `eventsInRange` for that day), for the week header and month dots. */
export function eventsByDay(
  events: readonly CalendarEvent[],
  days: readonly ISODate[],
): Map<ISODate, CalendarEvent[]> {
  return new Map(days.map((day) => [day, eventsInRange(events, day, day)]));
}

// ---------------------------------------------------------------------------
// Day layout

export interface DayBlock {
  event: CalendarEvent;
  id: string;
  /** Minutes from 00:00 of the day to the top of the block (0 when it started the day before). */
  topMin: number;
  /** Minutes the block covers in this day (real length, cut at the day's edges; may be < 30). */
  heightMin: number;
  /** Column of the block among overlapping events, from 0. */
  lane: number;
  /** Columns of its overlap group; the block is `1 / lanes` wide at `lane / lanes`. */
  lanes: number;
  /** Started on an earlier day. */
  continuesBefore: boolean;
  /** Ends on a later day. */
  continuesAfter: boolean;
  /** Has an end of its own (false: drawn as 30 min). */
  hasEnd: boolean;
  /** Already over at `now` (false without `now`). */
  past: boolean;
  /** Happening at `now` (false without `now`). */
  current: boolean;
}

export interface LayoutOptions {
  now?: Date;
  /** Minimum length used for collisions. Default `MIN_LAYOUT_MINUTES`. */
  minLayoutMinutes?: number;
}

/** Minute of the local day (0–1440) of an instant inside the day bounds. */
function minuteIn(ms: number, bounds: { startMs: number; endMs: number }): number {
  if (ms <= bounds.startMs) return 0;
  if (ms >= bounds.endMs) return DAY_MINUTES;
  const date = new Date(ms);
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * Blocks of the events that touch `day`, positioned in minutes and split in side-by-side
 * columns when they overlap. Overlap groups are the chains of blocks that touch each other;
 * every block of a group gets the same `lanes`, and each takes the first free column.
 * Ordered by top, then longer first.
 */
export function layoutDayEvents(
  events: readonly CalendarEvent[],
  day: ISODate,
  options: LayoutOptions = {},
): DayBlock[] {
  const { now, minLayoutMinutes = MIN_LAYOUT_MINUTES } = options;
  const bounds = dayBounds(day);
  const nowMs = now?.getTime();

  const blocks = expandEvents(events, day, day)
    .flatMap((event) => {
      // All-day events sit in the "Dia todo" strip, not on the hour grid.
      if (event.allDay) return [];
      const interval = eventInterval(event);
      const clipped = clipToDay(interval, bounds);
      if (!clipped) return [];
      const topMin = minuteIn(clipped.startMs, bounds);
      const bottomMin = Math.max(topMin, minuteIn(clipped.endMs, bounds));
      const block: DayBlock = {
        event,
        id: event.id,
        topMin,
        heightMin: bottomMin - topMin,
        lane: 0,
        lanes: 1,
        continuesBefore: interval.startMs < bounds.startMs,
        continuesAfter: interval.hasEnd && interval.endMs > bounds.endMs,
        hasEnd: interval.hasEnd,
        past: nowMs !== undefined && interval.endMs <= nowMs,
        current: nowMs !== undefined && interval.startMs <= nowMs && nowMs < interval.endMs,
      };
      return [block];
    })
    .sort((a, b) => a.topMin - b.topMin || b.heightMin - a.heightMin || a.id.localeCompare(b.id));

  const layoutBottom = (block: DayBlock) =>
    Math.min(DAY_MINUTES, block.topMin + Math.max(block.heightMin, minLayoutMinutes));

  let group: DayBlock[] = [];
  let laneEnds: number[] = [];
  let groupEnd = -1;
  const closeGroup = () => {
    for (const block of group) block.lanes = laneEnds.length;
    group = [];
    laneEnds = [];
  };

  for (const block of blocks) {
    if (block.topMin >= groupEnd) closeGroup();
    const bottom = layoutBottom(block);
    let lane = laneEnds.findIndex((end) => end <= block.topMin);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = bottom;
    block.lane = lane;
    group.push(block);
    groupEnd = Math.max(groupEnd, bottom);
  }
  closeGroup();

  return blocks;
}

// ---------------------------------------------------------------------------
// Now line and initial scroll

/** Minute of the local day of `now` (0–1439). */
export function minuteOfDay(now: Date): number {
  return now.getHours() * 60 + now.getMinutes();
}

export interface NowLinePosition {
  /** Index of today in the given days (the grid column that gets the strong line). */
  dayIndex: number;
  minute: number;
}

/**
 * Where the "now" line goes in a grid showing `days`, or null when today is not among them
 * (the line only appears in the period that contains today).
 */
export function nowLinePosition(now: Date, days: readonly ISODate[]): NowLinePosition | null {
  const dayIndex = days.indexOf(toDateKey(now));
  if (dayIndex === -1) return null;
  return { dayIndex, minute: minuteOfDay(now) };
}

export const DEFAULT_SCROLL_MINUTE = 7 * 60;

/**
 * Minute the hour grid scrolls to when it opens on `day`: one hour before now on today,
 * 07:00 on other days, or the first event of the day if it comes earlier.
 */
export function initialScrollMinute(
  day: ISODate,
  events: readonly CalendarEvent[],
  now: Date,
): number {
  const base = day === toDateKey(now) ? Math.max(0, minuteOfDay(now) - 60) : DEFAULT_SCROLL_MINUTE;
  const first = layoutDayEvents(events, day)[0];
  return first ? Math.min(base, first.topMin) : base;
}
