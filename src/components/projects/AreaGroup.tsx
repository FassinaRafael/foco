import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Section } from "../ui/Section";

export interface AreaGroupProps {
  label: string;
  icon?: LucideIcon;
  count?: number;
  children: ReactNode;
}

export function AreaGroup({ label, icon: Icon, count, children }: AreaGroupProps) {
  if (!Icon) {
    return (
      <Section label={label} count={count}>
        {children}
      </Section>
    );
  }

  return (
    <Section ariaLabel={label}>
      <header className="flex items-center justify-between pt-2 pl-2.5 pr-2 pb-1">
        <div className="flex items-center gap-1.5">
          <Icon
            size={14}
            strokeWidth={1.75}
            className="text-secondary shrink-0"
            aria-hidden="true"
          />
          <h2 className="text-label text-secondary">{label}</h2>
          {count !== undefined && (
            <span
              className="rounded-pill bg-surface px-1.75 py-0.25 text-caption font-semibold text-primary shadow-hairline"
              aria-hidden="true"
            >
              {count}
            </span>
          )}
        </div>
      </header>
      {children}
    </Section>
  );
}
