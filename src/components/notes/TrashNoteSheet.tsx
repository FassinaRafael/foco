import { RotateCcw } from "lucide-react";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";

export interface TrashNoteSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** "Na lixeira há 3 dias · apaga em 27 dias". */
  statusLabel: string;
  preview: string;
  onRestore: () => void;
  onErase: () => void;
}

/** A note in the trash: read its text, put it back or erase it for good. */
export function TrashNoteSheet({
  open,
  onClose,
  title,
  statusLabel,
  preview,
  onRestore,
  onErase,
}: TrashNoteSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title || "Sem título"}>
      <div className="flex flex-col gap-1">
        <h2 className="text-heading text-primary [overflow-wrap:anywhere]">
          {title || "Sem título"}
        </h2>
        <p className="text-label text-secondary">{statusLabel}</p>
      </div>
      {preview && (
        <p className="text-body text-secondary line-clamp-6 whitespace-pre-line rounded-card bg-surface-tint p-card [overflow-wrap:anywhere]">
          {preview}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Button icon={RotateCcw} fullWidth onClick={onRestore}>
          Restaurar
        </Button>
        <Button variant="danger-text" fullWidth onClick={onErase}>
          Apagar de vez
        </Button>
      </div>
    </BottomSheet>
  );
}
