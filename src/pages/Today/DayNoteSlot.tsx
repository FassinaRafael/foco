import { ChevronRight, PenLine } from "lucide-react";
import { Link } from "react-router";
import type { DayNoteSlot as Slot } from "../../domain/dayNote";

export interface DayNoteSlotProps {
  slot: Slot;
  /** The day note, or the new day note when there is none yet. */
  to: string;
  /** Edit time of a written note ("21:14"). */
  timeLabel?: string;
  /** The start of a written note's text. */
  preview?: string;
}

/** Opened from Hoje: the editor's back button returns here. */
const FROM_TODAY = { returnTo: "/" };

const ICON_BOX = "size-9 shrink-0 rounded-button inline-flex items-center justify-center";

/** Hoje's day note, at the end of the day card: a quiet row, the invitation or the written note. */
export function DayNoteSlot({ slot, to, timeLabel, preview }: DayNoteSlotProps) {
  if (slot === "closed-prompt" || slot === "evening-prompt") {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <p className="text-heading text-primary">
            {slot === "closed-prompt"
              ? "Dia fechado. Quer anotar como foi?"
              : "Quer anotar como foi o dia?"}
          </p>
          <p className="text-label text-secondary">Fica em Notas, junto com o resumo do dia.</p>
        </div>
        <Link
          to={to}
          state={FROM_TODAY}
          className="h-touch rounded-button bg-accent text-white text-body-strong inline-flex items-center justify-center gap-2 hover:bg-accent-pressed active:bg-accent-pressed active:scale-[0.98] transition-[transform,background-color]"
        >
          <PenLine size={18} strokeWidth={1.75} aria-hidden="true" />
          Escrever a nota do dia
        </Link>
      </div>
    );
  }

  if (slot === "written") {
    return (
      <Link
        to={to}
        state={FROM_TODAY}
        aria-label={`Nota do dia, editada às ${timeLabel ?? ""}: ${preview ?? ""}`}
        className="flex items-start gap-3 rounded-card text-primary active:scale-[0.99] transition-transform"
      >
        <span className={`${ICON_BOX} bg-accent-tint text-accent-text`} aria-hidden="true">
          <PenLine size={18} strokeWidth={1.75} />
        </span>
        <span className="min-w-0 flex-1 flex flex-col gap-0.5" aria-hidden="true">
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-body-strong">Nota do dia</span>
            {timeLabel && (
              <span className="text-caption text-secondary tabular-nums">{timeLabel}</span>
            )}
          </span>
          <span className="text-label text-secondary line-clamp-2 [overflow-wrap:anywhere]">
            {preview}
          </span>
        </span>
        <ChevronRight
          size={18}
          strokeWidth={1.75}
          aria-hidden="true"
          className="mt-2 shrink-0 text-secondary"
        />
      </Link>
    );
  }

  return (
    <Link
      to={to}
      state={FROM_TODAY}
      className="min-h-touch flex items-center gap-3 rounded-card text-primary active:scale-[0.99] transition-transform"
    >
      <span className={`${ICON_BOX} bg-surface-tint text-secondary`} aria-hidden="true">
        <PenLine size={18} strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1 flex flex-col">
        <span className="text-body-strong">Nota do dia</span>
        <span className="text-label text-secondary">Anote algo do dia, se quiser</span>
      </span>
      <ChevronRight
        size={18}
        strokeWidth={1.75}
        aria-hidden="true"
        className="shrink-0 text-secondary"
      />
    </Link>
  );
}
