import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface TaskPropertyRowProps {
  icon: LucideIcon;
  label: string;
  /** The value side of the row. */
  children: ReactNode;
  /** When given, the whole row is a button. */
  onClick?: () => void;
  /** Accessible name for the row button (defaults to the visible text). */
  ariaLabel?: string;
}

const ROW =
  "bg-surface rounded-card px-row py-2.5 min-h-row-min shadow-hairline flex items-center justify-between gap-3";

/** One "icon · label ··· value" row of the task properties section. */
export function TaskPropertyRow({
  icon: Icon,
  label,
  children,
  onClick,
  ariaLabel,
}: TaskPropertyRowProps) {
  const content = (
    <>
      <span className="flex items-center gap-3">
        <Icon size={20} strokeWidth={1.75} className="text-secondary shrink-0" aria-hidden="true" />
        <span className="text-body text-secondary">{label}</span>
      </span>
      {children}
    </>
  );

  if (!onClick) return <div className={ROW}>{content}</div>;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`${ROW} w-full text-left hover:bg-surface/80 active:scale-[0.99] transition-[transform,background-color] cursor-pointer`}
    >
      {content}
    </button>
  );
}
