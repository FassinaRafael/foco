import { describe, expect, it } from "vitest";
import type { Project, Task } from "../data/types";
import {
  leftBehindTasks,
  nextWeekItems,
  reviewChoicesFor,
  reviewWeekRange,
  shouldOfferWeekReview,
  weekDoneTasks,
  weekReviewCounts,
  weekReviewSummary,
} from "./weekReview";

// Sunday; the week runs from Monday 14 to Sunday 20.
const SUNDAY = "2026-12-20";
const THURSDAY = "2026-12-17";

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

function project(id: string, fields: Partial<Project> = {}): Project {
  return {
    id,
    name: id,
    area: "pessoal",
    status: "active",
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
    ...fields,
  };
}

describe("reviewWeekRange", () => {
  it("takes Monday to Sunday, and the week after it", () => {
    expect(reviewWeekRange(SUNDAY)).toEqual({
      week: { start: "2026-12-14", end: "2026-12-20" },
      next: { start: "2026-12-21", end: "2026-12-27" },
    });
    expect(reviewWeekRange(THURSDAY).next.start).toBe("2026-12-21");
  });
});

describe("weekDoneTasks", () => {
  it("lists top-level tasks done this week by local day, most recent first", () => {
    const tasks = [
      // 00:30 on Monday in São Paulo (03:30 UTC).
      task("monday", { done: true, doneAt: "2026-12-14T03:30:00.000Z" }),
      // Sunday 23:30 local on the 13th: last week.
      task("last-week", { done: true, doneAt: "2026-12-14T02:30:00.000Z" }),
      task("friday", { done: true, doneAt: "2026-12-18T15:00:00.000Z" }),
      task("sub", { done: true, doneAt: "2026-12-18T15:00:00.000Z", parentId: "friday" }),
      task("open"),
    ];
    const done = weekDoneTasks(tasks, SUNDAY);
    expect(done.map((item) => item.task.id)).toEqual(["friday", "monday"]);
    expect(done[1]?.doneOn).toBe("2026-12-14");
  });

  it("stops at today on a weekday", () => {
    const tasks = [task("later", { done: true, doneAt: "2026-12-19T15:00:00.000Z" })];
    expect(weekDoneTasks(tasks, THURSDAY)).toEqual([]);
  });
});

describe("leftBehindTasks", () => {
  it("is the open top-level tasks due before today", () => {
    const tasks = [
      task("late", { dueDate: "2026-12-15" }),
      task("today", { dueDate: SUNDAY }),
      task("done-late", { dueDate: "2026-12-15", done: true }),
      task("sub-late", { dueDate: "2026-12-15", parentId: "late" }),
    ];
    expect(leftBehindTasks(tasks, SUNDAY).map((item) => item.id)).toEqual(["late"]);
  });
});

describe("nextWeekItems", () => {
  it("lists next week's tasks and active project deadlines by date", () => {
    const tasks = [
      task("wed", { dueDate: "2026-12-23", dueTime: "09:00" }),
      task("mon", { dueDate: "2026-12-21" }),
      task("after", { dueDate: "2026-12-28" }),
      task("this-week", { dueDate: SUNDAY }),
      task("done", { dueDate: "2026-12-22", done: true }),
    ];
    const projects = [
      project("tcc", { dueDate: "2026-12-23" }),
      project("old", { dueDate: "2026-12-22", status: "archived" }),
    ];
    const items = nextWeekItems(tasks, projects, SUNDAY);
    expect(items.map((item) => (item.kind === "task" ? item.task.id : item.project.id))).toEqual([
      "mon",
      "tcc",
      "wed",
    ]);
  });
});

describe("reviewChoicesFor", () => {
  it("only moves a repeating task", () => {
    expect(reviewChoicesFor({})).toEqual(["keep", "monday", "undated", "drop"]);
    expect(reviewChoicesFor({ repeat: { type: "daily", interval: 1 } })).toEqual([
      "keep",
      "monday",
    ]);
  });
});

describe("shouldOfferWeekReview and weekReviewSummary", () => {
  const tasks = [
    task("a", { done: true, doneAt: "2026-12-18T15:00:00.000Z" }),
    task("b", { done: true, doneAt: "2026-12-19T15:00:00.000Z" }),
    task("late", { dueDate: "2026-12-15" }),
    task("next", { dueDate: "2026-12-22" }),
  ];
  const counts = weekReviewCounts(tasks, [], SUNDAY);

  it("counts the three parts", () => {
    expect(counts).toEqual({ done: 2, leftBehind: 1, nextWeek: 1 });
    expect(weekReviewSummary(counts)).toBe("2 feitas · 1 para trás · 1 na semana que vem");
    expect(weekReviewSummary({ done: 1, leftBehind: 0, nextWeek: 0 })).toBe("1 feita");
  });

  it("offers on Sunday, once a week, with something to show", () => {
    expect(shouldOfferWeekReview(counts, undefined, SUNDAY, 0)).toBe(true);
    expect(shouldOfferWeekReview(counts, "2026-12-07", SUNDAY, 0)).toBe(true);
    expect(shouldOfferWeekReview(counts, "2026-12-14", SUNDAY, 0)).toBe(false);
    expect(shouldOfferWeekReview(counts, undefined, THURSDAY, 4)).toBe(false);
    expect(
      shouldOfferWeekReview({ done: 0, leftBehind: 0, nextWeek: 0 }, undefined, SUNDAY, 0),
    ).toBe(false);
  });
});
