import { toDateKey } from "../../lib/dates";
import type { ISODate, ISODateTime } from "../types";

/** Current timestamp for createdAt/updatedAt/doneAt. Isolated so tests can fake Date. */
export function nowIso(): ISODateTime {
  return new Date().toISOString();
}

/** Today's local date key, for writes that depend on the day. */
export function todayKey(): ISODate {
  return toDateKey(new Date());
}
