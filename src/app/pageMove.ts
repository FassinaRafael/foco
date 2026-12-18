import type { NavigationType } from "react-router";

export type PageMove =
  | ""
  | "moment-page-from-right"
  | "moment-page-from-left"
  | "animate-page-forward"
  | "animate-page-forward-alt"
  | "animate-page-back"
  | "animate-page-back-alt";

export interface PageMoveInput {
  /** Tab index of the screen being left, or -1 for a detail screen. */
  fromTab: number;
  /** Tab index of the screen being opened, or -1 for a detail screen. */
  toTab: number;
  navigationType: NavigationType | `${NavigationType}`;
  /** The class the screen wrapper has now. */
  current: PageMove;
}

/** Swaps to the other name of the same move, so a wrapper that keeps its key restarts it. */
function restart(move: "animate-page-forward" | "animate-page-back", current: PageMove): PageMove {
  return current === move ? `${move}-alt` : move;
}

/**
 * Which way the new screen comes in (DESIGN.md §5):
 * - tab to tab: from the side of its tab (the existing moment);
 * - into a detail screen (a note, a project, Ajustes): a short step forward, from the right;
 * - back (the browser's back, or from a detail screen to a tab): a short step back, from the left;
 * - a replace between detail screens (a new note getting its id) keeps what is there, no restart.
 * Detail screens share one wrapper key, so the class alternates with its -alt twin to restart.
 */
export function nextPageMove({ fromTab, toTab, navigationType, current }: PageMoveInput): PageMove {
  if (fromTab >= 0 && toTab >= 0) {
    return toTab > fromTab ? "moment-page-from-right" : "moment-page-from-left";
  }
  if (navigationType === "REPLACE") return fromTab < 0 && toTab < 0 ? current : "";
  if (toTab >= 0 || navigationType === "POP") return restart("animate-page-back", current);
  return restart("animate-page-forward", current);
}
