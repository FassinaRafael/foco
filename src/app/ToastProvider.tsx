import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Toast } from "../components/ui/Toast";
import { ToastContext, type ToastOptions } from "./toastContext";

/** Long enough to reach "Desfazer" with a thumb, short enough not to linger. */
export const TOAST_DURATION_MS = 6000;

interface ToastProviderProps {
  children: ReactNode;
  aboveTabBar: boolean;
  aboveFocusPill?: boolean;
}

interface ActiveToast extends ToastOptions {
  id: number;
}

export function ToastProvider({ children, aboveTabBar, aboveFocusPill }: ToastProviderProps) {
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const [held, setHeld] = useState(false);
  const nextId = useRef(0);

  const show = useCallback((options: ToastOptions) => {
    nextId.current += 1;
    setToast({ ...options, id: nextId.current });
  }, []);

  // A new toast (new id) restarts the timer; holding it pauses the timer.
  const toastId = toast?.id;
  useEffect(() => {
    if (toastId === undefined || held) return;
    const timer = setTimeout(
      () => setToast((current) => (current?.id === toastId ? null : current)),
      TOAST_DURATION_MS,
    );
    return () => clearTimeout(timer);
  }, [toastId, held]);

  function handleAction() {
    const action = toast?.onAction;
    setToast(null);
    setHeld(false);
    if (action) void action();
  }

  return (
    <ToastContext.Provider value={show}>
      {children}
      <Toast
        message={toast?.message ?? null}
        actionLabel={toast?.actionLabel}
        onAction={toast?.onAction ? handleAction : undefined}
        aboveTabBar={aboveTabBar}
        aboveFocusPill={aboveFocusPill}
        onHoldChange={setHeld}
      />
    </ToastContext.Provider>
  );
}
