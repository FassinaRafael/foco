import { differenceInCalendarDays } from "date-fns";
import type { ISODateTime } from "../data/types";

/** Ask again once the last backup is older than this. */
export const BACKUP_REMINDER_DAYS = 7;

export type BackupReminder = { kind: "never" } | { kind: "old"; days: number };

function validTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

/**
 * Whether Ajustes should point out the backup: never made on this device, or older than
 * 7 days. Days count calendar days in local time.
 */
export function backupReminder(lastBackupAt: ISODateTime | null, now: Date): BackupReminder | null {
  const last = validTime(lastBackupAt);
  if (last === null) return { kind: "never" };
  const days = differenceInCalendarDays(now, new Date(last));
  return days > BACKUP_REMINDER_DAYS ? { kind: "old", days } : null;
}

export function backupReminderMessage(reminder: BackupReminder): string {
  return reminder.kind === "never"
    ? "Você ainda não fez backup neste aparelho."
    : `Seu último backup foi há ${reminder.days} dias.`;
}
