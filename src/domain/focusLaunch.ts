import { focusStatus, type FocusSession } from "./focus";

/** What the user asked to focus on: a task, an event or just a title. */
export interface FocusTarget {
  title: string;
  taskId?: string;
  eventId?: string;
  /** End of an ongoing event, to suggest a duration that ends with it. */
  eventEnd?: string;
}

export type FocusSheetMode = "start" | "update" | "replace";

function sameItem(session: FocusSession, target: FocusTarget): boolean {
  if (target.taskId !== undefined && session.taskId === target.taskId) return true;
  return target.eventId !== undefined && session.eventId === target.eventId;
}

/**
 * How the focus sheet treats a request: `target` null means "adjust the current session".
 * Null result = nothing to adjust (the session is gone).
 */
export function focusSheetMode(
  session: FocusSession | null,
  target: FocusTarget | null,
  now: Date,
): FocusSheetMode | null {
  if (!session) return target ? "start" : null;
  if (!target) return "update";
  if (!sameItem(session, target)) return "replace";
  return focusStatus(session, now) === "finished" ? "start" : "update";
}
