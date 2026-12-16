import { Check } from "lucide-react";
import { useState } from "react";

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  shape?: "square" | "circle";
  label: string;
  className?: string;
}

export function Checkbox({ checked, onChange, shape = "square", label, className }: CheckboxProps) {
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
      onClick={() => onChange(!checked)}
      className={[
        "size-touch -m-2.5 flex items-center justify-center shrink-0 rounded-card cursor-pointer",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        className={[
          "size-checkbox flex items-center justify-center transition-[transform,background-color,border-color] active:scale-90",
          shape === "circle" ? "rounded-full" : "rounded-checkbox",
          checked
            ? "bg-positive border-[1.5px] border-positive text-white"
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
