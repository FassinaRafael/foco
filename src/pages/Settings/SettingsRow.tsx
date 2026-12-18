import { ChevronRight, type LucideIcon } from "lucide-react";

export interface SettingsRowProps {
  icon: LucideIcon;
  label: string;
  onClick: () => Promise<void> | void;
  disabled?: boolean;
}

export function SettingsRow({ icon: Icon, label, onClick, disabled = false }: SettingsRowProps) {
  return (
    <button
      type="button"
      onClick={() => void onClick()}
      disabled={disabled}
      className="bg-surface rounded-card px-row py-2.5 min-h-row-min w-full shadow-hairline flex items-center justify-between gap-3 text-left hover:bg-surface/80 active:scale-[0.99] transition-[transform,background-color] cursor-pointer disabled:opacity-50 disabled:cursor-wait"
    >
      <div className="flex items-center gap-3">
        <Icon size={20} strokeWidth={1.75} className="text-secondary shrink-0" aria-hidden="true" />
        <span className="text-body text-primary">{label}</span>
      </div>
      <ChevronRight
        size={16}
        strokeWidth={1.75}
        className="text-secondary shrink-0"
        aria-hidden="true"
      />
    </button>
  );
}
