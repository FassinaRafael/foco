import { Minus, Plus } from "lucide-react";

export interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  /** Lowercase name for the button labels: "Diminuir <label>" / "Aumentar <label>". */
  label: string;
  /** Text between the buttons; defaults to the number. */
  display?: string;
}

const BUTTON =
  "size-touch rounded-button bg-surface-tint hover:bg-border-subtle text-primary inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default disabled:hover:bg-surface-tint";

/** − value + control with 44px buttons. */
export function Stepper({ value, onChange, min, max, label, display }: StepperProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={`Diminuir ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={BUTTON}
      >
        <Minus size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <span className="text-body text-primary px-2 min-w-12 text-center" aria-live="polite">
        {display ?? value}
      </span>
      <button
        type="button"
        aria-label={`Aumentar ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className={BUTTON}
      >
        <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
