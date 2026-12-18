import { useRef, type ReactNode, type RefObject } from "react";
import { useExitTransition, useKeptWhileOpen } from "../../lib/useExitTransition";
import { useModalFocusTrap } from "./useModalFocusTrap";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/** Centered modal dialog for desktop viewports, sharing BottomSheet's focus management. */
export function Dialog({ open, onClose, title, children, initialFocusRef }: DialogProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const leaving = useExitTransition(open, 150);
  const shownChildren = useKeptWhileOpen(open, children);

  useModalFocusTrap({ open, onClose, containerRef: dialogRef, initialFocusRef });

  if (!open && !leaving) return null;

  return (
    <div
      className={[
        "fixed inset-0 z-40 bg-scrim flex items-center justify-center p-gutter",
        leaving ? "animate-scrim-out pointer-events-none" : "animate-scrim-in",
      ].join(" ")}
      inert={leaving || undefined}
      onMouseDown={(event) => {
        if (open && event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        ref={dialogRef}
        role={leaving ? undefined : "dialog"}
        aria-modal={leaving ? undefined : "true"}
        aria-label={leaving ? undefined : title}
        aria-hidden={leaving || undefined}
        className={`w-full max-w-app max-h-[85dvh] overflow-y-auto overscroll-contain bg-surface border border-border-subtle rounded-section shadow-float p-card flex flex-col gap-4 ${leaving ? "animate-dialog-out" : "animate-dialog-in"}`}
      >
        {shownChildren}
      </section>
    </div>
  );
}
