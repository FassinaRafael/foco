import { useSyncExternalStore } from "react";
import type { ID, ISODate } from "../data/types";

// Device-local (not data, not in the backup): what the foco moved today when the day ran late,
// for Hoje's notice and its Desfazer. Only today's entry matters; an older one reads as empty.
const DAY_REFIT_KEY = "foco_day_refit_v1";

export interface DayRefitMove {
  id: ID;
  /** The time before the first move today. */
  from: string;
  /** The time now. */
  to: string;
}

export interface DayRefitState {
  day: ISODate;
  /** Moves not yet seen or undone, merged across the day's refits. */
  moves: DayRefitMove[];
  /** The notice was closed: the next refit starts a new list. */
  seen?: boolean;
  /** Desfazer was pressed: no more automatic moves today, until the day is fitted again. */
  paused?: boolean;
  /** Tasks whose "não coube" notice was closed today. */
  skipped?: ID[];
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return localStorage.getItem(DAY_REFIT_KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): DayRefitState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<DayRefitState>;
    if (typeof value.day !== "string" || !DATE_KEY.test(value.day)) return null;
    const moves = Array.isArray(value.moves)
      ? value.moves.filter(
          (move): move is DayRefitMove =>
            typeof move?.id === "string" &&
            typeof move.from === "string" &&
            TIME.test(move.from) &&
            typeof move.to === "string" &&
            TIME.test(move.to),
        )
      : [];
    const skipped = Array.isArray(value.skipped)
      ? value.skipped.filter((id): id is ID => typeof id === "string")
      : [];
    return {
      day: value.day,
      moves,
      ...(value.seen === true ? { seen: true } : {}),
      ...(value.paused === true ? { paused: true } : {}),
      ...(skipped.length > 0 ? { skipped } : {}),
    };
  } catch {
    return null;
  }
}

function write(state: DayRefitState | null): void {
  try {
    if (state) localStorage.setItem(DAY_REFIT_KEY, JSON.stringify(state));
    else localStorage.removeItem(DAY_REFIT_KEY);
  } catch {
    // Private mode: the notice may not show, and the day isn't paused. Harmless.
  }
  for (const listener of listeners) listener();
}

/** Today's state, or a fresh one when what is stored belongs to another day. */
export function getDayRefit(today: ISODate): DayRefitState {
  const state = parse(readRaw());
  return state?.day === today ? state : { day: today, moves: [] };
}

/** Adds the moves of a refit, keeping each task's first time of the day. */
export function recordRefit(today: ISODate, moves: readonly DayRefitMove[]): void {
  const state = getDayRefit(today);
  const merged = state.seen ? [] : [...state.moves];
  for (const move of moves) {
    const earlier = merged.findIndex((item) => item.id === move.id);
    if (earlier === -1) merged.push({ ...move });
    else merged[earlier] = { id: move.id, from: merged[earlier]?.from ?? move.from, to: move.to };
  }
  const next: DayRefitState = { ...state, moves: merged.filter((move) => move.from !== move.to) };
  delete next.seen;
  write(next);
}

/** Closes the notice; the moves stay done. */
export function markRefitSeen(today: ISODate): void {
  write({ ...getDayRefit(today), moves: [], seen: true });
}

/** After Desfazer: the times went back, and the foco stops moving them today. */
export function pauseRefit(today: ISODate): void {
  write({ ...getDayRefit(today), moves: [], paused: true });
}

/** Closes the "não coube" notice for these tasks, for the rest of the day. */
export function skipUnplaced(today: ISODate, ids: readonly ID[]): void {
  const state = getDayRefit(today);
  write({ ...state, skipped: [...new Set([...(state.skipped ?? []), ...ids])] });
}

/** The day was fitted again: automatic moves are back on. */
export function resetRefit(): void {
  write(null);
}

let cachedRaw: string | null | undefined;
let cachedState: DayRefitState | null = null;

function getSnapshot(): DayRefitState | null {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedState = parse(raw);
  }
  return cachedState;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === DAY_REFIT_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Today's refit state, kept in sync with the app shell and other tabs. */
export function useDayRefit(today: ISODate): DayRefitState {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => null);
  return state?.day === today ? state : { day: today, moves: [] };
}
