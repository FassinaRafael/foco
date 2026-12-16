import type { ISODate, ISODateTime } from "../data/types";
import { addDaysToKey, toDateKey } from "../lib/dates";

export type NoteGroupKey = "pinned" | "today" | "last7" | "last30" | "older";

export interface NoteGroup<T> {
  key: NoteGroupKey;
  notes: T[];
}

interface GroupableNote {
  pinned: boolean;
  updatedAt: ISODateTime;
}

const GROUP_ORDER: readonly NoteGroupKey[] = ["pinned", "today", "last7", "last30", "older"];

/** Recency group of an unpinned note, by the local day of its last edit. */
function recencyGroup(updatedAt: ISODateTime, today: ISODate): NoteGroupKey {
  const day = toDateKey(new Date(updatedAt));
  // A date in the future (clock changed) counts as today.
  if (day >= today) return "today";
  if (day > addDaysToKey(today, -7)) return "last7";
  if (day > addDaysToKey(today, -30)) return "last30";
  return "older";
}

/**
 * Notes list sections: pinned notes first, then by the day of the last edit (today, the last 7
 * days, the last 30 days, older). Most recent first inside each section; empty sections are left out.
 */
export function groupNotesByRecency<T extends GroupableNote>(
  notes: readonly T[],
  today: ISODate,
): NoteGroup<T>[] {
  const byKey = new Map<NoteGroupKey, T[]>();
  const sorted = [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  for (const note of sorted) {
    const key = note.pinned ? "pinned" : recencyGroup(note.updatedAt, today);
    const list = byKey.get(key);
    if (list) list.push(note);
    else byKey.set(key, [note]);
  }
  return GROUP_ORDER.flatMap((key) => {
    const list = byKey.get(key);
    return list ? [{ key, notes: list }] : [];
  });
}
