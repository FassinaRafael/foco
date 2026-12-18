import { describe, expect, it } from "vitest";
import type { CalendarEvent, Task } from "../data/types";
import { localDateTime } from "./events";
import { parseMinuteOfDay } from "./blocks";
import {
  dayBusy,
  fitCandidatesToday,
  fitStarts,
  fitDay,
  formatDuration,
  isFittedToday,
  planRefit,
  previewFit,
  taskMinutes,
} from "./fitDay";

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

function fitted(id: string, time: string, minutes?: number, fields: Partial<Task> = {}): Task {
  return task(id, {
    dueDate: TODAY,
    dueTime: time,
    fitted: TODAY,
    ...(minutes ? { minutes } : {}),
    ...fields,
  });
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

const min = (time: string) => parseMinuteOfDay(time) ?? -1;
const at = (time: string) => new Date(`${TODAY}T${time}:00-03:00`);
const range = (start: string, end: string) => ({ startMin: min(start), endMin: min(end) });

describe("taskMinutes / formatDuration", () => {
  it("defaults a task to 30 minutes", () => {
    expect(taskMinutes(task("a"))).toBe(30);
    expect(taskMinutes(task("a", { minutes: 90 }))).toBe(90);
  });

  it("reads like the Agenda's blocks", () => {
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(60)).toBe("1 h");
    expect(formatDuration(75)).toBe("1 h 15");
  });
});

describe("isFittedToday", () => {
  it("needs the fitted day, the date and a time to all be today's", () => {
    expect(isFittedToday(fitted("a", "14:00"), TODAY)).toBe(true);
    expect(isFittedToday(fitted("a", "14:00", 30, { dueDate: "2026-12-17" }), TODAY)).toBe(false);
    expect(isFittedToday(fitted("a", "14:00", 30, { fitted: "2026-12-15" }), TODAY)).toBe(false);
    expect(isFittedToday(fitted("a", "14:00", 30, { done: true }), TODAY)).toBe(false);
    expect(isFittedToday(task("a", { dueDate: TODAY, fitted: TODAY }), TODAY)).toBe(false);
  });
});

describe("dayBusy", () => {
  it("takes timed events and tasks with a time the foco didn't set", () => {
    const busy = dayBusy(
      [
        event("meet", "14:00", "15:00"),
        event("open", "16:00"),
        event("holiday", "00:00", undefined, true),
      ],
      [
        task("fixed", { dueDate: TODAY, dueTime: "18:00" }),
        task("long", { dueDate: TODAY, dueTime: "19:00", minutes: 90 }),
        fitted("mine", "11:00"),
        task("other day", { dueDate: "2026-12-17", dueTime: "09:00" }),
        task("done", { dueDate: TODAY, dueTime: "09:00", done: true }),
      ],
      TODAY,
    );
    expect(busy).toEqual([
      range("14:00", "15:00"),
      range("16:00", "16:15"),
      range("18:00", "18:30"),
      range("19:00", "20:30"),
    ]);
  });
});

describe("fitDay", () => {
  it("places tasks in order from now, 10 minutes apart", () => {
    const result = fitDay(
      [
        { id: "a", minutes: 30 },
        { id: "b", minutes: 60 },
      ],
      [],
      min("10:02"),
    );
    expect(result.placed).toEqual([
      { id: "a", startMin: min("10:05"), endMin: min("10:35") },
      { id: "b", startMin: min("10:45"), endMin: min("11:45") },
    ]);
    expect(result.unplaced).toEqual([]);
  });

  it("goes around events, resting after them, and may end right as one starts", () => {
    const result = fitDay(
      [
        { id: "a", minutes: 50 },
        { id: "b", minutes: 30 },
      ],
      [range("11:00", "12:00")],
      min("10:10"),
    );
    expect(result.placed).toEqual([
      { id: "a", startMin: min("10:10"), endMin: min("11:00") },
      { id: "b", startMin: min("12:10"), endMin: min("12:40") },
    ]);
  });

  it("lets a short task use a gap that a long one skipped", () => {
    const result = fitDay(
      [
        { id: "long", minutes: 90 },
        { id: "short", minutes: 30 },
      ],
      [range("11:00", "12:00")],
      min("10:00"),
    );
    expect(result.placed).toEqual([
      { id: "long", startMin: min("12:10"), endMin: min("13:40") },
      { id: "short", startMin: min("10:00"), endMin: min("10:30") },
    ]);
  });

  it("leaves out what doesn't fit before 22:00", () => {
    const result = fitDay(
      [
        { id: "a", minutes: 60 },
        { id: "b", minutes: 60 },
      ],
      [],
      min("20:30"),
    );
    expect(result.placed.map((spot) => spot.id)).toEqual(["a"]);
    expect(result.unplaced).toEqual(["b"]);
  });
});

