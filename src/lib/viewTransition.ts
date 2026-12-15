import { flushSync } from "react-dom";

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown;
};

/**
 * Runs a React state update inside a View Transition when the browser has one and the
 * user allows motion; otherwise just runs it.
 */
export function runViewTransition(update: () => void): void {
  const doc = document as ViewTransitionDocument;
  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (typeof doc.startViewTransition !== "function" || reduceMotion) {
    update();
    return;
  }
  doc.startViewTransition(() => flushSync(update));
}
