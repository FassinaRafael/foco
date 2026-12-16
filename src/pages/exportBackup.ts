import { readAllData, setLastBackupAt } from "../data/repositories/backupRepo";
import type { ISODateTime } from "../data/types";
import { buildBackup, serializeBackup, summarizeBackup } from "../lib/backup";
import { toDateKey } from "../lib/dates";

/**
 * Downloads every record as `foco-backup-AAAA-MM-DD.json` and saves the date as the last backup.
 * Used by Ajustes and by Hoje's reminder, so both make the same file.
 */
export async function exportBackup(): Promise<{ exportedAt: ISODateTime; summary: string }> {
  const exportedAt = new Date().toISOString();
  const data = await readAllData();
  downloadText(
    serializeBackup(buildBackup(data, exportedAt)),
    `foco-backup-${toDateKey(new Date(exportedAt))}.json`,
  );
  setLastBackupAt(exportedAt);
  return { exportedAt, summary: summarizeBackup(data) };
}

/** Saves text as a file through a temporary link (works offline, no server). */
function downloadText(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
