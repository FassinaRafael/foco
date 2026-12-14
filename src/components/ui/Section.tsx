import { useId, type ReactNode } from "react";

export interface SectionProps {
  label?: string;
  action?: ReactNode;
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
}

export function Section({ label, action, ariaLabel, children, className }: SectionProps) {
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
          <h2 id={headingId} className="text-label text-secondary">
            {label}
          </h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
