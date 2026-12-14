import type { ISODateTime } from "../types";

/** Current timestamp for createdAt/updatedAt/doneAt. Isolated so tests can fake Date. */
export function nowIso(): ISODateTime {
  return new Date().toISOString();
}
