import { createContext, useContext } from "react";

export interface ToastOptions {
  message: string;
  actionLabel?: string;
  /** Runs when the action is tapped; the toast confirms it for a moment, then leaves. */
  onAction?: () => void | Promise<void>;
  /** What the toast says once the action ran ("Desfeito" when not given). */
  undoneMessage?: string;
}

export type ShowToast = (options: ToastOptions) => void;

export const ToastContext = createContext<ShowToast | null>(null);

/** Shows a toast that survives navigation (rendered by the app shell). */
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast must be used inside ToastProvider");
  return show;
}
