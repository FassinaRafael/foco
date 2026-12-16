import { ShieldCheck } from "lucide-react";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

export interface BackupReminderCardProps {
  message: string;
  onBackup: () => void;
  onLater: () => void;
  busy?: boolean;
}

/** Hoje: the data lives only on this device, so a gentle reminder to save a copy. */
export function BackupReminderCard({ message, onBackup, onLater, busy }: BackupReminderCardProps) {
  return (
    <Card as="article" className="rounded-section flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="size-9 shrink-0 rounded-tag bg-surface-tint text-secondary inline-flex items-center justify-center">
          <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-body-strong text-primary">Backup</h2>
          <p className="text-label text-secondary">
            {message} Seus dados ficam só aqui, então vale guardar uma cópia.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Button variant="text" onClick={onLater}>
          Depois
        </Button>
        <Button variant="secondary" onClick={onBackup} disabled={busy}>
          Fazer backup
        </Button>
      </div>
    </Card>
  );
}