describe("planRefit", () => {
  const events = [event("meet", "15:00", "16:00")];

  it("does nothing while no fitted task ran late", () => {
    const plan = planRefit(
      [fitted("a", "14:00"), fitted("b", "16:30")],
      events,
      at("14:20"),
      TODAY,
    );
    expect(plan).toEqual({ late: [], moves: [], unplaced: [] });
  });

  it("fits a late task again from now and moves the ones after it", () => {
    const tasks = [
      fitted("a", "13:00"),
      fitted("b", "13:40"),
      fitted("c", "16:10", 60),
      task("fixed", { dueDate: TODAY, dueTime: "17:30" }),
    ];
    // At 14:20, a (13:00–13:30) and b (13:40–14:10) are still open. c no longer fits before the
    // task at 17:30, so it goes after it.
    const plan = planRefit(tasks, events, at("14:20"), TODAY);
    expect(plan.late).toEqual(["a", "b"]);
    expect(plan.unplaced).toEqual([]);
    expect(plan.moves).toEqual([
      { id: "a", from: "13:00", to: "14:20" },
      { id: "b", from: "13:40", to: "16:10" },
      { id: "c", from: "16:10", to: "18:10" },
    ]);
  });

  it("keeps a task under way where it is", () => {
    const tasks = [fitted("late", "12:00"), fitted("now", "14:00", 60)];
    const plan = planRefit(tasks, [], at("14:20"), TODAY);
    expect(plan.moves).toEqual([{ id: "late", from: "12:00", to: "15:10" }]);
  });

  it("never touches tasks with a time set by hand, or done ones", () => {
    const tasks = [
      fitted("late", "09:00"),
      task("mine", { dueDate: TODAY, dueTime: "09:00" }),
      fitted("done", "09:40", 30, { done: true }),
    ];
    const plan = planRefit(tasks, [], at("10:00"), TODAY);
    expect(plan.moves).toEqual([{ id: "late", from: "09:00", to: "10:00" }]);
  });

  it("moves nothing when no late task fits, and says which", () => {
    const tasks = [fitted("a", "20:00", 60)];
    const plan = planRefit(tasks, [], at("21:30"), TODAY);
    expect(plan).toEqual({ late: ["a"], moves: [], unplaced: ["a"] });
  });

  it("doesn't push a task ahead off the day for a late one", () => {
    const tasks = [fitted("late", "19:00", 60), fitted("ahead", "21:00", 60)];
    // 20:10: late ended at 20:00. Fitting it first would push "ahead" past 22:00.
    const plan = planRefit(tasks, [], at("20:10"), TODAY);
    expect(plan.unplaced).toEqual(["late"]);
    expect(plan.moves).toEqual([]);
  });
});

describe("fitCandidatesToday", () => {
  it("lists today's open tasks with no time, or with a time the foco gave them", () => {
    const tasks = [
      task("loose", { dueDate: TODAY }),
      fitted("mine", "14:00"),
      task("hand", { dueDate: TODAY, dueTime: "15:00" }),
      task("done", { dueDate: TODAY, done: true }),
      task("tomorrow", { dueDate: "2026-12-17" }),
      task("child", { dueDate: TODAY, parentId: "loose" }),
    ];
    expect(fitCandidatesToday(tasks, TODAY).map((item) => item.id)).toEqual(["mine", "loose"]);
  });
});

describe("fitStarts", () => {
  it("offers now and the spots right after what is busy, where the task fits", () => {
    const busy = [range("11:00", "12:00"), range("12:30", "13:00")];
    // 12:10 is out: 45 min from there runs into 12:30.
    expect(fitStarts(45, busy, min("10:02"))).toEqual([min("10:05"), min("13:10")]);
    expect(fitStarts(15, busy, min("10:02"))).toEqual([min("10:05"), min("12:10"), min("13:10")]);
  });

  it("stops at 22:00", () => {
    expect(fitStarts(60, [], min("21:30"))).toEqual([]);
  });
});

describe("previewFit", () => {
  it("keeps the starts the person picked and fits the rest around them", () => {
    const preview = previewFit(
      [
        { id: "a", minutes: 30 },
        { id: "b", minutes: 30 },
        { id: "c", minutes: 30 },
      ],
      new Map([
        ["a", "16:00"],
        ["c", null],
      ]),
      [],
      min("10:00"),
    );
    expect(preview.placed).toEqual([
      { id: "a", startMin: min("16:00"), endMin: min("16:30") },
      { id: "b", startMin: min("10:00"), endMin: min("10:30") },
    ]);
    expect(preview.untimed).toEqual(["c"]);
    expect(preview.unplaced).toEqual([]);
  });
});
