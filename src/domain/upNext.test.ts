import { describe, expect, it } from "vitest";
import type { CalendarEvent, Task } from "../data/types";
import {
  FREE_FOCUS_TITLE,
  freeTimeNow,
  freeTimeText,
  pickUpNext,
  suggestedFocusMinutes,
  upNextFocusTarget,
  upNextLabel,
  upNextReasonText,
} from "./upNext";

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
      [task("timed", { dueDate: TODAY, dueTime: "14:00" }), task("old", { dueDate: "2026-12-01" })],
      [event("soon", "14:10", "14:30"), event("now", "13:30", "15:00")],
      now,
    );
    expect(result).toEqual({
      kind: "event",
      event: expect.objectContaining({ id: "now" }),
      ongoing: true,
    });
  });

  it("picks the task whose time covers now, fitted or its own", () => {
    const result = pickUpNext(
      [
        task("old", { dueDate: "2026-12-01" }),
        task("fitted", { dueDate: TODAY, dueTime: "13:50", minutes: 30, fitted: TODAY }),
        task("later", { dueDate: TODAY, dueTime: "15:00" }),
      ],
      [],
      now,
    );
    expect(result).toEqual({
      kind: "task",
      task: expect.objectContaining({ id: "fitted" }),
      overdue: false,
      reason: "slot",
    });
  });

  it("takes the most urgent loose task that fits before the next commitment", () => {
    const result = pickUpNext(
      [
        task("long-late", { dueDate: "2026-12-10", minutes: 60 }),
        task("short-today", { dueDate: TODAY, minutes: 15 }),
        task("gym", { dueDate: TODAY, dueTime: "14:30" }),
      ],
      [],
      now,
    );
    expect(result).toMatchObject({ kind: "task", task: { id: "short-today" }, reason: "fits" });
  });

  it("falls back to the most urgent loose task when none fits", () => {
    const result = pickUpNext(
      [
        task("long-today", { dueDate: TODAY, minutes: 60 }),
        task("long-late", { dueDate: "2026-12-12", minutes: 45 }),
      ],
      [event("class", "14:20", "15:00")],
      now,
    );
    expect(result).toMatchObject({
      kind: "task",
      task: { id: "long-late" },
      overdue: true,
      reason: "urgent",
    });
  });

  it("treats a task whose time passed today as late", () => {
    const result = pickUpNext(
      [
        task("today", { dueDate: TODAY, priority: "high" }),
        task("passed", { dueDate: TODAY, dueTime: "09:00" }),
      ],
      [event("soon", "14:45")],
      now,
    );
    expect(result).toMatchObject({ kind: "task", task: { id: "passed" }, overdue: true });
  });

  it("orders today's loose tasks by priority", () => {
    const result = pickUpNext(
      [task("medium", { dueDate: TODAY }), task("high", { dueDate: TODAY, priority: "high" })],
      [],
      now,
    );
    expect(result).toMatchObject({ task: { id: "high" } });
  });

  it("takes an event starting within 60 minutes when nothing loose is left", () => {
    expect(
      pickUpNext(
        [task("later", { dueDate: TODAY, dueTime: "16:00" })],
        [event("soon", "14:45", "15:30")],
        now,
      ),
    ).toMatchObject({ kind: "event", event: { id: "soon" }, ongoing: false });
    expect(pickUpNext([], [event("far", "15:30", "16:00")], now)).toBeNull();
  });

  it("ends with the next task with a time today", () => {
    const result = pickUpNext(
      [
        task("late", { dueDate: TODAY, dueTime: "19:40" }),
        task("next", { dueDate: TODAY, dueTime: "16:00" }),
      ],
      [],
      now,
    );
    expect(result).toMatchObject({ kind: "task", task: { id: "next" }, reason: "later" });
  });

  it("passes over what was skipped without changing it", () => {
    const tasks = [task("a", { dueDate: TODAY, priority: "high" }), task("b", { dueDate: TODAY })];
    expect(pickUpNext(tasks, [], now, new Set(["a"]))).toMatchObject({ task: { id: "b" } });
    expect(pickUpNext(tasks, [], now, new Set(["a", "b"]))).toBeNull();
  });

  it("never picks subtasks, done tasks or future tasks", () => {
    const result = pickUpNext(
      [
        task("sub", { dueDate: TODAY, dueTime: "15:00", parentId: "p" }),
        task("done", { dueDate: "2026-12-01", done: true }),
        task("tomorrow", { dueDate: "2026-12-16" }),
        task("someday"),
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

describe("freeTimeNow", () => {
  it("runs until the next event or task with a time", () => {
    expect(
      freeTimeNow(
        [task("read", { dueDate: TODAY, dueTime: "15:10" })],
        [event("gym", "14:40", "15:30")],
        now,
      ),
    ).toEqual({ minutes: 40, until: { title: "gym", time: "14:40" } });
  });

  it("ignores what is already under way and runs to 22:00 when the day is clear", () => {
    expect(freeTimeNow([task("now", { dueDate: TODAY, dueTime: "14:00" })], [], now)).toEqual({
      minutes: 8 * 60,
    });
  });
});

describe("suggestion texts and minutes", () => {
  it("describes a fitted task and its free time", () => {
    const fitted = task("Lista", { dueDate: TODAY, dueTime: "14:00", minutes: 30, fitted: TODAY });
    const gym = event("Academia", "14:40", "15:40");
    const next = pickUpNext([fitted], [gym], now);
    const free = freeTimeNow([fitted], [gym], now);
    if (!next) throw new Error("expected a pick");
    expect(upNextReasonText(next, now)).toBe("Encaixada para agora · 14:00 às 14:30");
    expect(freeTimeText(next, free, now)).toBe("40 min livres até Academia, às 14:40");
    expect(suggestedFocusMinutes(next, free, now)).toBe(30);
  });

  it("cuts a fitting task to the free time and warns when the task doesn't fit", () => {
    const long = task("Longa", { dueDate: TODAY, minutes: 60 });
    const gym = event("Academia", "14:20", "15:00");
    const next = pickUpNext([long], [gym], now);
    const free = freeTimeNow([long], [gym], now);
    if (!next) throw new Error("expected a pick");
    expect(upNextReasonText(next, now)).toBe("Vence hoje");
    expect(freeTimeText(next, free, now)).toBe(
      "20 min livres até Academia, às 14:20. A tarefa leva 1 h.",
    );
    expect(suggestedFocusMinutes(next, free, now)).toBe(60);
  });

  it("counts down an ongoing event", () => {
    const next = pickUpNext([], [event("Aula", "13:00", "15:35")], now);
    if (!next) throw new Error("expected a pick");
    expect(upNextReasonText(next, now)).toBe("Acontecendo agora · 13:00 às 15:35");
    expect(freeTimeText(next, null, now)).toBe("Faltam 1 h 35. O foco termina junto com o evento.");
    expect(suggestedFocusMinutes(next, null, now)).toBeNull();
  });

  it("labels what comes after", () => {
    const later = task("Ler", { dueDate: TODAY, dueTime: "19:40" });
    expect(upNextLabel({ kind: "task", task: later, overdue: false, reason: "later" }, now)).toBe(
      "Ler, 19:40",
    );
  });
});

describe("upNextFocusTarget", () => {
  it("focuses the suggested task or event, or a free session", () => {
    expect(
      upNextFocusTarget({ kind: "task", task: task("Ler"), overdue: false, reason: "fits" }),
    ).toEqual({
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
