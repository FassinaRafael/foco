import { Plus, type LucideIcon } from "lucide-react";

export interface FabProps {
  onClick: () => void;
  label: string;
  icon?: LucideIcon;
  /** The sheet it opens is showing: the "+" turns 45° (no turn with reduced motion). */
  expanded?: boolean;
}

export function Fab({ onClick, label, icon: Icon = Plus, expanded }: FabProps) {
  return (
    <button
      type="button"
      data-fab="true"
      onClick={onClick}
      aria-label={label}
      aria-expanded={expanded}
      className="fixed z-20 size-fab rounded-fab bg-accent text-white shadow-fab inline-flex items-center justify-center hover:bg-accent-pressed active:bg-accent-pressed active:scale-95 transition-[transform,background-color] cursor-pointer bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter))] right-[max(var(--spacing-gutter),calc(50%-var(--container-app)/2+var(--spacing-gutter)))]"
    >
      <Icon
        size={24}
        strokeWidth={1.75}
        aria-hidden="true"
        className={[
          "motion-safe:transition-transform motion-safe:duration-200 ease-out",
          expanded ? "motion-safe:rotate-45" : "",
        ].join(" ")}
      />
    </button>
  );
}
