import { describe, expect, it } from "vitest";
import type { CalendarEvent, Habit, Task } from "../data/types";
import { tomorrowPreview } from "./tomorrowPreview";

const TODAY = "2026-12-16";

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

const habit: Habit = {
  id: "h1",
  name: "Ler",
  schedule: { type: "daily" },
  archived: false,
  createdAt: "2026-12-01T12:00:00.000Z",
};

const event: CalendarEvent = {
  id: "e1",
  title: "Aula",
  start: "2026-12-17T13:00:00.000Z",
  source: "local",
};

describe("tomorrowPreview", () => {
  it("returns null when tomorrow is empty", () => {
    expect(tomorrowPreview([task("later", { dueDate: "2026-12-20" })], [], [], [], TODAY)).toBe(
      null,
    );
  });

  it("counts open top-level tasks, events and habits of tomorrow", () => {
    const preview = tomorrowPreview(
      [
        task("plain", { dueDate: "2026-12-17" }),
        task("timed", { dueDate: "2026-12-17", dueTime: "08:00" }),
        task("done", { dueDate: "2026-12-17", done: true }),
        task("sub", { dueDate: "2026-12-17", parentId: "plain" }),
        task("c", { dueDate: "2026-12-17" }),
        task("d", { dueDate: "2026-12-17" }),
      ],
      [habit, { ...habit, id: "h2", archived: true }],
      [],
      [event],
      TODAY,
    );
    expect(preview).toEqual({
      day: "2026-12-17",
      taskCount: 4,
      eventCount: 1,
      habitCount: 1,
      taskTitles: ["timed", "plain", "c"],
    });
  });
});
