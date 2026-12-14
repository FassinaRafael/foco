import { ArrowLeft, X } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

export interface BackHeaderProps {
  backTo?: string;
  onBack?: () => void;
  backLabel?: string;
  backIcon?: "arrow" | "close";
  title?: string;
  right?: ReactNode;
}

export function BackHeader({
  backTo,
  onBack,
  backLabel = "Voltar",
  backIcon = "arrow",
  title,
  right,
}: BackHeaderProps) {
  const Icon = backIcon === "close" ? X : ArrowLeft;
  const controlClasses =
    "size-touch -ml-2.5 rounded-button text-primary hover:bg-surface-tint inline-flex items-center justify-center transition-colors shrink-0";

  return (
    <header className="flex items-center justify-between gap-2 pb-1">
      <div className="flex items-center gap-2 min-w-0">
        {backTo ? (
          <Link to={backTo} aria-label={backLabel} className={controlClasses}>
            <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        ) : (
          <button type="button" onClick={onBack} aria-label={backLabel} className={controlClasses}>
            <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
        {title && <h1 className="text-heading text-primary truncate">{title}</h1>}
      </div>
      {right && <div className="flex items-center gap-1 shrink-0">{right}</div>}
    </header>
  );
}
