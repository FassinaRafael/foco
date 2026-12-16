import type { ISODate } from "../data/types";

// Device-local flag (not data, not in the backup): the last day planned, or dismissed, here.
const DAY_PLANNED_KEY = "foco_day_planned_v1";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function getDayPlannedOn(): ISODate | undefined {
  try {
    const value = localStorage.getItem(DAY_PLANNED_KEY);
    return value && DATE_KEY.test(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function markDayPlanned(day: ISODate): void {
  try {
    localStorage.setItem(DAY_PLANNED_KEY, day);
  } catch {
    // Private mode: the card can show again on the next visit, which is harmless.
  }
}
