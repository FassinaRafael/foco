import { describe, expect, it } from "vitest";
import type { Habit, HabitLog, Project, Task } from "../data/types";
import {
  TIMELINE_DAYS,
  dailyFocus,
  dayPlan,
  monthMarks,
  pickActiveProjects,
  projectTimeline,
  tasksDoneByDay,
  timelineWindowStart,
  weekProgress,
} from "./dashboard";
import { computeProgress } from "./progress";
import { splitTodayTasks } from "./todayTasks";
import { isHabitDueOn } from "./habits";

// Tests run with TZ=America/Sao_Paulo (UTC−3): 2026-12-16T01:30Z is still the 15th locally.
const TODAY = "2026-12-16"; // Wednesday; its week runs from Mon 14 to Sun 20.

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

describe("dayPlan", () => {
  it("counts today's open, overdue and done tasks plus scheduled habits", () => {
    const tasks = [
      task("today", { dueDate: TODAY }),
      task("late", { dueDate: "2026-12-10" }),
      task("tomorrow", { dueDate: "2026-12-17" }),
      task("undated"),
      task("doneUndated", { done: true, doneAt: "2026-12-16T14:00:00.000Z" }),
      task("sub", { parentId: "today", dueDate: TODAY }),
    ];
    const habits = [habit("read"), habit("run")];
    const plan = dayPlan(tasks, habits, [log("read", TODAY)], TODAY, TODAY);
    expect(plan).toEqual({
      day: TODAY,
      done: 2,
      total: 5,
      percent: 40,
      taskDone: 1,
      taskTotal: 3,
      habitDone: 1,
      habitTotal: 2,
    });
  });

  it("gives Hoje's ProgressCard numbers for today", () => {
    const tasks = [
      task("a", { dueDate: TODAY }),
      task("b", { dueDate: "2026-12-12" }),
      task("c", { done: true, doneAt: "2026-12-16T11:00:00.000Z", dueDate: "2026-12-20" }),
      task("d", { done: true, doneAt: "2026-12-14T11:00:00.000Z", dueDate: TODAY }),
      task("e", { done: true, doneAt: "2026-12-15T11:00:00.000Z" }),
      task("f"),
    ];
    const habits = [
      habit("daily"),
      habit("monday", { schedule: { type: "weekdays", days: [1] } }),
      habit("old", { archived: true }),
    ];
    const logs = [log("daily", TODAY)];

    const { open, doneToday } = splitTodayTasks(tasks, TODAY);
    const todayHabits = habits.filter((item) => isHabitDueOn(item, logs, TODAY));
    const doneIds = new Set(logs.filter((l) => l.date === TODAY).map((l) => l.habitId));
    const expected = computeProgress([
      ...[...open, ...doneToday].map((item) => ({ done: item.done })),
      ...todayHabits.map((item) => ({ done: doneIds.has(item.id) })),
    ]);

    const plan = dayPlan(tasks, habits, logs, TODAY, TODAY);
    expect({ done: plan.done, total: plan.total, percent: plan.percent }).toEqual(expected);
    expect(plan.taskTotal).toBe(open.length + doneToday.length);
  });

  it("stops counting a weekly habit once its target was met earlier in the week", () => {
    const weekly = habit("weekly", { schedule: { type: "timesPerWeek", count: 2 } });
    const logs = [log("weekly", "2026-12-14"), log("weekly", "2026-12-15")];
    expect(dayPlan([], [weekly], logs, TODAY, TODAY).habitTotal).toBe(0);
    expect(dayPlan([], [weekly], logs, "2026-12-15", TODAY)).toMatchObject({
      habitDone: 1,
      habitTotal: 1,
    });
  });

  it("uses the local day of doneAt (America/Sao_Paulo)", () => {
    // 01:30 UTC on the 16th is 22:30 on the 15th in São Paulo.
    const late = task("late", { done: true, doneAt: "2026-12-16T01:30:00.000Z" });
    expect(dayPlan([late], [], [], "2026-12-15", TODAY).taskDone).toBe(1);
    expect(dayPlan([late], [], [], TODAY, TODAY).taskTotal).toBe(0);
  });

  it("counts a task done on another day on its due day and on the day it was done", () => {
    const moved = task("moved", {
      done: true,
      dueDate: "2026-12-14",
      doneAt: "2026-12-15T15:00:00.000Z",
    });
    expect(dayPlan([moved], [], [], "2026-12-14", TODAY).taskDone).toBe(1);
    expect(dayPlan([moved], [], [], "2026-12-15", TODAY).taskDone).toBe(1);
    expect(dayPlan([moved], [], [], TODAY, TODAY).taskTotal).toBe(0);
  });

  it("keeps overdue tasks only in today's plan", () => {
    const late = task("late", { dueDate: "2026-12-10" });
    expect(dayPlan([late], [], [], TODAY, TODAY).total).toBe(1);
    expect(dayPlan([late], [], [], "2026-12-15", TODAY).total).toBe(0);
    expect(dayPlan([late], [], [], "2026-12-10", TODAY)).toMatchObject({ done: 0, total: 1 });
  });

  it("leaves habits out of the days they are not scheduled or did not exist yet", () => {
    const habits = [
      habit("weekdays", { schedule: { type: "weekdays", days: [1, 3] } }), // Mon, Wed
      habit("new", { createdAt: "2026-12-15T15:00:00.000Z" }),
    ];
    expect(dayPlan([], habits, [], "2026-12-14", TODAY).habitTotal).toBe(1);
    expect(dayPlan([], habits, [], "2026-12-15", TODAY).habitTotal).toBe(1);
    expect(dayPlan([], habits, [], TODAY, TODAY).habitTotal).toBe(2);
  });

  it("is 0% with nothing planned", () => {
    expect(dayPlan([task("loose")], [], [], TODAY, TODAY)).toMatchObject({
      done: 0,
      total: 0,
      percent: 0,
    });
  });
});

