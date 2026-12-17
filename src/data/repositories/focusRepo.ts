import { db } from "../db";
import type { FocusRecord } from "../types";
import { seriesIdFromId } from "../../domain/events";
import { focusEndedAt, focusedMinutes, type FocusSession } from "../../domain/focus";

/** Below this, a session is a false start and is not kept. */
export const MIN_RECORDED_MINUTES = 1;

/**
 * Keeps an ended focus session in the history (with the task's project). Saving the same
 * session again replaces it. Returns the record, or `undefined` when it was too short.
 */
export async function recordFocusSession(
  session: FocusSession,
  now: Date,
): Promise<FocusRecord | undefined> {
  const minutes = focusedMinutes(session, now);
  if (minutes < MIN_RECORDED_MINUTES) return undefined;
  const task = session.taskId ? await db.tasks.get(session.taskId) : undefined;
  const record: FocusRecord = {
    id: session.id,
    title: session.title,
    startedAt: session.startedAt,
    endedAt: focusEndedAt(session, now).toISOString(),
    minutes,
    ...(session.taskId ? { taskId: session.taskId } : {}),
    ...(session.eventId ? { eventId: seriesIdFromId(session.eventId) } : {}),
    ...(task?.projectId ? { projectId: task.projectId } : {}),
  };
  await db.focusSessions.put(record);
  return record;
}
