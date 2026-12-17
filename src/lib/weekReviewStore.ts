import type { ISODate } from "../data/types";

// Device-local flag (not data, not in the backup): the Monday of the last week reviewed, or
// dismissed, here.
const WEEK_REVIEWED_KEY = "foco_week_reviewed_v1";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function getWeekReviewedOn(): ISODate | undefined {
  try {
    const value = localStorage.getItem(WEEK_REVIEWED_KEY);
    return value && DATE_KEY.test(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function markWeekReviewed(weekStart: ISODate): void {
  try {
    localStorage.setItem(WEEK_REVIEWED_KEY, weekStart);
  } catch {
    // Private mode: the card can show again on the next visit, which is harmless.
  }
}
