import { Check, Minus, Plus } from "lucide-react";

export interface HabitDayCounterProps {
  count: number;
  goal: number;
  /** "de 8 copos" / "de 8", shown after the number. */
  goalText: string;
  onChange: (count: number) => void;
  max: number;
}

const ROUND_BUTTON =
  "size-button rounded-full inline-flex items-center justify-center transition-[transform,background-color] active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-default";

/** Today's count of a habit with a goal, with − / + (the + goes past the goal). */
export function HabitDayCounter({ count, goal, goalText, onChange, max }: HabitDayCounterProps) {
  const reached = count >= goal;
  return (
    <section
      aria-label="Contagem de hoje"
      className="bg-surface rounded-section p-card shadow-hairline flex items-center justify-between gap-3"
    >
      <button
        type="button"
        aria-label="Diminuir contagem de hoje"
        disabled={count <= 0}
        onClick={() => onChange(count - 1)}
        className={`${ROUND_BUTTON} bg-surface-tint text-primary hover:bg-border-subtle`}
      >
        <Minus size={20} strokeWidth={1.75} aria-hidden="true" />
      </button>

      <div className="flex flex-col items-center min-w-0" aria-live="polite">
        <span className="text-caption text-secondary">Hoje</span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-display text-primary">{count}</span>
          <span className="text-body text-secondary truncate">{goalText}</span>
        </span>
        <span
          className={[
            "inline-flex items-center gap-1 text-caption",
            reached ? "text-accent-text font-semibold" : "text-secondary",
          ].join(" ")}
        >
          {reached && <Check size={12} strokeWidth={2.5} aria-hidden="true" />}
          {reached
            ? "Meta do dia batida"
            : goal - count === 1
              ? "Falta 1"
              : `Faltam ${goal - count}`}
        </span>
      </div>

      <button
        type="button"
        aria-label="Aumentar contagem de hoje"
        disabled={count >= max}
        onClick={() => onChange(count + 1)}
        className={`${ROUND_BUTTON} bg-accent text-white hover:bg-accent-pressed`}
      >
        <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </section>
  );
}
