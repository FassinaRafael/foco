export interface ToastProps {
  /** Null keeps the live region mounted but empty, so screen readers announce the next message. */
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
  /** Pause auto-dismiss while the pointer or focus is on the toast. */
  onHoldChange?: (held: boolean) => void;
}

/** Short message at the top of the screen, with an optional action (e.g. "Desfazer"). */
export function Toast({ message, actionLabel, onAction, onHoldChange }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+var(--spacing-gutter))] z-30 mx-auto w-full max-w-app px-gutter pointer-events-none"
    >
      {message && (
        <div
          onPointerEnter={() => onHoldChange?.(true)}
          onPointerLeave={() => onHoldChange?.(false)}
          onFocus={() => onHoldChange?.(true)}
          onBlur={() => onHoldChange?.(false)}
          className="pointer-events-auto min-h-row-min rounded-card border border-border-subtle bg-surface shadow-float animate-toast-down pl-4 pr-1.5 py-1 flex items-center justify-between gap-3"
        >
          <p className="text-body text-primary">{message}</p>
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-touch px-3 rounded-button text-body-strong text-accent-text hover:bg-accent-tint shrink-0 cursor-pointer transition-colors"
            >
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
