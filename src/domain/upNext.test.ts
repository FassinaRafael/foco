import { describe, expect, it } from "vitest";
import type { CalendarEvent, Task } from "../data/types";
import { FREE_FOCUS_TITLE, pickUpNext, upNextFocusTarget } from "./upNext";

const now = new Date("2026-12-15T14:00:00-03:00");
const TODAY = "2026-12-15";

function task(id: string, fields: Partial<Task> = {}): Task {
  return {
    id,
    title: id,
    priority: "medium",
    done: false,
    createdAt: "2026-12-10T12:00:00.000Z",
    updatedAt: "2026-12-10T12:00:00.000Z",
    ...fields,
  };
}

function event(id: string, start: string, end?: string): CalendarEvent {
  return {
    id,
    title: id,
    start: `${TODAY}T${start}:00-03:00`,
    ...(end ? { end: `${TODAY}T${end}:00-03:00` } : {}),
    source: "local",
  };
}

describe("pickUpNext", () => {
  it("prefers an ongoing event over everything", () => {
    const result = pickUpNext(
      [task("timed", { dueDate: TODAY, dueTime: "14:30" }), task("old", { dueDate: "2026-12-01" })],
      [event("soon", "14:10", "14:30"), event("now", "13:30", "15:00")],
      now,
    );
    expect(result).toEqual({
      kind: "event",
      event: expect.objectContaining({ id: "now" }),
      ongoing: true,
    });
  });

  it("prefers a timed task of today over an upcoming event", () => {
    const result = pickUpNext(
      [
        task("later", { dueDate: TODAY, dueTime: "16:00" }),
        task("timed", { dueDate: TODAY, dueTime: "15:00" }),
      ],
      [event("soon", "14:30", "15:00")],
      now,
    );
    expect(result).toEqual({
      kind: "task",
      task: expect.objectContaining({ id: "timed" }),
      overdue: false,
    });
  });

  it("ignores a task whose time already passed for the timed rule", () => {
    const result = pickUpNext(
      [task("passed", { dueDate: TODAY, dueTime: "09:00" })],
      [event("soon", "14:45")],
      now,
    );
    expect(result).toMatchObject({ kind: "event", event: { id: "soon" }, ongoing: false });
  });

  it("takes an event starting within 60 minutes only when no timed task is left", () => {
    expect(pickUpNext([], [event("soon", "14:45", "15:30")], now)).toMatchObject({
      kind: "event",
      event: { id: "soon" },
      ongoing: false,
    });
    expect(pickUpNext([], [event("far", "15:30", "16:00")], now)).toBeNull();
  });

  it("prefers the oldest overdue task over an untimed task of today", () => {
    const result = pickUpNext(
      [
        task("today", { dueDate: TODAY }),
        task("late", { dueDate: "2026-12-12" }),
        task("oldest", { dueDate: "2026-12-10" }),
      ],
      [],
      now,
    );
    expect(result).toEqual({
      kind: "task",
      task: expect.objectContaining({ id: "oldest" }),
      overdue: true,
    });
  });

  it("falls back to an untimed task of today", () => {
    expect(pickUpNext([task("today", { dueDate: TODAY })], [], now)).toMatchObject({
      kind: "task",
      task: { id: "today" },
      overdue: false,
    });
  });

  it("never picks subtasks or done tasks", () => {
    const result = pickUpNext(
      [
        task("sub", { dueDate: TODAY, dueTime: "15:00", parentId: "p" }),
        task("done", { dueDate: "2026-12-01", done: true }),
      ],
      [],
      now,
    );
    expect(result).toBeNull();
  });

  it("returns null with nothing to do", () => {
    expect(pickUpNext([], [], now)).toBeNull();
  });
});

describe("upNextFocusTarget", () => {
  it("focuses the suggested task or event, or a free session", () => {
    expect(upNextFocusTarget({ kind: "task", task: task("Ler"), overdue: false })).toEqual({
      title: "Ler",
      taskId: "Ler",
    });
    const meeting = event("Reunião", "13:00", "15:00");
    expect(upNextFocusTarget({ kind: "event", event: meeting, ongoing: true })).toEqual({
      title: "Reunião",
      eventId: "Reunião",
      eventEnd: meeting.end,
    });
    expect(upNextFocusTarget(null)).toEqual({ title: FREE_FOCUS_TITLE });
  });
});
