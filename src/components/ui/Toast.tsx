import { X } from "lucide-react";

/**
 * Where the toast sits. At the bottom it clears whatever the screen keeps there
 * (tab bar, FAB row, focus pill); "top" is only used while a sheet or dialog is open,
 * so the toast never covers the sheet's own buttons.
 */
export type ToastPlacement = "top" | "above-tabbar-fab" | "above-tabbar" | "above-fab" | "bottom";

const PLACEMENT_CLASSES: Record<ToastPlacement, string> = {
  top: "top-[calc(env(safe-area-inset-top)+var(--spacing-gutter))]",
  "above-tabbar-fab":
    "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter)+var(--spacing-fab)+var(--spacing)*3)]",
  "above-tabbar":
    "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter))]",
  "above-fab":
    "bottom-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter)+var(--spacing-fab)+var(--spacing)*3)]",
  bottom: "bottom-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter))]",
};

export interface ToastProps {
  /** Null keeps the live region mounted but empty, so screen readers announce the next message. */
  message: string | null;
  /** Changes with every new toast, so the entrance and the life line start over. */
  toastKey?: number;
  actionLabel?: string;
  onAction?: () => void;
  onClose?: () => void;
  /** Pause auto-dismiss while the pointer or focus is on the toast. */
  onHoldChange?: (held: boolean) => void;
  /** Paused: the life line stops where it is. */
  held?: boolean;
  /** How long the toast lives; the line along its bottom edge empties in this time. */
  durationMs: number;
  placement?: ToastPlacement;
}

/** Short message with an optional action (e.g. "Desfazer"), a close button and a life line. */
export function Toast({
  message,
  toastKey,
  actionLabel,
  onAction,
  onClose,
  onHoldChange,
  held = false,
  durationMs,
  placement = "bottom",
}: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        "fixed inset-x-0 z-50 mx-auto w-full max-w-app px-gutter pointer-events-none",
        PLACEMENT_CLASSES[placement],
      ].join(" ")}
    >
      {message && (
        <div
          key={toastKey}
          onPointerEnter={() => onHoldChange?.(true)}
          onPointerLeave={() => onHoldChange?.(false)}
          onFocus={() => onHoldChange?.(true)}
          onBlur={() => onHoldChange?.(false)}
          className={[
            "relative overflow-hidden pointer-events-auto min-h-row-min rounded-card border border-border-subtle bg-surface shadow-float pl-4 pr-1 py-0.5 flex items-center gap-1",
            placement === "top" ? "animate-toast-down" : "animate-toast-in",
          ].join(" ")}
        >
          <p className="flex-1 min-w-0 py-2.5 text-body text-primary">{message}</p>
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-touch px-3 rounded-button text-body-strong text-accent-text hover:bg-accent-tint shrink-0 cursor-pointer transition-colors"
            >
              {actionLabel}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar aviso"
              className="size-touch rounded-button text-secondary hover:bg-surface-tint hover:text-primary inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          <span
            aria-hidden="true"
            data-toast-life
            className="absolute inset-x-0 bottom-0 h-0.75 origin-left bg-accent animate-toast-life motion-reduce:hidden"
            style={{
              animationDuration: `${durationMs}ms`,
              animationPlayState: held ? "paused" : "running",
            }}
          />
        </div>
      )}
    </div>
  );
}
