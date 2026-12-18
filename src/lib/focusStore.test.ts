import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { remainingMs } from "../domain/focus";
import {
  FOCUS_LAST_MINUTES_KEY,
  FOCUS_STORAGE_KEY,
  focusActions,
  onFocusEnd,
  readFocusSession,
  readLastFocusMinutes,
  useFocusSession,
} from "./focusStore";

const MIN = 60_000;
const start = new Date("2026-12-15T10:00:00-03:00");

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(start);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("focusStore", () => {
  it("keeps the remaining time across a reopen", () => {
    focusActions.start({ title: "Estudar", taskId: "t1", durationMinutes: 25 });
    const stored = readFocusSession();
    expect(stored).toMatchObject({ title: "Estudar", taskId: "t1", durationMinutes: 25 });

    vi.setSystemTime(new Date(start.getTime() + 10 * MIN));
    const reopened = readFocusSession();
    expect(reopened).not.toBeNull();
    expect(remainingMs(reopened!, new Date())).toBe(15 * MIN);
  });

  it("restores a stopped session, but never over a newer one", () => {
    focusActions.start({ title: "Estudar", taskId: "t1", durationMinutes: 25 });
    const session = readFocusSession()!;
    focusActions.stop();
    focusActions.restore(session);
    expect(readFocusSession()).toEqual(session);

    focusActions.stop();
    focusActions.start({ title: "Ler", durationMinutes: 30 });
    focusActions.restore(session);
    expect(readFocusSession()?.title).toBe("Ler");
  });

  it("stores pause, resume and stop", () => {
    focusActions.start({ title: "Ler", durationMinutes: 30 });
    vi.setSystemTime(new Date(start.getTime() + 5 * MIN));
    focusActions.pause();
    expect(readFocusSession()?.pausedAt).toBeDefined();

    vi.setSystemTime(new Date(start.getTime() + 15 * MIN));
    focusActions.resume();
    const resumed = readFocusSession();
    expect(resumed?.pausedAt).toBeUndefined();
    expect(resumed?.pausedMs).toBe(10 * MIN);

    focusActions.stop();
    expect(localStorage.getItem(FOCUS_STORAGE_KEY)).toBeNull();
    expect(readFocusSession()).toBeNull();
  });

  it("changes and extends the duration", () => {
    focusActions.start({ title: "Ler", durationMinutes: 30 });
    focusActions.setDuration(45);
    expect(readFocusSession()?.durationMinutes).toBe(45);
    focusActions.extend(5);
    expect(readFocusSession()?.durationMinutes).toBe(50);
  });

  it("drops a corrupted value", () => {
    localStorage.setItem(FOCUS_STORAGE_KEY, "{");
    expect(readFocusSession()).toBeNull();
    expect(localStorage.getItem(FOCUS_STORAGE_KEY)).toBeNull();
  });

  it("drops a session that finished more than 12 hours ago", () => {
    focusActions.start({ title: "Ler", durationMinutes: 25 });
    vi.setSystemTime(new Date(start.getTime() + 13 * 60 * MIN));
    expect(readFocusSession()).toBeNull();
    expect(localStorage.getItem(FOCUS_STORAGE_KEY)).toBeNull();
  });

  it("updates the hook when another tab writes", () => {
    const { result } = renderHook(() => useFocusSession());
    expect(result.current).toBeNull();

    act(() => focusActions.start({ title: "Ler", durationMinutes: 25 }));
    expect(result.current?.title).toBe("Ler");

    const other = { ...result.current!, title: "Outra aba", pausedAt: new Date().toISOString() };
    act(() => {
      localStorage.setItem(FOCUS_STORAGE_KEY, JSON.stringify(other));
      window.dispatchEvent(new StorageEvent("storage", { key: FOCUS_STORAGE_KEY }));
    });
    expect(result.current?.title).toBe("Outra aba");
    expect(result.current?.pausedAt).toBeDefined();
  });

  it("remembers the last duration used", () => {
    expect(readLastFocusMinutes()).toBeUndefined();
    focusActions.start({ title: "Ler", durationMinutes: 50 });
    expect(readLastFocusMinutes()).toBe(50);
  });

  it("keeps the session for this page when storage cannot be written", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    const { result } = renderHook(() => useFocusSession());
    try {
      act(() => focusActions.start({ title: "Privado", durationMinutes: 25 }));
      expect(result.current?.title).toBe("Privado");
      expect(readFocusSession()?.title).toBe("Privado");
      expect(readLastFocusMinutes()).toBe(25);

      act(() => focusActions.pause());
      expect(result.current?.pausedAt).toBeDefined();
    } finally {
      setItem.mockRestore();
      // Successful writes take over again, so nothing stays in memory for later tests.
      act(() => {
        focusActions.start({ title: "Limpeza", durationMinutes: 25 });
        focusActions.stop();
      });
    }
    expect(result.current).toBeNull();
    expect(localStorage.getItem(FOCUS_LAST_MINUTES_KEY)).toBe("25");
  });
});

describe("focus end", () => {
  const at = (minutes: number) => new Date(start.getTime() + minutes * MIN);

  it("tells listeners when a session is stopped, replaced, restarted or goes stale", () => {
    const ends: { title: string; id: string; at: Date }[] = [];
    const off = onFocusEnd((session, now) =>
      ends.push({ title: session.title, id: session.id, at: now }),
    );

    focusActions.start({ title: "A", durationMinutes: 25 });
    vi.setSystemTime(at(10));
    focusActions.start({ title: "B", durationMinutes: 25 }); // replaces A
    vi.setSystemTime(at(20));
    focusActions.stop(); // B
    expect(ends.map((end) => end.title)).toEqual(["A", "B"]);

    focusActions.start({ title: "C", durationMinutes: 5 });
    const firstId = readFocusSession()!.id;
    vi.setSystemTime(at(30)); // C finished at 25
    focusActions.extend(5);
    expect(ends.at(-1)).toMatchObject({ title: "C", id: firstId });
    const extended = readFocusSession()!;
    expect(extended.id).not.toBe(firstId);

    focusActions.setDuration(10); // not an end
    expect(ends).toHaveLength(3);

    vi.setSystemTime(at(30 + 13 * 60)); // stale
    expect(readFocusSession()).toBeNull();
    expect(ends.at(-1)).toMatchObject({ title: "C", id: extended.id });

    off();
    focusActions.start({ title: "D", durationMinutes: 25 });
    focusActions.stop();
    expect(ends).toHaveLength(4);
  });
});
