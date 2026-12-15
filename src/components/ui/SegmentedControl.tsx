import type { LucideIcon } from "lucide-react";

export interface SegmentedControlOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

export interface SegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentedControlOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  role?: "tablist" | "radiogroup";
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  role = "tablist",
  className,
}: SegmentedControlProps<T>) {
  const itemRole = role === "tablist" ? "tab" : "radio";

  return (
    <div
      role={role}
      aria-label={ariaLabel}
      className={[
        "inline-flex items-center rounded-pill bg-surface-tint p-0.75 gap-0.5",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const Icon = option.icon;

        return (
          <button
            key={option.value}
            type="button"
            role={itemRole}
            aria-selected={role === "tablist" ? selected : undefined}
            aria-checked={role === "radiogroup" ? selected : undefined}
            onClick={() => onChange(option.value)}
            className={[
              "min-h-8 px-3 rounded-pill text-label inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer",
              selected
                ? "bg-surface text-primary shadow-hairline"
                : "text-secondary hover:text-primary",
            ].join(" ")}
          >
            {Icon && <Icon size={14} strokeWidth={1.75} aria-hidden="true" />}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
