import type { LucideIcon } from "lucide-react";
import { NavLink } from "react-router";

export interface TabBarItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Only active on an exact match (use for "/"). */
  end?: boolean;
}

interface TabBarProps {
  items: TabBarItem[];
}

export function TabBar({ items }: TabBarProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border-subtle bg-surface-glass backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex h-tabbar max-w-app">
        {items.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                [
                  "flex h-full min-h-touch flex-col items-center justify-center gap-0.5 text-caption transition-colors",
                  isActive ? "text-accent-text font-semibold" : "text-secondary font-medium",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={
                      isActive
                        ? "w-14 h-7.5 rounded-pill bg-accent-tint inline-flex items-center justify-center transition-colors"
                        : "w-14 h-7.5 rounded-pill inline-flex items-center justify-center transition-colors"
                    }
                  >
                    <Icon aria-hidden size={22} strokeWidth={1.75} />
                  </span>
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
