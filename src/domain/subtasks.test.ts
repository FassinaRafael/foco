import { describe, expect, it } from "vitest";
import type { Task } from "../data/types";
import { subtasksOf } from "./subtasks";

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

const ids = (tasks: readonly Task[]) => tasks.map((item) => item.id);

describe("subtasksOf", () => {
  it("keeps only the subtasks of the parent, in the order they were added", () => {
    const tasks = [
      task("z-third", { parentId: "p", createdAt: "2026-12-03T12:00:00.000Z" }),
      task("p"),
      task("a-second", { parentId: "p", createdAt: "2026-12-02T12:00:00.000Z" }),
      task("other", { parentId: "q", createdAt: "2026-12-01T12:00:00.000Z" }),
      task("m-first", { parentId: "p", createdAt: "2026-12-01T12:00:00.000Z" }),
    ];
    expect(ids(subtasksOf(tasks, "p"))).toEqual(["m-first", "a-second", "z-third"]);
  });

  it("keeps done subtasks in place and breaks ties by id", () => {
    const tasks = [task("b", { parentId: "p", done: true }), task("a", { parentId: "p" })];
    expect(ids(subtasksOf(tasks, "p"))).toEqual(["a", "b"]);
  });

  it("gives an empty list when the task has no subtasks", () => {
    expect(subtasksOf([task("p")], "p")).toEqual([]);
  });
});
