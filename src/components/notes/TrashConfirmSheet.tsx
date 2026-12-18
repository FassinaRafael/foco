import { useRef } from "react";
import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";

export interface TrashConfirmSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

/** Confirms erasing notes for good. "Cancelar" has the focus, so Enter does not erase. */
export function TrashConfirmSheet({
  open,
  onClose,
  title,
  message,
  confirmLabel,
  onConfirm,
}: TrashConfirmSheetProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <BottomSheet open={open} onClose={onClose} title={title} initialFocusRef={cancelRef}>
      <div className="flex flex-col gap-2">
        <h2 className="text-heading text-primary">{title}</h2>
        <p className="text-body text-secondary">{message}</p>
      </div>
      <div className="flex flex-col gap-2">
        <Button variant="danger" fullWidth onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button ref={cancelRef} variant="secondary" fullWidth onClick={onClose}>
          Cancelar
        </Button>
      </div>
    </BottomSheet>
  );
}
