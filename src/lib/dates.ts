import type { ISODate } from "../data/types";

/**
 * Local calendar date key ("2026-12-14") for a Date, in the device's time zone.
 * Never use `toISOString().slice(0, 10)`: it is UTC and shifts the day in the
 * evening for UTC−3.
 */
export function toDateKey(date: Date): ISODate {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Local midnight of a date key. Throws on malformed input. */
export function fromDateKey(key: ISODate): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) throw new Error(`Invalid date key: ${key}`);
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (toDateKey(date) !== key) throw new Error(`Invalid date key: ${key}`);
  return date;
}

/** Adds calendar days to a date key (DST-safe: works on local dates, not milliseconds). */
export function addDaysToKey(key: ISODate, days: number): ISODate {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}
