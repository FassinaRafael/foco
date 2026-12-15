import { useId, type ReactNode } from "react";

export interface SectionProps {
  label?: string;
  count?: number;
  action?: ReactNode;
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
}

export function Section({ label, count, action, ariaLabel, children, className }: SectionProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={label ? headingId : undefined}
      aria-label={!label ? ariaLabel : undefined}
      className={["bg-surface-tint rounded-section p-list flex flex-col gap-list", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      {label && (
        <header className="flex items-center justify-between pt-2 pl-2.5 pr-2 pb-1">
          <div className="flex items-center gap-1.5">
            <h2 id={headingId} className="text-label text-secondary">
              {label}
            </h2>
            {count !== undefined && (
              <span
                className="rounded-pill bg-surface px-1.75 py-0.25 text-caption font-semibold text-primary shadow-hairline"
                aria-hidden="true"
              >
                {count}
              </span>
            )}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
