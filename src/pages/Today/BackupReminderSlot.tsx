import { useState } from "react";
import { useToast } from "../../app/toastContext";
import { BackupReminderCard } from "../../components/today/BackupReminderCard";
import {
  getBackupSnoozedUntil,
  getLastBackupAt,
  setBackupSnoozedUntil,
} from "../../data/repositories/backupRepo";
import {
  backupReminder,
  backupReminderMessage,
  backupSnoozeEnd,
} from "../../domain/backupReminder";
import { exportBackup } from "../exportBackup";

/** Hoje's backup reminder: shown when there was never a backup here, or the last is over a week old. */
export function BackupReminderSlot({ now }: { now: Date }) {
  const showToast = useToast();
  const [lastBackupAt, setLastBackup] = useState(getLastBackupAt);
  const [snoozedUntil, setSnoozedUntil] = useState(getBackupSnoozedUntil);
  const [busy, setBusy] = useState(false);

  const reminder = backupReminder(lastBackupAt, snoozedUntil, now);
  if (!reminder) return null;

  async function handleBackup() {
    setBusy(true);
    try {
      const { exportedAt, summary } = await exportBackup();
      setLastBackup(exportedAt);
      showToast({ message: `Backup salvo: ${summary}.` });
    } catch {
      showToast({ message: "Não foi possível fazer o backup." });
    } finally {
      setBusy(false);
    }
  }

  function handleLater() {
    const until = backupSnoozeEnd(new Date());
    setBackupSnoozedUntil(until);
    setSnoozedUntil(until);
  }

  return (
    <BackupReminderCard
      message={backupReminderMessage(reminder)}
      onBackup={() => void handleBackup()}
      onLater={handleLater}
      busy={busy}
    />
  );
}
