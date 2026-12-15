import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

export interface HabitLinkRowProps {
  name: string;
  detail: string;
  to: string;
  muted?: boolean;
}

/** A habit that is not checked off from the list (not due today, or archived). */
export function HabitLinkRow({ name, detail, to, muted = false }: HabitLinkRowProps) {
  return (
    <li>
      <Link
        to={to}
        className="bg-surface rounded-card shadow-hairline px-row py-2.5 min-h-row-min flex items-center gap-3 hover:bg-surface-dim transition-colors"
      >
        <span
          className={[
            "flex-1 min-w-0 truncate text-body",
            muted ? "text-secondary" : "text-primary",
          ].join(" ")}
        >
          {name}
        </span>
        <span className="text-label text-secondary shrink-0">{detail}</span>
        <ChevronRight
          size={16}
          strokeWidth={1.75}
          className="text-secondary shrink-0"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}
