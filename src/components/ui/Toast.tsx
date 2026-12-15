export interface ToastProps {
  /** Null keeps the live region mounted but empty, so screen readers announce the next message. */
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
  /** Lift the toast above the tab bar and the FAB on screens that have them. */
  aboveTabBar?: boolean;
  /** Lift the toast above the focus pill on screens without a tab bar. */
  aboveFocusPill?: boolean;
  /** Pause auto-dismiss while the pointer or focus is on the toast. */
  onHoldChange?: (held: boolean) => void;
}

/** Short message at the bottom of the screen, with an optional action (e.g. "Desfazer"). */
export function Toast({
  message,
  actionLabel,
  onAction,
  aboveTabBar,
  aboveFocusPill,
  onHoldChange,
}: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        "fixed inset-x-0 z-30 mx-auto w-full max-w-app px-gutter pointer-events-none",
        aboveTabBar
          ? "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter)*2+var(--spacing-fab))]"
          : aboveFocusPill
            ? "bottom-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter)*2+var(--spacing-fab))]"
            : "bottom-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter))]",
      ].join(" ")}
    >
      {message && (
        <div
          onPointerEnter={() => onHoldChange?.(true)}
          onPointerLeave={() => onHoldChange?.(false)}
          onFocus={() => onHoldChange?.(true)}
          onBlur={() => onHoldChange?.(false)}
          className="pointer-events-auto min-h-row-min rounded-card bg-toast-bg animate-toast-in pl-4 pr-1.5 py-1 flex items-center justify-between gap-3"
        >
          <p className="text-body text-toast-text">{message}</p>
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-touch px-3 rounded-button text-body-strong text-toast-action hover:bg-toast-text/10 shrink-0 cursor-pointer transition-colors"
            >
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
