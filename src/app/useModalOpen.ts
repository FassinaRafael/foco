import { useCallback, useSyncExternalStore } from "react";

function modalIsOpen(): boolean {
  return document.querySelector('[aria-modal="true"]') !== null;
}

function noSubscription(): () => void {
  return () => {};
}

/**
 * Whether a bottom sheet or dialog is open. Only watches the page while `active`
 * (a toast is showing), so the observer costs nothing the rest of the time.
 */
export function useModalOpen(active: boolean): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!active) return noSubscription();
      const observer = new MutationObserver(onChange);
      observer.observe(document.body, { childList: true, subtree: true });
      return () => observer.disconnect();
    },
    [active],
  );
  const open = useSyncExternalStore(subscribe, modalIsOpen, () => false);
  return active && open;
}