describe("dailyFocus", () => {
  it("adds what is left of today", () => {
    const tasks = [
      task("a", { dueDate: TODAY }),
      task("b", { dueDate: TODAY, done: true, doneAt: "2026-12-16T12:00:00.000Z" }),
    ];
    expect(dailyFocus(tasks, [habit("h")], [], TODAY)).toMatchObject({
      done: 1,
      total: 3,
      remaining: 2,
    });
  });
});

describe("tasksDoneByDay", () => {
  it("groups top-level finished tasks by the local day of doneAt", () => {
    const days = ["2026-12-14", "2026-12-15", "2026-12-16"];
    const result = tasksDoneByDay(
      [
        task("mon", { done: true, doneAt: "2026-12-14T12:00:00.000Z" }),
        task("tueNight", { done: true, doneAt: "2026-12-16T02:00:00.000Z" }),
        task("open", { doneAt: "2026-12-15T12:00:00.000Z" }),
        task("noDoneAt", { done: true, dueDate: "2026-12-15" }),
        task("sub", { parentId: "mon", done: true, doneAt: "2026-12-14T12:00:00.000Z" }),
        task("outside", { done: true, doneAt: "2026-12-01T12:00:00.000Z" }),
      ],
      days,
    );
    expect([...result.entries()].map(([day, list]) => [day, list.map((t) => t.id)])).toEqual([
      ["2026-12-14", ["mon"]],
      ["2026-12-15", ["tueNight"]],
      ["2026-12-16", []],
    ]);
  });
});

