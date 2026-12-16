import { describe, expect, it } from "vitest";
import type { CalendarEvent, Task } from "../data/types";
import { layoutDayWithTasks, timedTasksOn, untimedTasksOn } from "./calendarTasks";
import { localDateTime } from "./events";

const DAY = "2026-12-16";

function task(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    title: id,
    dueDate: DAY,
    priority: "medium",
    done: false,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
    ...overrides,
  };
}

function event(id: string, start: string, end: string): CalendarEvent {
  return {
    id,
    title: id,
    start: localDateTime(DAY, start),
    end: localDateTime(DAY, end),
    source: "local",
  };
}

describe("timedTasksOn", () => {
  it("keeps top-level tasks of the day with a time, by time and then title", () => {
    const tasks = [
      task("b", { title: "Revisar", dueTime: "14:00" }),
      task("a", { title: "Ler", dueTime: "09:30" }),
      task("c", { title: "Anotar", dueTime: "14:00", done: true }),
      task("other-day", { dueTime: "10:00", dueDate: "2026-12-17" }),
      task("sub", { dueTime: "11:00", parentId: "a" }),
      task("no-time"),
    ];
    expect(timedTasksOn(tasks, DAY).map((t) => t.id)).toEqual(["a", "c", "b"]);
  });

  it("treats a malformed time as no time", () => {
    expect(timedTasksOn([task("x", { dueTime: "25:00" })], DAY)).toEqual([]);
    expect(untimedTasksOn([task("x", { dueTime: "25:00" })], DAY).map((t) => t.id)).toEqual(["x"]);
  });
});

describe("untimedTasksOn", () => {
  it("keeps top-level tasks of the day without a time, by title", () => {
    const tasks = [
      task("z", { title: "Zerar caixa" }),
      task("a", { title: "Água nas plantas", done: true }),
      task("timed", { dueTime: "08:00" }),
      task("sub", { parentId: "z" }),
      task("undated", { dueDate: undefined }),
    ];
    expect(untimedTasksOn(tasks, DAY).map((t) => t.id)).toEqual(["a", "z"]);
  });
});

describe("layoutDayWithTasks", () => {
  it("gives a timed task 30 minutes and a column next to an overlapping event", () => {
    const { events, tasks } = layoutDayWithTasks(
      [event("aula", "10:00", "11:00")],
      [task("ler", { dueTime: "10:15" }), task("solta")],
      DAY,
    );
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ id: "aula", topMin: 600, heightMin: 60, lanes: 2 });
    expect(tasks).toHaveLength(1);
    expect(tasks[0]!.task.id).toBe("ler");
    expect(tasks[0]!.block).toMatchObject({ topMin: 615, heightMin: 30, lane: 1, lanes: 2 });
  });

  it("keeps a late task inside the day", () => {
    const { tasks } = layoutDayWithTasks([], [task("tarde", { dueTime: "23:45" })], DAY);
    expect(tasks[0]!.block).toMatchObject({ topMin: 1425, heightMin: 14, continuesAfter: false });
  });
});
