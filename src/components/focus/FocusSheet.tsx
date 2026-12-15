import { BottomSheet } from "../ui/BottomSheet";
import { Button } from "../ui/Button";
import { Chip } from "../ui/Chip";
import { clampFocusMinutes } from "../../domain/focus";
import { DurationDial } from "./DurationDial";

export interface FocusSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  minutes: number;
  onMinutesChange: (minutes: number) => void;
  onConfirm: () => void;
  confirmLabel: "Começar foco" | "Atualizar" | "Substituir foco";
  /** Title of the session that starting this one would replace. */
  replacingTitle?: string;
}

const ADJUSTMENTS = [
  { label: "−5 min", delta: -5 },
  { label: "+5 min", delta: 5 },
  { label: "+15 min", delta: 15 },
];

/** Bottom sheet to pick the focus duration on a draggable ring and start (or update) it. */
export function FocusSheet({
  open,
  onClose,
  title,
  minutes,
  onMinutesChange,
  onConfirm,
  confirmLabel,
  replacingTitle,
}: FocusSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title={`Foco: ${title}`}>
      <div className="flex flex-col gap-0.5">
        <span className="text-label text-secondary">Foco</span>
        <h2 className="text-heading text-primary break-words">{title}</h2>
      </div>
      <DurationDial minutes={minutes} onChange={onMinutesChange} viewTransitionName="focus-clock" />
      <div className="flex justify-center gap-2">
        {ADJUSTMENTS.map((adjustment) => (
          <Chip
            key={adjustment.label}
            onClick={() => onMinutesChange(clampFocusMinutes(minutes + adjustment.delta))}
          >
            {adjustment.label}
          </Chip>
        ))}
      </div>
      {replacingTitle && (
        <p className="text-label text-secondary text-center">
          Substituir a sessão de {replacingTitle}?
        </p>
      )}
      <Button fullWidth onClick={onConfirm}>
        {confirmLabel}
      </Button>
    </BottomSheet>
  );
}