describe("weekProgress", () => {
  it("covers Monday to Sunday with the kind of each day", () => {
    const { days } = weekProgress([], [], [], TODAY);
    expect(days.map((day) => day.day)).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);
    expect(days.map((day) => day.kind)).toEqual([
      "past",
      "past",
      "today",
      "future",
      "future",
      "future",
      "future",
    ]);
  });

  it("starts on Monday when today is Sunday", () => {
    const { days } = weekProgress([], [], [], "2026-12-20");
    expect(days[0]?.day).toBe("2026-12-14");
    expect(days[6]).toMatchObject({ day: "2026-12-20", kind: "today" });
  });

  it("computes each day's percent, the completions by doneAt and the average", () => {
    const tasks = [
      // Monday: 1 of 2 done.
      task("mon1", { dueDate: "2026-12-14", done: true, doneAt: "2026-12-14T12:00:00.000Z" }),
      task("mon2", { dueDate: "2026-12-14" }),
      // Tuesday (late evening in São Paulo): an undated task done.
      task("tue", { done: true, doneAt: "2026-12-16T01:00:00.000Z" }),
      // Today: 1 open (plus Monday's, now overdue).
      task("wed", { dueDate: TODAY }),
      // Friday: planned.
      task("fri1", { dueDate: "2026-12-18" }),
      task("fri2", { dueDate: "2026-12-18" }),
    ];
    const { days, average } = weekProgress(tasks, [], [], TODAY);
    expect(days.map((day) => [day.done, day.total, day.percent, day.completedTasks])).toEqual([
      [1, 2, 50, 1],
      [1, 1, 100, 1],
      [0, 2, 0, 0], // today also carries Monday's open task (overdue)
      [0, 0, 0, 0],
      [0, 2, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
    // (50 + 100 + 0) / 3; future days do not count.
    expect(average).toBe(50);
  });

  it("includes habits by schedule and their logs", () => {
    const habits = [habit("gym", { schedule: { type: "weekdays", days: [2] } })]; // Tuesday
    const { days } = weekProgress([], habits, [log("gym", "2026-12-15")], TODAY);
    expect(days.map((day) => day.total)).toEqual([0, 1, 0, 0, 0, 0, 0]);
    expect(days[1]).toMatchObject({ done: 1, percent: 100 });
  });

  it("has no average when no past day or today had items", () => {
    expect(weekProgress([task("fri", { dueDate: "2026-12-18" })], [], [], TODAY).average).toBe(
      null,
    );
  });
});

describe("timelineWindowStart", () => {
  it("starts 3 days before today and moves by weeks", () => {
    expect(timelineWindowStart(TODAY)).toBe("2026-12-13");
    expect(timelineWindowStart(TODAY, 1)).toBe("2026-12-20");
    expect(timelineWindowStart(TODAY, -1)).toBe("2026-12-06");
  });
});

describe("projectTimeline", () => {
  const start = timelineWindowStart(TODAY); // 2026-12-13 .. 2026-12-26

  it("places bars from the creation day to the due date, ordered by due date", () => {
    const projects = [
      project("later", { createdAt: "2026-12-15T12:00:00.000Z", dueDate: "2026-12-24" }),
      project("sooner", { createdAt: "2026-12-14T12:00:00.000Z", dueDate: "2026-12-20" }),
    ];
    const timeline = projectTimeline(projects, [], TODAY, start);
    expect(timeline.days).toHaveLength(TIMELINE_DAYS);
    expect(timeline.days[0]).toBe("2026-12-13");
    expect(timeline.todayCol).toBe(3);
    expect(timeline.rows.map((row) => [row.projectId, row.startCol, row.endCol])).toEqual([
      ["sooner", 1, 7],
      ["later", 2, 11],
    ]);
  });

  it("uses the local day of createdAt", () => {
    // 02:00 UTC on the 15th is still the 14th in São Paulo.
    const timeline = projectTimeline(
      [project("p", { createdAt: "2026-12-15T02:00:00.000Z", dueDate: "2026-12-20" })],
      [],
      TODAY,
      start,
    );
    expect(timeline.rows[0]).toMatchObject({ startDay: "2026-12-14", startCol: 1 });
  });

  it("clips bars at the window edges", () => {
    const timeline = projectTimeline(
      [project("long", { createdAt: "2026-11-01T12:00:00.000Z", dueDate: "2027-01-15" })],
      [],
      TODAY,
      start,
    );
    expect(timeline.rows[0]).toMatchObject({
      startCol: 0,
      endCol: TIMELINE_DAYS - 1,
      clippedStart: true,
      clippedEnd: true,
    });
  });

  it("marks done, overdue and active projects by their tasks", () => {
    const projects = [
      project("done", { dueDate: "2026-12-14" }),
      project("late", { dueDate: "2026-12-15" }),
      project("going", { dueDate: "2026-12-22" }),
    ];
    const tasks = [
      task("d1", { projectId: "done", done: true }),
      task("l1", { projectId: "late", done: true }),
      task("l2", { projectId: "late" }),
      task("g1", { projectId: "going", done: true }),
      task("g2", { projectId: "going" }),
      task("g3", { projectId: "going" }),
      task("g4", { projectId: "going" }),
    ];
    const rows = projectTimeline(projects, tasks, TODAY, start).rows;
    expect(rows.map((row) => [row.projectId, row.status, row.percent])).toEqual([
      ["done", "done", 100],
      ["late", "overdue", 50],
      ["going", "active", 25],
    ]);
  });

  it("does not call a project without tasks done", () => {
    const rows = projectTimeline(
      [project("empty", { dueDate: "2026-12-22" })],
      [],
      TODAY,
      start,
    ).rows;
    expect(rows[0]).toMatchObject({ status: "active", percent: 0 });
  });

  it("counts projects outside the window and without a due date, and skips archived ones", () => {
    const timeline = projectTimeline(
      [
        project("past", { createdAt: "2026-11-01T12:00:00.000Z", dueDate: "2026-12-05" }),
        project("future", { createdAt: "2027-01-05T12:00:00.000Z", dueDate: "2027-02-01" }),
        project("noDue"),
        project("archived", { status: "archived", dueDate: "2026-12-18" }),
      ],
      [],
      TODAY,
      start,
    );
    expect(timeline.rows).toEqual([]);
    expect(timeline.outsideCount).toBe(2);
    expect(timeline.undatedCount).toBe(1);
  });

  it("starts the bar at the due date when the project was created after it", () => {
    const rows = projectTimeline(
      [project("odd", { createdAt: "2026-12-20T12:00:00.000Z", dueDate: "2026-12-18" })],
      [],
      TODAY,
      start,
    ).rows;
    expect(rows[0]).toMatchObject({ startDay: "2026-12-18", startCol: 5, endCol: 5 });
  });

  it("has no today column when the window moved away", () => {
    expect(projectTimeline([], [], TODAY, timelineWindowStart(TODAY, 2)).todayCol).toBe(null);
  });
});

describe("pickActiveProjects", () => {
  it("prefers the nearest due dates, then the most recently updated undated ones", () => {
    const projects = [
      project("undatedOld", { updatedAt: "2026-12-10T12:00:00.000Z" }),
      project("undatedNew", { updatedAt: "2026-12-15T12:00:00.000Z" }),
      project("far", { dueDate: "2027-01-10" }),
      project("near", { dueDate: "2026-12-18" }),
      project("archived", { status: "archived", dueDate: "2026-12-17" }),
    ];
    const ids = (limit: number) =>
      pickActiveProjects(projects, [], TODAY, limit).map((item) => item.project.id);
    expect(ids(2)).toEqual(["near", "far"]);
    expect(ids(4)).toEqual(["near", "far", "undatedNew", "undatedOld"]);
    expect(ids(0)).toEqual([]);
  });

  it("gives progress (subtasks left out), the next task and today's count", () => {
    const tasks = [
      task("done", { projectId: "p", done: true }),
      task("low", { projectId: "p", dueDate: "2026-12-18", priority: "low" }),
      task("high", { projectId: "p", dueDate: "2026-12-18", priority: "high" }),
      task("future", { projectId: "p", dueDate: "2026-12-20" }),
      task("late", { projectId: "p", dueDate: "2026-12-12" }),
      task("noDate", { projectId: "p" }),
      task("sub", { projectId: "p", parentId: "late", dueDate: "2026-12-01" }),
      task("other", { projectId: "q", dueDate: TODAY }),
    ];
    const [item] = pickActiveProjects([project("p", { dueDate: "2026-12-30" })], tasks, TODAY);
    expect(item).toMatchObject({ done: 1, total: 6, percent: 17, status: "active" });
    expect(item?.nextTask?.id).toBe("late");
    expect(item?.todayCount).toBe(1);
  });

  it("orders tasks of the same day by priority for the next one", () => {
    const tasks = [
      task("low", { projectId: "p", dueDate: "2026-12-18", priority: "low" }),
      task("high", { projectId: "p", dueDate: "2026-12-18", priority: "high" }),
    ];
    expect(pickActiveProjects([project("p")], tasks, TODAY)[0]?.nextTask?.id).toBe("high");
  });

  it("has no next task when everything is done", () => {
    const [item] = pickActiveProjects(
      [project("p", { dueDate: "2026-12-10" })],
      [task("a", { projectId: "p", done: true })],
      TODAY,
    );
    expect(item?.nextTask).toBeUndefined();
    expect(item?.status).toBe("done");
  });
});

describe("monthMarks", () => {
  it("marks on-track past days and today, never marks future or empty days, and collects active milestones", () => {
    const tasks = [
      // Past day 14: 1 task done on 14th (on track)
      task("t14", {
        done: true,
        dueDate: "2026-12-14",
        doneAt: "2026-12-14T15:00:00.000Z",
      }),
      // Past day 15: 1 done, 1 not done (missed -> not onTrack)
      task("t15-done", {
        done: true,
        dueDate: "2026-12-15",
        doneAt: "2026-12-15T15:00:00.000Z",
      }),
      task("t15-open", {
        done: true,
        dueDate: "2026-12-15",
        // Finished in the early UTC hours of 16 -> locally 15th in Sao Paulo; wait keep this open via another task
      }),
      task("t15-missed", { done: false, dueDate: "2026-12-15" }),
      // Today (16th): open overdue task makes today not onTrack even though today's task is done
      task("t16", {
        done: true,
        dueDate: TODAY,
        doneAt: "2026-12-16T14:00:00.000Z",
      }),
      // Future day 18: even if done early, future days never turn onTrack
      task("t18", {
        done: true,
        dueDate: "2026-12-18",
        doneAt: "2026-12-15T14:00:00.000Z",
      }),
    ];
    const projects = [
      project("active19", { dueDate: "2026-12-19" }),
      project("active14", { dueDate: "2026-12-14" }),
      project("archived20", { status: "archived", dueDate: "2026-12-20" }),
      project("undated"),
    ];

    const marks = monthMarks(tasks, [], [], projects, "2026-12", TODAY);

    expect(Array.from(marks.onTrackDays)).toEqual(["2026-12-14"]);
    expect(Array.from(marks.milestoneDays)).toEqual(["2026-12-14", "2026-12-19"]);
    expect(marks.byDay.get("2026-12-14")).toEqual({
      day: "2026-12-14",
      onTrack: true,
      milestone: true,
    });
    expect(marks.byDay.get("2026-12-15")).toEqual({
      day: "2026-12-15",
      onTrack: false,
      milestone: false,
    });
    expect(marks.byDay.get("2026-12-18")?.onTrack).toBe(false);
    expect(marks.byDay.has("2026-11-30")).toBe(false);
    expect(marks.byDay.has("2027-01-01")).toBe(false);
  });

  it("marks today as onTrack when every planned item including habits is completed", () => {
    const tasks = [
      task("t16", {
        done: true,
        dueDate: TODAY,
        doneAt: "2026-12-16T16:00:00.000Z",
      }),
    ];
    const habits = [habit("daily")];
    const logs = [log("daily", TODAY)];

    const marks = monthMarks(tasks, habits, logs, [], TODAY, TODAY);
    expect(marks.onTrackDays.has(TODAY)).toBe(true);
    expect(marks.onTrackDays.has("2026-12-15")).toBe(false);
  });

  it("respects America/Sao_Paulo doneAt day boundaries", () => {
    // 01:30 UTC on Dec 16 is 22:30 on Dec 15 in Sao Paulo.
    const late = task("late", {
      done: true,
      dueDate: "2026-12-15",
      doneAt: "2026-12-16T01:30:00.000Z",
    });
    const marks = monthMarks([late], [], [], [], "2026-12-01", TODAY);
    expect(marks.onTrackDays.has("2026-12-15")).toBe(true);
    expect(marks.onTrackDays.has(TODAY)).toBe(false);
  });
});
