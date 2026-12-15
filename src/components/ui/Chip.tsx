import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface ChipProps {
  children: ReactNode;
  selected?: boolean;
  count?: number;
  onClick?: () => void;
  icon?: LucideIcon;
  role?: "tab";
  ariaControls?: string;
  className?: string;
}

export function Chip({
  children,
  selected = false,
  count,
  onClick,
  icon: Icon,
  role,
  ariaControls,
  className,
}: ChipProps) {
  return (
    <button
      type="button"
      role={role}
      aria-selected={role === "tab" ? selected : undefined}
      aria-pressed={role === "tab" ? undefined : selected}
      aria-controls={ariaControls}
      onClick={onClick}
      className="min-h-touch max-w-full min-w-0 -my-1 inline-flex items-center rounded-pill cursor-pointer group"
    >
      <span
        className={[
          "h-chip max-w-full min-w-0 px-3.5 rounded-pill text-label inline-flex items-center justify-center gap-1.5 motion-safe:transition-[transform,background-color,border-color] motion-safe:group-active:scale-[0.98]",
          selected
            ? "bg-accent-tint text-accent-text border border-transparent"
            : "bg-surface border border-border-subtle text-secondary group-hover:bg-surface-tint",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {Icon && <Icon size={16} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />}
        <span className="truncate">{children}</span>
        {count !== undefined && (
          <span
            aria-hidden="true"
            className={
              selected
                ? "text-caption font-semibold text-accent-text shrink-0"
                : "text-caption font-semibold text-secondary shrink-0"
            }
          >
            {count}
          </span>
        )}
      </span>
    </button>
  );
}
