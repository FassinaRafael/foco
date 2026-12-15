import { describe, expect, it } from "vitest";
import { createFocusSession, pauseFocus } from "./focus";
import { focusSheetMode } from "./focusLaunch";

const start = new Date("2026-12-14T10:00:00-03:00");
const later = (minutes: number) => new Date(start.getTime() + minutes * 60_000);
const taskSession = (taskId: string) =>
  createFocusSession({ title: "Revisar PR", taskId, durationMinutes: 25 }, start, "s1");

describe("focusSheetMode", () => {
  it("starts when there is no session", () => {
    expect(focusSheetMode(null, { title: "A", taskId: "t1" }, start)).toBe("start");
  });

  it("has nothing to adjust without a session", () => {
    expect(focusSheetMode(null, null, start)).toBeNull();
  });

  it("adjusts the current session when there is no target", () => {
    expect(focusSheetMode(taskSession("t1"), null, later(1))).toBe("update");
  });

  it("updates a running or paused session of the same task", () => {
    const session = taskSession("t1");
    expect(focusSheetMode(session, { title: "A", taskId: "t1" }, later(1))).toBe("update");
    const paused = pauseFocus(session, later(2));
    expect(focusSheetMode(paused, { title: "A", taskId: "t1" }, later(40))).toBe("update");
  });

  it("starts a new session over a finished one of the same task", () => {
    expect(focusSheetMode(taskSession("t1"), { title: "A", taskId: "t1" }, later(30))).toBe(
      "start",
    );
  });

  it("replaces a session of another item", () => {
    expect(focusSheetMode(taskSession("t1"), { title: "B", taskId: "t2" }, later(1))).toBe(
      "replace",
    );
    const event = createFocusSession(
      { title: "Aula", eventId: "e1", durationMinutes: 25 },
      start,
      "s2",
    );
    expect(focusSheetMode(event, { title: "A", taskId: "t1" }, later(1))).toBe("replace");
  });

  it("never matches items without ids", () => {
    const loose = createFocusSession({ title: "Livre", durationMinutes: 25 }, start, "s3");
    expect(focusSheetMode(loose, { title: "Outro" }, later(1))).toBe("replace");
  });
});
