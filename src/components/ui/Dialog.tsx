import { useRef, type ReactNode, type RefObject } from "react";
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

  useModalFocusTrap({ open, onClose, containerRef: dialogRef, initialFocusRef });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-scrim animate-scrim-in flex items-center justify-center p-gutter"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-app max-h-[85dvh] overflow-y-auto overscroll-contain bg-surface border border-border-subtle rounded-section shadow-float p-card flex flex-col gap-4"
      >
        {children}
      </section>
    </div>
  );
}
