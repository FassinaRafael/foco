import type { ISODate, ISODateTime } from "../data/types";
import { addDaysToKey, fromDateKey, toDateKey } from "../lib/dates";

/** Days a note stays in the trash before it is erased for good. */
export const TRASH_DAYS = 30;

interface TrashedNote {
  deletedAt?: ISODateTime;
}

/** Whole calendar days from `from` to `to` (local dates, DST-safe). */
function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 86_400_000);
}

/** Local day on which a note that went to the trash at `deletedAt` is erased. */
export function trashExpiryDay(deletedAt: ISODateTime): ISODate {
  return addDaysToKey(toDateKey(new Date(deletedAt)), TRASH_DAYS);
}

/** Days the note has been in the trash (0 = since today; a future date counts as today). */
export function daysInTrash(deletedAt: ISODateTime, today: ISODate): number {
  return Math.max(0, daysBetween(toDateKey(new Date(deletedAt)), today));
}

/** Days until the note is erased: 1 = tomorrow, 0 or less = due now. */
export function trashDaysLeft(deletedAt: ISODateTime, today: ISODate): number {
  return Math.min(TRASH_DAYS, daysBetween(today, trashExpiryDay(deletedAt)));
}

/** True when the note is in the trash and its 30 days are over. */
export function isTrashExpired(note: TrashedNote, today: ISODate): boolean {
  return note.deletedAt !== undefined && trashDaysLeft(note.deletedAt, today) <= 0;
}

/** Trash list order: the note that went to the trash last comes first. */
export function sortTrashedNotes<T extends TrashedNote & { id: string }>(notes: readonly T[]): T[] {
  return [...notes].sort(
    (a, b) => (b.deletedAt ?? "").localeCompare(a.deletedAt ?? "") || a.id.localeCompare(b.id),
  );
}

/** "Apaga em 12 dias", "Apaga amanhã" (last day) or "Apaga hoje" (erased when the app opens). */
export function trashDaysLeftLabel(daysLeft: number): string {
  if (daysLeft <= 0) return "Apaga hoje";
  if (daysLeft === 1) return "Apaga amanhã";
  return `Apaga em ${daysLeft} dias`;
}

/** "Na lixeira desde hoje", "Na lixeira há 1 dia", "Na lixeira há 3 dias". */
export function inTrashLabel(days: number): string {
  if (days <= 0) return "Na lixeira desde hoje";
  return `Na lixeira há ${days} ${days === 1 ? "dia" : "dias"}`;
}

/** Line under the title in the trash sheet: "Na lixeira há 3 dias · apaga em 27 dias". */
export function trashStatusLabel(deletedAt: ISODateTime, today: ISODate): string {
  const left = trashDaysLeftLabel(trashDaysLeft(deletedAt, today));
  return `${inTrashLabel(daysInTrash(deletedAt, today))} · ${left.charAt(0).toLowerCase()}${left.slice(1)}`;
}
