import { useEffect, useRef, type ReactNode, type RefObject } from "react";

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

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function BottomSheet({ open, onClose, title, children, initialFocusRef }: BottomSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const sheet = sheetRef.current;
    const initial = initialFocusRef?.current;
    if (initial) {
      initial.focus();
    } else if (sheet) {
      const preferredInput = sheet.querySelector<HTMLElement>(
        "textarea:not([disabled]), input:not([disabled])",
      );
      const firstFocusable = preferredInput ?? sheet.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      firstFocusable?.focus();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === "Tab" && sheetRef.current) {
        const focusables = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!first || !last) return;

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, initialFocusRef]);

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
      <section
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-app max-h-[85dvh] overflow-y-auto overscroll-contain bg-surface border-t border-border-subtle rounded-t-section shadow-float animate-sheet-up px-gutter pt-2 pb-[calc(env(safe-area-inset-bottom)+var(--spacing-gutter))] flex flex-col gap-4"
      >
        <div className="w-9 h-1 rounded-pill bg-control-off mx-auto" aria-hidden="true" />
        {children}
      </section>
    </div>
  );
}
