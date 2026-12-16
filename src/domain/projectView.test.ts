import { describe, expect, it } from "vitest";
import type { Task } from "../data/types";
import {
  compareProjects,
  countSubtasks,
  countOverdueTasks,
  nextProjectTask,
  projectProgress,
  splitProjectTasks,
  topLevelTasksByProject,
} from "./projectView";

const TODAY = "2026-12-14";

function task(id: string, fields: Partial<Task> = {}): Task {
  return {
    id,
    title: id,
    priority: "medium",
    done: false,
    projectId: "p1",
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
    ...fields,
  };
}

const ids = (tasks: readonly Task[]) => tasks.map((item) => item.id);

describe("topLevelTasksByProject", () => {
  it("groups top-level tasks by project and leaves out subtasks and loose tasks", () => {
    const map = topLevelTasksByProject([
      task("a"),
      task("sub", { parentId: "a" }),
      task("b", { projectId: "p2" }),
      task("loose", { projectId: undefined }),
    ]);
    expect(ids(map.get("p1") ?? [])).toEqual(["a"]);
    expect(ids(map.get("p2") ?? [])).toEqual(["b"]);
    expect(map.size).toBe(2);
  });
});

describe("projectProgress", () => {
  it("counts only top-level tasks", () => {
    const progress = projectProgress([
      task("a", { done: true }),
      task("b"),
      task("sub1", { parentId: "b", done: true }),
      task("sub2", { parentId: "b", done: true }),
    ]);
    expect(progress).toEqual({ done: 1, total: 2, percent: 50 });
  });
});

describe("splitProjectTasks", () => {
  it("orders open tasks by date, time, priority and creation, undated last", () => {
    const { open } = splitProjectTasks([
      task("undated-high", { priority: "high" }),
      task("later", { dueDate: "2026-12-20" }),
      task("today-low", { dueDate: TODAY, priority: "low" }),
      task("today-high", { dueDate: TODAY, priority: "high" }),
      task("today-14h", { dueDate: TODAY, dueTime: "14:00" }),
      task("today-9h", { dueDate: TODAY, dueTime: "09:00" }),
      task("overdue", { dueDate: "2026-12-10" }),
      task("undated-old", { createdAt: "2026-11-01T12:00:00.000Z" }),
      task("undated-new", { createdAt: "2026-12-05T12:00:00.000Z" }),
    ]);
    expect(ids(open)).toEqual([
      "overdue",
      "today-9h",
      "today-14h",
      "today-high",
      "today-low",
      "later",
      "undated-high",
      "undated-old",
      "undated-new",
    ]);
  });

  it("lists done tasks apart, most recently finished first, without subtasks", () => {
    const { open, done } = splitProjectTasks([
      task("old", { done: true, doneAt: "2026-12-10T12:00:00.000Z" }),
      task("new", { done: true, doneAt: "2026-12-13T12:00:00.000Z" }),
      task("sub", { done: true, doneAt: "2026-12-14T12:00:00.000Z", parentId: "old" }),
      task("open"),
    ]);
    expect(ids(done)).toEqual(["new", "old"]);
    expect(ids(open)).toEqual(["open"]);
  });
});

describe("nextProjectTask", () => {
  it("is the first open top-level task, never a subtask", () => {
    expect(
      nextProjectTask([
        task("sub", { parentId: "parent", dueDate: "2026-12-01" }),
        task("parent", { dueDate: "2026-12-20" }),
        task("done", { done: true, dueDate: "2026-12-02" }),
      ])?.id,
    ).toBe("parent");
    expect(nextProjectTask([task("done", { done: true })])).toBeUndefined();
  });
});

describe("countOverdueTasks", () => {
  it("counts open top-level tasks due before today", () => {
    expect(
      countOverdueTasks(
        [
          task("late", { dueDate: "2026-12-10" }),
          task("late-done", { dueDate: "2026-12-10", done: true }),
          task("late-sub", { dueDate: "2026-12-10", parentId: "late" }),
          task("today", { dueDate: TODAY }),
          task("undated"),
        ],
        TODAY,
      ),
    ).toBe(1);
  });
});

describe("compareProjects", () => {
  it("puts the nearest deadline first, undated last, ties by name", () => {
    const sorted = [
      { name: "Zeta" },
      { name: "Beta", dueDate: "2026-12-28" },
      { name: "Alfa" },
      { name: "Gama", dueDate: "2026-12-16" },
      { name: "Ápice", dueDate: "2026-12-28" },
    ].sort(compareProjects);
    expect(sorted.map((item) => item.name)).toEqual(["Gama", "Ápice", "Beta", "Alfa", "Zeta"]);
  });
});

describe("countSubtasks", () => {
  it("counts done and total subtasks per parent", () => {
    const counts = countSubtasks([
      task("parent"),
      task("s1", { parentId: "parent", done: true }),
      task("s2", { parentId: "parent" }),
    ]);
    expect(counts.get("parent")).toEqual({ done: 1, total: 2 });
    expect(counts.has("s1")).toBe(false);
  });
});
