import { useRef, useState, type ReactNode, type RefObject } from "react";
import { usePointerDrag } from "../../lib/usePointerDrag";
import { useModalFocusTrap } from "./useModalFocusTrap";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /**
   * Element focused on open. Use the safe choice ("Cancelar") in destructive confirmations,
   * so Enter/Space right after opening does not confirm. Defaults to the first input, then
   * the first focusable element.
   */
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/** Released past this distance (px) or speed (px/ms) downwards, the sheet closes. */
const CLOSE_DISTANCE = 96;
const CLOSE_VELOCITY = 0.5;

export function BottomSheet({ open, onClose, title, children, initialFocusRef }: BottomSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const canDrag = useRef(false);

  const drag = usePointerDrag({
    onStart: () => {
      canDrag.current = (sheetRef.current?.scrollTop ?? 0) <= 0;
      setDragging(canDrag.current);
    },
    onMove: ({ dy }) => {
      if (canDrag.current) setDragY(Math.max(0, dy));
    },
    onEnd: ({ dy, velocityY }) => {
      setDragging(false);
      setDragY(0);
      if (canDrag.current && (dy > CLOSE_DISTANCE || velocityY > CLOSE_VELOCITY)) onClose();
      canDrag.current = false;
    },
  });

  useModalFocusTrap({ open, onClose, containerRef: sheetRef, initialFocusRef });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-scrim animate-scrim-in flex items-end justify-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={[
          "w-full max-w-app",
          dragging ? "" : "motion-safe:transition-transform motion-safe:duration-180 ease-out",
        ].join(" ")}
        style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
      >
        <section
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="w-full max-h-[85dvh] overflow-y-auto overscroll-contain bg-surface border-t border-border-subtle rounded-t-section shadow-float animate-sheet-up px-gutter pt-2 pb-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter))] flex flex-col gap-4"
        >
          <div
            data-sheet-handle
            aria-hidden="true"
            onPointerDown={drag.onPointerDown}
            className="-mx-gutter -mt-2 -mb-4 h-touch shrink-0 flex justify-center pt-2 touch-none cursor-grab"
          >
            <div className="w-9 h-1 rounded-pill bg-control-off" />
          </div>
          {children}
        </section>
      </div>
    </div>
  );
}
