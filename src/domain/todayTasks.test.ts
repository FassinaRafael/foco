import { describe, expect, it } from "vitest";
import type { Task } from "../data/types";
import { compareTodayTasks, splitTodayTasks } from "./todayTasks";

const TODAY = "2026-12-14";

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

const ids = (tasks: Task[]) => tasks.map((item) => item.id);

describe("splitTodayTasks", () => {
  it("lists overdue open tasks before today's", () => {
    const result = splitTodayTasks(
      [
        task("today", { dueDate: TODAY }),
        task("late", { dueDate: "2026-12-10" }),
        task("next", { dueDate: "2026-12-15" }),
      ],
      TODAY,
    );
    expect(ids(result.open)).toEqual(["late", "today"]);
  });

  it("keeps open undated tasks apart", () => {
    expect(ids(splitTodayTasks([task("loose")], TODAY).undated)).toEqual(["loose"]);
  });

  it("leaves subtasks out", () => {
    const result = splitTodayTasks(
      [
        task("sub", { parentId: "p", dueDate: TODAY }),
        task("subDone", { parentId: "p", done: true, doneAt: "2026-12-14T13:00:00.000Z" }),
      ],
      TODAY,
    );
    expect(result).toEqual({ open: [], overdue: [], dueToday: [], doneToday: [], undated: [] });
  });

  it("collects tasks done today from any origin", () => {
    const doneAt = "2026-12-14T13:00:00.000Z";
    const result = splitTodayTasks(
      [
        task("undated", { done: true, doneAt }),
        task("late", { done: true, doneAt, dueDate: "2026-12-10" }),
        task("future", { done: true, doneAt, dueDate: "2026-12-20" }),
      ],
      TODAY,
    );
    expect(ids(result.doneToday).sort()).toEqual(["future", "late", "undated"]);
    expect(result.open).toEqual([]);
    expect(result.undated).toEqual([]);
  });

  it("ignores tasks done on another day", () => {
    const old = task("old", {
      done: true,
      doneAt: "2026-12-13T13:00:00.000Z",
      dueDate: "2026-12-13",
    });
    expect(splitTodayTasks([old], TODAY).doneToday).toEqual([]);
  });

  it("counts a task due today that was done earlier", () => {
    const early = task("early", { done: true, doneAt: "2026-12-13T13:00:00.000Z", dueDate: TODAY });
    expect(ids(splitTodayTasks([early], TODAY).doneToday)).toEqual(["early"]);
  });

  it("uses the local day for late-night completions", () => {
    // 23:30 in São Paulo is already the next day in UTC.
    const late = task("night", { done: true, doneAt: "2026-12-15T02:30:00.000Z" });
    expect(ids(splitTodayTasks([late], TODAY).doneToday)).toEqual(["night"]);
  });

  it("leaves out a task done last night that is already today in UTC", () => {
    // 22:00 on the 13th in São Paulo is the 14th in UTC.
    const night = task("lastNight", { done: true, doneAt: "2026-12-14T01:00:00.000Z" });
    expect(splitTodayTasks([night], TODAY).doneToday).toEqual([]);
  });

  it("orders by real time even with mixed offsets", () => {
    const result = splitTodayTasks(
      [
        task("utc", { done: true, doneAt: "2026-12-14T13:00:00.000Z" }),
        task("local", { done: true, doneAt: "2026-12-14T11:00:00-03:00" }),
      ],
      TODAY,
    );
    expect(ids(result.doneToday)).toEqual(["local", "utc"]);
  });

  it("orders done tasks by most recent first, unknown times last", () => {
    const result = splitTodayTasks(
      [
        task("noTime", { done: true, dueDate: TODAY }),
        task("morning", { done: true, doneAt: "2026-12-14T11:00:00.000Z" }),
        task("afternoon", { done: true, doneAt: "2026-12-14T17:00:00.000Z" }),
      ],
      TODAY,
    );
    expect(ids(result.doneToday)).toEqual(["afternoon", "morning", "noTime"]);
  });
});

describe("compareTodayTasks", () => {
  it("puts timed tasks first by time, then high priority, then creation order", () => {
    const tasks = [
      task("plain-old", { dueDate: TODAY, createdAt: "2026-12-01T08:00:00.000Z" }),
      task("high", { dueDate: TODAY, priority: "high", createdAt: "2026-12-05T08:00:00.000Z" }),
      task("at-15", { dueDate: TODAY, dueTime: "15:00" }),
      task("low-new", { dueDate: TODAY, priority: "low", createdAt: "2026-12-03T08:00:00.000Z" }),
      task("at-09", { dueDate: TODAY, dueTime: "09:00", priority: "low" }),
    ];
    expect(ids([...tasks].sort(compareTodayTasks))).toEqual([
      "at-09",
      "at-15",
      "high",
      "plain-old",
      "low-new",
    ]);
  });

  it("orders overdue tasks by date before anything else", () => {
    const result = splitTodayTasks(
      [
        task("recent", { dueDate: "2026-12-12", dueTime: "08:00" }),
        task("oldest", { dueDate: "2026-12-02", priority: "low" }),
        task("today", { dueDate: TODAY }),
      ],
      TODAY,
    );
    expect(ids(result.overdue)).toEqual(["oldest", "recent"]);
    expect(ids(result.dueToday)).toEqual(["today"]);
    expect(ids(result.open)).toEqual(["oldest", "recent", "today"]);
  });
});
