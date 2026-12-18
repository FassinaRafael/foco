import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Toast, type ToastPlacement } from "../components/ui/Toast";
import { ToastContext, type ToastOptions } from "./toastContext";
import { useModalOpen } from "./useModalOpen";

/** Long enough to reach "Desfazer" with a thumb, short enough not to linger. */
export const TOAST_DURATION_MS = 6000;

interface ToastProviderProps {
  children: ReactNode;
  /** Where the screen has room at the bottom; an open sheet or dialog moves the toast to the top. */
  placement?: Exclude<ToastPlacement, "top">;
}

interface ActiveToast extends ToastOptions {
  id: number;
}

export function ToastProvider({ children, placement = "bottom" }: ToastProviderProps) {
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const [held, setHeld] = useState(false);
  const nextId = useRef(0);
  // Time left for the toast on screen; holding it pauses the clock (and its life line).
  const life = useRef({ id: 0, remainingMs: TOAST_DURATION_MS });
  const modalOpen = useModalOpen(toast !== null);

  const show = useCallback((options: ToastOptions) => {
    nextId.current += 1;
    life.current = { id: nextId.current, remainingMs: TOAST_DURATION_MS };
    setToast({ ...options, id: nextId.current });
  }, []);

  const toastId = toast?.id;
  useEffect(() => {
    if (toastId === undefined || held) return;
    const startedAt = Date.now();
    const timer = setTimeout(
      () => setToast((current) => (current?.id === toastId ? null : current)),
      life.current.remainingMs,
    );
    return () => {
      clearTimeout(timer);
      // Paused (or replaced): keep what is left, only for this same toast.
      if (life.current.id === toastId) {
        life.current.remainingMs = Math.max(0, life.current.remainingMs - (Date.now() - startedAt));
      }
    };
  }, [toastId, held]);

  function close() {
    setToast(null);
    setHeld(false);
  }

  function handleAction() {
    const action = toast?.onAction;
    close();
    if (action) void action();
  }

  return (
    <ToastContext.Provider value={show}>
      {children}
      <Toast
        message={toast?.message ?? null}
        toastKey={toast?.id}
        actionLabel={toast?.actionLabel}
        onAction={toast?.onAction ? handleAction : undefined}
        onClose={close}
        onHoldChange={setHeld}
        held={held}
        durationMs={TOAST_DURATION_MS}
        placement={modalOpen ? "top" : placement}
      />
    </ToastContext.Provider>
  );
}
