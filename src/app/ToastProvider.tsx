import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Toast, type ToastPhase, type ToastPlacement } from "../components/ui/Toast";
import { ToastContext, type ToastOptions } from "./toastContext";
import { useModalOpen } from "./useModalOpen";

/** Long enough to reach "Desfazer" with a thumb, short enough not to linger. */
export const TOAST_DURATION_MS = 6000;
/** After Desfazer: the line refills and the toast says it worked, then leaves. */
export const TOAST_UNDONE_MS = 720;
/** The toast's exit (animate-toast-out). */
export const TOAST_EXIT_MS = 180;

interface ToastProviderProps {
  children: ReactNode;
  /** Where the screen has room at the bottom; an open sheet or dialog moves the toast to the top. */
  placement?: Exclude<ToastPlacement, "top">;
}

interface ActiveToast extends ToastOptions {
  id: number;
  phase: ToastPhase;
  /** How much of the life line was left when Desfazer was tapped (0 to 1). */
  lifeLeft?: number;
}

export function ToastProvider({ children, placement = "bottom" }: ToastProviderProps) {
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const [held, setHeld] = useState(false);
  const nextId = useRef(0);
  // Time left for the toast on screen; holding it pauses the clock (and its life line).
  const life = useRef({ id: 0, remainingMs: TOAST_DURATION_MS, runningSince: 0 });
  const modalOpen = useModalOpen(toast !== null);

  const show = useCallback((options: ToastOptions) => {
    nextId.current += 1;
    life.current = { id: nextId.current, remainingMs: TOAST_DURATION_MS, runningSince: 0 };
    setToast({ ...options, id: nextId.current, phase: "live" });
  }, []);

  const toastId = toast?.id;
  const phase = toast?.phase;
  useEffect(() => {
    if (toastId === undefined) return;
    const removeIfSame = () => setToast((current) => (current?.id === toastId ? null : current));
    if (phase === "undone") {
      const timer = setTimeout(
        () =>
          setToast((current) =>
            current?.id === toastId ? { ...current, phase: "leaving" } : current,
          ),
        TOAST_UNDONE_MS,
      );
      return () => clearTimeout(timer);
    }
    if (phase === "leaving") {
      const timer = setTimeout(removeIfSame, TOAST_EXIT_MS);
      return () => clearTimeout(timer);
    }
    if (held) return;
    const startedAt = Date.now();
    life.current.runningSince = startedAt;
    const timer = setTimeout(removeIfSame, life.current.remainingMs);
    return () => {
      clearTimeout(timer);
      // Paused (or replaced): keep what is left, only for this same toast.
      if (life.current.id === toastId) {
        life.current.remainingMs = Math.max(0, life.current.remainingMs - (Date.now() - startedAt));
        life.current.runningSince = 0;
      }
    };
  }, [toastId, phase, held]);

  function close() {
    setToast(null);
    setHeld(false);
  }

  function handleAction() {
    if (!toast || toast.phase !== "live") return;
    const action = toast.onAction;
    const { remainingMs, runningSince } = life.current;
    const left = remainingMs - (runningSince ? Date.now() - runningSince : 0);
    setToast({
      ...toast,
      phase: "undone",
      lifeLeft: Math.min(1, Math.max(0, left / TOAST_DURATION_MS)),
    });
    setHeld(false);
    // The action may show a toast of its own (an error); that one replaces this confirmation.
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
        phase={toast?.phase}
        undoneMessage={toast?.undoneMessage}
        lifeLeft={toast?.lifeLeft}
      />
    </ToastContext.Provider>
  );
}
