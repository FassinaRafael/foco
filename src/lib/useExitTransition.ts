import { useEffect, useState } from "react";

/**
 * True when the browser can play an exit animation and the user allows motion. jsdom (tests)
 * has neither matchMedia nor Element.animate, so there closes stay instant.
 */
export function canAnimateExit(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  if (typeof Element === "undefined" || typeof Element.prototype.animate !== "function") {
    return false;
  }
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Holds something on screen for `ms` after `open` turns false, so it can play its way out.
 * Returns true while it is leaving; reopening ends the leave at once.
 */
export function useExitTransition(open: boolean, ms: number): boolean {
  const [previousOpen, setPreviousOpen] = useState(open);
  const [leaving, setLeaving] = useState(false);

  if (open !== previousOpen) {
    setPreviousOpen(open);
    setLeaving(!open && canAnimateExit());
  }

  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => setLeaving(false), ms);
    return () => window.clearTimeout(id);
  }, [leaving, ms]);

  return leaving;
}

/**
 * The last `value` seen while `open`, so a closing sheet keeps showing what it had even after
 * the parent clears the state behind it. `value` must keep its identity across this
 * component's own re-renders (props, or a memoized object), or it would render forever.
 */
export function useKeptWhileOpen<T>(open: boolean, value: T): T {
  const [kept, setKept] = useState(value);
  if (open && kept !== value) setKept(value);
  return open ? value : kept;
}
