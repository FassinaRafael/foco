import { createContext, useContext } from "react";

export interface ToastOptions {
  message: string;
  actionLabel?: string;
  /** Runs when the action is tapped; the toast closes first. */
  onAction?: () => void | Promise<void>;
}

export type ShowToast = (options: ToastOptions) => void;

export const ToastContext = createContext<ShowToast | null>(null);

/** Shows a toast that survives navigation (rendered by the app shell). */
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast must be used inside ToastProvider");
  return show;
}
