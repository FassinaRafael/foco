import type { LucideIcon } from "lucide-react";
import { Button } from "./Button";

export interface EmptyStateProps {
  icon: LucideIcon;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon: Icon, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <section
      aria-label={message}
      className="flex flex-1 flex-col items-center justify-center gap-3 py-12 px-5 text-center"
    >
      <span
        className="size-10 rounded-full bg-accent-tint text-accent-text inline-flex items-center justify-center"
        aria-hidden="true"
      >
        <Icon size={20} strokeWidth={1.75} />
      </span>
      <p className="text-body text-secondary max-w-64 text-pretty">{message}</p>
      {actionLabel && onAction && (
        <Button variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </section>
  );
}
