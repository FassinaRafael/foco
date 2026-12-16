import { describe, expect, it } from "vitest";
import {
  clampFocusMinutes,
  createFocusSession,
  extendFocus,
  focusEndedAt,
  focusStatus,
  focusedMinutes,
  initialFocusMinutes,
  isStaleFocus,
  parseFocusSession,
  pauseFocus,
  remainingMs,
  resumeFocus,
  setFocusDuration,
} from "./focus";

const MIN = 60_000;
const now0 = new Date("2026-12-15T10:00:00-03:00");
const at = (minutes: number) => new Date(now0.getTime() + minutes * MIN);
const session = () => createFocusSession({ title: "Estudar", durationMinutes: 25 }, now0, "s1");

describe("focus session timing", () => {
  it("counts down from the clock", () => {
    const s = session();
    expect(remainingMs(s, now0)).toBe(25 * MIN);
    expect(remainingMs(s, at(1))).toBe(24 * MIN);
    expect(focusStatus(s, now0)).toBe("running");
  });

  it("does not count paused time", () => {
    const paused = pauseFocus(session(), at(5));
    expect(focusStatus(paused, at(10))).toBe("paused");
    expect(remainingMs(paused, at(10))).toBe(20 * MIN);
    const resumed = resumeFocus(paused, at(15));
    expect(resumed.pausedAt).toBeUndefined();
    expect(remainingMs(resumed, at(15))).toBe(20 * MIN);
    expect(focusStatus(resumed, at(15))).toBe("running");
  });

  it("pausing twice keeps the first pause", () => {
    const paused = pauseFocus(session(), at(5));
    expect(pauseFocus(paused, at(8))).toBe(paused);
  });

  it("pausing a finished session returns it unchanged", () => {
    const s = session();
    expect(pauseFocus(s, at(30))).toBe(s);
  });

  it("is finished exactly at the end", () => {
    expect(focusStatus(session(), at(25))).toBe("finished");
    expect(remainingMs(session(), at(40))).toBe(0);
  });

  it("restarts a finished session with the added minutes", () => {
    const extended = extendFocus(session(), 5, at(31));
    expect(focusStatus(extended, at(31))).toBe("running");
    expect(remainingMs(extended, at(31))).toBe(5 * MIN);
  });

  it("extends a session that finished long ago", () => {
    const extended = extendFocus(session(), 5, at(180));
    expect(focusStatus(extended, at(180))).toBe("running");
    expect(remainingMs(extended, at(182))).toBe(3 * MIN);
  });

  it("extends a finished 120-minute session", () => {
    const long = setFocusDuration(session(), 120);
    const extended = extendFocus(long, 5, at(121));
    expect(remainingMs(extended, at(121))).toBe(5 * MIN);
  });

  it("extends a running session from its duration, capped at 120", () => {
    expect(extendFocus(session(), 5, at(10)).durationMinutes).toBe(30);
    const long = setFocusDuration(session(), 118);
    expect(long.durationMinutes).toBe(120);
    expect(extendFocus(long, 15, at(10)).durationMinutes).toBe(120);
  });
});

describe("clampFocusMinutes", () => {
  it("rounds to the step and clamps", () => {
    expect(clampFocusMinutes(3)).toBe(5);
    expect(clampFocusMinutes(122)).toBe(120);
    expect(clampFocusMinutes(47)).toBe(45);
    expect(clampFocusMinutes(48)).toBe(50);
  });
});

describe("initialFocusMinutes", () => {
  it("uses the time left in the ongoing event, rounded up to the step", () => {
    expect(initialFocusMinutes({ now: now0, eventEnd: at(37).toISOString() })).toBe(40);
  });

  it("falls back to the last duration, then to 25", () => {
    expect(initialFocusMinutes({ now: now0, lastMinutes: 50 })).toBe(50);
    expect(initialFocusMinutes({ now: now0 })).toBe(25);
  });
});

describe("isStaleFocus", () => {
  it("is stale more than 12 h after the end", () => {
    const s = session();
    expect(isStaleFocus(s, at(25 + 12 * 60 + 1))).toBe(true);
    expect(isStaleFocus(s, at(25 + 11 * 60))).toBe(false);
  });
});

describe("parseFocusSession", () => {
  it("rejects invalid values", () => {
    const valid = session();
    expect(parseFocusSession("{")).toBeNull();
    expect(parseFocusSession(null)).toBeNull();
    expect(parseFocusSession({ title: 1 })).toBeNull();
    expect(parseFocusSession({ ...valid, durationMinutes: 0 })).toBeNull();
    expect(parseFocusSession({ ...valid, startedAt: "x" })).toBeNull();
  });

  it("accepts a valid session", () => {
    const valid = pauseFocus(
      createFocusSession({ title: "Ler", taskId: "t1", durationMinutes: 30 }, now0, "s2"),
      at(3),
    );
    expect(parseFocusSession(JSON.parse(JSON.stringify(valid)))).toEqual(valid);
  });
});

describe("focused minutes and end", () => {
  it("leaves pauses out and stops at the planned duration", () => {
    const paused = pauseFocus(session(), at(10));
    expect(focusedMinutes(paused, at(14))).toBe(10);
    expect(focusEndedAt(paused, at(14))).toEqual(at(10));

    const resumed = resumeFocus(paused, at(15)); // 5 min of pause
    expect(focusedMinutes(resumed, at(20.5))).toBe(15);
    expect(focusEndedAt(resumed, at(20.5))).toEqual(at(20.5));

    // Finished at 30 (25 min + 5 min of pause), read much later.
    expect(focusedMinutes(resumed, at(90))).toBe(25);
    expect(focusEndedAt(resumed, at(90))).toEqual(at(30));
  });
});
