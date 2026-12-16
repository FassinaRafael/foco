import { Check } from "lucide-react";
import { useState } from "react";

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  shape?: "square" | "circle";
  label: string;
  className?: string;
  /** Read only (an archived project's tasks): shown, not changeable. */
  disabled?: boolean;
}

export function Checkbox({
  checked,
  onChange,
  shape = "square",
  label,
  className,
  disabled = false,
}: CheckboxProps) {
  // Draw the check only when it turns on here, not for boxes that render already checked.
  const [previous, setPrevious] = useState(checked);
  const [draw, setDraw] = useState(false);
  if (checked !== previous) {
    setPrevious(checked);
    setDraw(checked);
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={[
        "relative size-touch -m-2.5 flex items-center justify-center shrink-0 rounded-card",
        disabled ? "cursor-default opacity-60" : "cursor-pointer",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Marked here: the box pops, an accent ring spreads out and the check is drawn (DESIGN.md §5). */}
      {draw && (
        <span
          aria-hidden="true"
          className="moment-ripple absolute size-checkbox rounded-full bg-accent"
        />
      )}
      <span
        className={[
          "relative size-checkbox flex items-center justify-center transition-[transform,background-color,border-color] active:scale-90",
          draw ? "moment-pop" : "",
          shape === "circle" ? "rounded-full" : "rounded-checkbox",
          checked
            ? "bg-accent border-[1.5px] border-accent text-white"
            : "border-[1.5px] border-control-off",
        ].join(" ")}
      >
        {checked && (
          <Check
            size={14}
            strokeWidth={2.25}
            aria-hidden="true"
            className={draw ? "animate-check" : undefined}
          />
        )}
      </span>
    </button>
  );
}
