import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface DashboardCardProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  headingId: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Standard card frame for /painel sections: 36x36 tinted icon badge, title, subtitle and optional right slot. */
export function DashboardCard({
  icon: Icon,
  title,
  subtitle,
  headingId,
  right,
  children,
  className,
}: DashboardCardProps) {
  return (
    <section
      aria-labelledby={headingId}
      className={[
        "bg-surface rounded-section p-card shadow-hairline flex flex-col gap-3",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-9 rounded-card bg-surface-tint text-primary flex items-center justify-center shrink-0">
            <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="flex flex-col min-w-0">
            <h2 id={headingId} className="text-heading text-primary truncate">
              {title}
            </h2>
            {subtitle && <span className="text-label text-secondary truncate">{subtitle}</span>}
          </div>
        </div>
        {right && <div className="flex items-center gap-1.5 shrink-0">{right}</div>}
      </div>
      {children}
    </section>
  );
}
