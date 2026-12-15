import type { LucideIcon } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";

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
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (options.length === 0) return;
    let nextIndex: number | undefined;
    if (event.key === "ArrowRight" || (role === "radiogroup" && event.key === "ArrowDown")) {
      nextIndex = (index + 1) % options.length;
    } else if (event.key === "ArrowLeft" || (role === "radiogroup" && event.key === "ArrowUp")) {
      nextIndex = (index - 1 + options.length) % options.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = options.length - 1;
    }
    if (nextIndex === undefined) return;
    const next = options[nextIndex];
    if (!next) return;
    event.preventDefault();
    onChange(next.value);
    buttonRefs.current[nextIndex]?.focus();
  }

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
      {options.map((option, index) => {
        const selected = option.value === value;
        const Icon = option.icon;

        return (
          <button
            key={option.value}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role={itemRole}
            aria-selected={role === "tablist" ? selected : undefined}
            aria-checked={role === "radiogroup" ? selected : undefined}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className="min-h-touch -my-1.5 inline-flex items-center justify-center rounded-pill cursor-pointer group"
          >
            <span
              className={[
                "min-h-8 w-full px-3 rounded-pill text-label inline-flex items-center justify-center gap-1.5 motion-safe:transition-all",
                selected
                  ? "bg-surface text-primary shadow-hairline"
                  : "text-secondary group-hover:text-primary",
              ].join(" ")}
            >
              {Icon && <Icon size={14} strokeWidth={1.75} aria-hidden="true" />}
              <span>{option.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
