/** A focus session: a timer derived from timestamps, never from counted ticks. */
export interface FocusSession {
  id: string;
  title: string;
  taskId?: string;
  eventId?: string;
  startedAt: string; // ISO
  durationMinutes: number;
  pausedAt?: string; // ISO; present = paused
  pausedMs: number;
}

export type FocusStatus = "running" | "paused" | "finished";

export const FOCUS_MIN = 5,
  FOCUS_MAX = 120,
  FOCUS_STEP = 5,
  FOCUS_DEFAULT = 25;

const MINUTE_MS = 60_000;
const STALE_MS = 12 * 60 * MINUTE_MS;

/** Rounds to the 5-minute step and keeps it within 5–120. */
export function clampFocusMinutes(minutes: number): number {
  const stepped = Math.round(minutes / FOCUS_STEP) * FOCUS_STEP;
  return Math.min(FOCUS_MAX, Math.max(FOCUS_MIN, stepped));
}

export function createFocusSession(
  input: { title: string; taskId?: string; eventId?: string; durationMinutes: number },
  now: Date,
  id: string,
): FocusSession {
  const session: FocusSession = {
    id,
    title: input.title,
    startedAt: now.toISOString(),
    durationMinutes: clampFocusMinutes(input.durationMinutes),
    pausedMs: 0,
  };
  if (input.taskId) session.taskId = input.taskId;
  if (input.eventId) session.eventId = input.eventId;
  return session;
}

/** Focused time so far: wall time since the start minus every pause (the current one included). */
export function elapsedMs(session: FocusSession, now: Date): number {
  const until = session.pausedAt ? Date.parse(session.pausedAt) : now.getTime();
  return Math.max(0, until - Date.parse(session.startedAt) - session.pausedMs);
}

export function remainingMs(session: FocusSession, now: Date): number {
  return Math.max(0, session.durationMinutes * MINUTE_MS - elapsedMs(session, now));
}

export function focusStatus(session: FocusSession, now: Date): FocusStatus {
  if (remainingMs(session, now) === 0) return "finished";
  return session.pausedAt ? "paused" : "running";
}

/** Idempotent: a paused or finished session comes back unchanged. */
export function pauseFocus(session: FocusSession, now: Date): FocusSession {
  if (focusStatus(session, now) !== "running") return session;
  return { ...session, pausedAt: now.toISOString() };
}

/** Adds the pause to `pausedMs`; a session that is not paused comes back unchanged. */
export function resumeFocus(session: FocusSession, now: Date): FocusSession {
  if (!session.pausedAt) return session;
  const { pausedAt, ...rest } = session;
  const paused = Math.max(0, now.getTime() - Date.parse(pausedAt));
  return { ...rest, pausedMs: session.pausedMs + paused };
}

export function setFocusDuration(session: FocusSession, minutes: number): FocusSession {
  return { ...session, durationMinutes: clampFocusMinutes(minutes) };
}

/**
 * Adds minutes. A finished session restarts now with just the added minutes, so "+5"
 * always means five more minutes from now, however long ago it ended.
 */
export function extendFocus(session: FocusSession, addMinutes: number, now: Date): FocusSession {
  if (focusStatus(session, now) === "finished") {
    const restarted: FocusSession = { ...session };
    delete restarted.pausedAt;
    return {
      ...restarted,
      startedAt: now.toISOString(),
      pausedMs: 0,
      durationMinutes: Math.min(FOCUS_MAX, addMinutes),
    };
  }
  return {
    ...session,
    durationMinutes: Math.min(FOCUS_MAX, session.durationMinutes + addMinutes),
  };
}

/** When the focus ended: the timer's end once finished, the pause while paused, else now. */
export function focusEndedAt(session: FocusSession, now: Date): Date {
  if (focusStatus(session, now) === "finished") {
    return new Date(
      Date.parse(session.startedAt) + session.pausedMs + session.durationMinutes * MINUTE_MS,
    );
  }
  return session.pausedAt ? new Date(session.pausedAt) : now;
}

/** Whole minutes focused, pauses left out and capped at the planned duration. */
export function focusedMinutes(session: FocusSession, now: Date): number {
  const ms = Math.min(elapsedMs(session, now), session.durationMinutes * MINUTE_MS);
  return Math.floor(ms / MINUTE_MS);
}

/** A session that finished more than 12 h ago. */
export function isStaleFocus(session: FocusSession, now: Date): boolean {
  if (focusStatus(session, now) !== "finished") return false;
  const endedAt =
    Date.parse(session.startedAt) + session.pausedMs + session.durationMinutes * MINUTE_MS;
  return now.getTime() - endedAt > STALE_MS;
}

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === "string";
}

/** Validates a stored value; anything malformed or from another version gives `null`. */
export function parseFocusSession(raw: unknown): FocusSession | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string" || typeof r.title !== "string") return null;
  if (!isIsoDate(r.startedAt)) return null;
  if (
    typeof r.durationMinutes !== "number" ||
    !Number.isFinite(r.durationMinutes) ||
    r.durationMinutes <= 0 ||
    r.durationMinutes > FOCUS_MAX
  ) {
    return null;
  }
  if (typeof r.pausedMs !== "number" || !Number.isFinite(r.pausedMs) || r.pausedMs < 0) {
    return null;
  }
  if (r.pausedAt !== undefined && !isIsoDate(r.pausedAt)) return null;
  if (!isOptionalString(r.taskId) || !isOptionalString(r.eventId)) return null;

  const session: FocusSession = {
    id: r.id,
    title: r.title,
    startedAt: r.startedAt,
    durationMinutes: r.durationMinutes,
    pausedMs: r.pausedMs,
  };
  if (typeof r.taskId === "string") session.taskId = r.taskId;
  if (typeof r.eventId === "string") session.eventId = r.eventId;
  if (typeof r.pausedAt === "string") session.pausedAt = r.pausedAt;
  return session;
}

/** Ongoing event: minutes until its end (rounded up to the step) > last duration used > 25. */
export function initialFocusMinutes(input: {
  now: Date;
  eventEnd?: string;
  lastMinutes?: number;
}): number {
  if (input.eventEnd) {
    const left = (Date.parse(input.eventEnd) - input.now.getTime()) / MINUTE_MS;
    if (left > 0) return clampFocusMinutes(Math.ceil(left / FOCUS_STEP) * FOCUS_STEP);
  }
  if (input.lastMinutes !== undefined) return clampFocusMinutes(input.lastMinutes);
  return FOCUS_DEFAULT;
}
