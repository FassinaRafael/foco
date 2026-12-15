import { useSyncExternalStore } from "react";
import {
  createFocusSession,
  extendFocus,
  isStaleFocus,
  parseFocusSession,
  pauseFocus,
  resumeFocus,
  setFocusDuration,
  type FocusSession,
} from "../domain/focus";
import { newId } from "./ids";

/**
 * The active focus session lives in localStorage, like the theme: it is ephemeral
 * device state, never in the database or the backup.
 */
export const FOCUS_STORAGE_KEY = "foco_focus_v1";
export const FOCUS_LAST_MINUTES_KEY = "foco_focus_last_minutes_v1";

const listeners = new Set<() => void>();

// Values whose write to localStorage failed (private mode, quota): they live in memory for
// this page, `null` meaning removed. A later successful write takes over again.
const memory = new Map<string, string | null>();

function notify(): void {
  for (const listener of listeners) listener();
}

function getItem(key: string): string | null {
  const remembered = memory.get(key);
  if (remembered !== undefined) return remembered;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function setItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    // Private browsing or disabled storage: the value lasts for this page only.
    memory.set(key, value);
  }
}

function removeItem(key: string): void {
  if (memory.has(key)) memory.set(key, null);
  try {
    localStorage.removeItem(key);
    memory.delete(key);
  } catch {
    // Storage unavailable: the in-memory `null` above stands for the removal.
  }
}

function parseRaw(raw: string | null, now: Date): FocusSession | null {
  if (raw === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const session = parseFocusSession(value);
  return session && !isStaleFocus(session, now) ? session : null;
}

/** The stored session; an invalid or stale value is removed and gives `null`. */
export function readFocusSession(now: Date = new Date()): FocusSession | null {
  const raw = getItem(FOCUS_STORAGE_KEY);
  const session = parseRaw(raw, now);
  if (raw !== null && !session) removeItem(FOCUS_STORAGE_KEY);
  return session;
}

function write(session: FocusSession | null): void {
  if (session) setItem(FOCUS_STORAGE_KEY, JSON.stringify(session));
  else removeItem(FOCUS_STORAGE_KEY);
  notify();
}

function update(change: (session: FocusSession, now: Date) => FocusSession): void {
  const now = new Date();
  const session = readFocusSession(now);
  if (session) write(change(session, now));
}

export const focusActions = {
  start(input: { title: string; taskId?: string; eventId?: string; durationMinutes: number }) {
    const session = createFocusSession(input, new Date(), newId());
    setItem(FOCUS_LAST_MINUTES_KEY, String(session.durationMinutes));
    write(session);
  },
  pause() {
    update(pauseFocus);
  },
  resume() {
    update(resumeFocus);
  },
  setDuration(minutes: number) {
    update((session) => setFocusDuration(session, minutes));
  },
  extend(addMinutes: number) {
    update((session, now) => extendFocus(session, addMinutes, now));
  },
  stop() {
    write(null);
  },
};

export function readLastFocusMinutes(): number | undefined {
  const raw = getItem(FOCUS_LAST_MINUTES_KEY);
  const minutes = raw === null ? NaN : Number(raw);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : undefined;
}

// useSyncExternalStore needs a stable snapshot: re-parse only when the raw value changes.
let cachedRaw: string | null | undefined;
let cachedSession: FocusSession | null = null;

function getSnapshot(): FocusSession | null {
  const raw = getItem(FOCUS_STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSession = parseRaw(raw, new Date());
  }
  return cachedSession;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FOCUS_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The active session, kept in sync with other tabs through the `storage` event. */
export function useFocusSession(): FocusSession | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
