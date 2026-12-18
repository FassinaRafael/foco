import { describe, expect, it } from "vitest";
import type { FocusRecord, Habit, HabitLog, Task } from "../data/types";
import { DAY_NOTE_EVENING_HOUR, dayNoteSlot, daySummary, pickDayNote } from "./dayNote";

// Tests run with TZ=America/Sao_Paulo (UTC−3): 2026-12-19T01:30Z is still the 18th locally.
const DAY = "2026-12-18";

function task(id: string, fields: Partial<Task> = {}): Task {
  return {
    id,
    title: id,
    priority: "medium",
    done: false,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
    ...fields,
  };
}

function habit(id: string, fields: Partial<Habit> = {}): Habit {
  return {
    id,
    name: id,
    schedule: { type: "daily" },
    archived: false,
    createdAt: "2026-12-01T12:00:00.000Z",
    ...fields,
  };
}

function log(habitId: string, date: string): HabitLog {
  return { id: `${habitId}-${date}`, habitId, date };
}

function focus(id: string, startedAt: string, minutes: number): FocusRecord {
  return { id, title: id, startedAt, endedAt: startedAt, minutes };
}

describe("pickDayNote", () => {
  const base = { createdAt: "2026-12-18T10:00:00.000Z" };

  it("finds the note of the day", () => {
    const notes = [
      { id: "a", ...base },
      { id: "b", day: "2026-12-17", ...base },
      { id: "c", day: DAY, ...base },
    ];
    expect(pickDayNote(notes, DAY)?.id).toBe("c");
  });

  it("leaves out notes in the trash", () => {
    const notes = [{ id: "a", day: DAY, deletedAt: "2026-12-18T12:00:00.000Z", ...base }];
    expect(pickDayNote(notes, DAY)).toBeUndefined();
  });

  it("takes the one created first when there are two", () => {
    const notes = [
      { id: "late", day: DAY, createdAt: "2026-12-18T22:00:00.000Z" },
      { id: "early", day: DAY, createdAt: "2026-12-18T21:00:00.000Z" },
    ];
    expect(pickDayNote(notes, DAY)?.id).toBe("early");
  });

  it("returns undefined when the day has no note", () => {
    expect(pickDayNote([], DAY)).toBeUndefined();
  });
});

describe("dayNoteSlot", () => {
  const quiet = { hasText: false, allDone: false, focusRunning: false, hour: 14 };

  it("shows the quiet row during the day", () => {
    expect(dayNoteSlot(quiet)).toBe("row");
  });

  it("invites in the place of A seguir when the day is closed", () => {
    expect(dayNoteSlot({ ...quiet, allDone: true })).toBe("closed-prompt");
  });

  it("keeps a running focus session in view: the invitation goes to the end", () => {
    expect(dayNoteSlot({ ...quiet, allDone: true, focusRunning: true })).toBe("evening-prompt");
  });

  it("invites at the end of the card from 20h", () => {
    expect(dayNoteSlot({ ...quiet, hour: DAY_NOTE_EVENING_HOUR - 1 })).toBe("row");
    expect(dayNoteSlot({ ...quiet, hour: DAY_NOTE_EVENING_HOUR })).toBe("evening-prompt");
  });

  it("shows the note once it has text, whatever the hour", () => {
    expect(dayNoteSlot({ ...quiet, hasText: true, allDone: true, hour: 22 })).toBe("written");
  });
});

describe("daySummary", () => {
  it("counts the tasks finished that day, in the order they were finished", () => {
    const tasks = [
      task("late", { done: true, doneAt: "2026-12-18T20:00:00.000Z" }),
      task("early", { done: true, doneAt: "2026-12-18T12:00:00.000Z" }),
      // 01:30Z on the 19th is 22:30 on the 18th locally.
      task("night", { done: true, doneAt: "2026-12-19T01:30:00.000Z" }),
      task("yesterday", { done: true, doneAt: "2026-12-17T12:00:00.000Z" }),
      task("open", { dueDate: DAY }),
      task("sub", { done: true, doneAt: "2026-12-18T13:00:00.000Z", parentId: "early" }),
    ];
    const summary = daySummary(tasks, [], [], [], DAY, DAY);
    expect(summary.tasksDone).toBe(3);
    expect(summary.items.map((item) => item.id)).toEqual(["early", "late", "night"]);
  });

  it("lists the habits marked that day after the tasks", () => {
    const habits = [habit("ler", { name: "Ler 20 páginas" }), habit("academia")];
    const logs = [log("ler", DAY), log("academia", "2026-12-17")];
    const tasks = [task("t", { done: true, doneAt: "2026-12-18T12:00:00.000Z" })];
    const summary = daySummary(tasks, habits, logs, [], DAY, DAY);
    expect(summary.habitsDone).toBe(1);
    expect(summary.items).toEqual([
      { id: "t", title: "t", kind: "task" },
      { id: "ler", title: "Ler 20 páginas", kind: "habit" },
    ]);
  });

  it("adds the focus minutes of the sessions that started that day", () => {
    const records = [
      focus("a", "2026-12-18T12:00:00.000Z", 50),
      focus("b", "2026-12-19T01:00:00.000Z", 30),
      focus("c", "2026-12-17T12:00:00.000Z", 25),
    ];
    expect(daySummary([], [], [], records, DAY, DAY).focusMinutes).toBe(80);
  });

  it("carries the day's plan, the same numbers as Hoje", () => {
    const tasks = [
      task("done", { dueDate: DAY, done: true, doneAt: "2026-12-18T12:00:00.000Z" }),
      task("open", { dueDate: DAY }),
    ];
    const summary = daySummary(tasks, [habit("h")], [log("h", DAY)], [], DAY, DAY);
    expect(summary.plan).toMatchObject({ done: 2, total: 3 });
  });

  it("is empty on a day with nothing done", () => {
    const summary = daySummary([], [], [], [], DAY, DAY);
    expect(summary).toMatchObject({ tasksDone: 0, habitsDone: 0, focusMinutes: 0, items: [] });
  });
});
