import { Plus, type LucideIcon } from "lucide-react";

export interface FabProps {
  onClick: () => void;
  label: string;
  icon?: LucideIcon;
}

export function Fab({ onClick, label, icon: Icon = Plus }: FabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="fixed z-20 size-fab rounded-fab bg-accent text-white shadow-float inline-flex items-center justify-center hover:bg-accent-pressed active:bg-accent-pressed transition-colors cursor-pointer bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-screen))] right-[max(var(--spacing-screen),calc(50%-var(--container-app)/2+var(--spacing-screen)))]"
    >
      <Icon size={24} strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}
