import { describe, expect, it } from "vitest";
import type { CalendarEvent, Task } from "../data/types";
import { localDateTime } from "./events";
import {
  candidateCount,
  freeSlots,
  planningCandidates,
  planningSummary,
  shouldOfferPlanning,
} from "./dayPlanning";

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

function event(id: string, start: string, end?: string, allDay = false): CalendarEvent {
  return {
    id,
    title: id,
    start: localDateTime(TODAY, start),
    ...(end ? { end: localDateTime(TODAY, end) } : {}),
    ...(allDay ? { allDay: true as const } : {}),
    source: "local",
  };
}

const ids = (tasks: Task[]) => tasks.map((item) => item.id);
const at = (time: string) => new Date(`${TODAY}T${time}:00-03:00`);
const slots = (ranges: { startMin: number; endMin: number }[]) =>
  ranges.map(({ startMin, endMin }) => {
    const fmt = (m: number) =>
      `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    return `${fmt(startMin)}-${fmt(endMin)}`;
  });

describe("planningCandidates", () => {
  const tasks = [
    task("late", { dueDate: "2026-12-10" }),
    task("today", { dueDate: TODAY }),
    task("tomorrow", { dueDate: "2026-12-17" }),
    task("week", { dueDate: "2026-12-23" }),
    task("far", { dueDate: "2026-12-24" }),
    task("loose"),
    task("loose-in-project", { projectId: "p1" }),
    task("done-late", { dueDate: "2026-12-10", done: true }),
    task("sub", { dueDate: "2026-12-10", parentId: "late" }),
  ];

  it("groups overdue, the next 7 days and every task with no date", () => {
    const result = planningCandidates(tasks, TODAY);
    expect(ids(result.overdue)).toEqual(["late"]);
    expect(ids(result.upcoming)).toEqual(["tomorrow", "week"]);
    expect(ids(result.undated)).toEqual(["loose", "loose-in-project"]);
    expect(candidateCount(result)).toBe(5);
  });

  it("orders the next days by date, then time", () => {
    const result = planningCandidates(
      [
        task("b", { dueDate: "2026-12-18" }),
        task("a2", { dueDate: "2026-12-17" }),
        task("a1", { dueDate: "2026-12-17", dueTime: "09:00" }),
      ],
      TODAY,
    );
    expect(ids(result.upcoming)).toEqual(["a1", "a2", "b"]);
  });
});

describe("shouldOfferPlanning and planningSummary", () => {
  const candidates = planningCandidates(
    [task("l1", { dueDate: "2026-12-10" }), task("l2", { dueDate: "2026-12-11" }), task("x")],
    TODAY,
  );

  it("offers once a day, only with something to plan", () => {
    expect(shouldOfferPlanning(candidates, undefined, TODAY)).toBe(true);
    expect(shouldOfferPlanning(candidates, "2026-12-15", TODAY)).toBe(true);
    expect(shouldOfferPlanning(candidates, TODAY, TODAY)).toBe(false);
    expect(shouldOfferPlanning(planningCandidates([], TODAY), undefined, TODAY)).toBe(false);
  });

  it("names each group with a count", () => {
    expect(planningSummary(candidates)).toBe("2 atrasadas · 1 sem data");
    const one = planningCandidates(
      [task("l", { dueDate: "2026-12-10" }), task("n", { dueDate: "2026-12-17" })],
      TODAY,
    );
    expect(planningSummary(one)).toBe("1 atrasada · 1 nos próximos dias");
  });
});

describe("freeSlots", () => {
  it("runs from the next quarter hour to 22:00 on an empty day", () => {
    expect(slots(freeSlots(at("10:07"), [], []))).toEqual(["10:15-22:00"]);
    expect(slots(freeSlots(at("10:00"), [], []))).toEqual(["10:00-22:00"]);
  });

  it("goes around events and timed tasks, dropping short gaps", () => {
    const result = freeSlots(
      at("08:00"),
      [
        event("aula", "09:00", "11:00"),
        event("almoço", "12:10", "13:00"),
        event("x", "00:00", undefined, true),
      ],
      ["11:30", "15:00", "sem hora"],
    );
    // 11:00-11:30 is just long enough; 12:00-12:10 is too short.
    expect(slots(result)).toEqual(["08:00-09:00", "11:00-11:30", "13:00-15:00", "15:30-22:00"]);
  });

  it("rounds a free start up to a quarter hour", () => {
    expect(slots(freeSlots(at("08:00"), [event("a", "08:00", "09:10")], []))).toEqual([
      "09:15-22:00",
    ]);
  });

  it("has nothing late at night", () => {
    expect(freeSlots(at("21:40"), [], [])).toEqual([]);
    expect(freeSlots(at("23:00"), [], [])).toEqual([]);
  });

  it("treats an event without an end as taking its start", () => {
    expect(slots(freeSlots(at("09:00"), [event("call", "10:00")], []))).toEqual([
      "09:00-10:00",
      "10:15-22:00",
    ]);
  });
});
