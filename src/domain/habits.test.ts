import { describe, expect, it } from "vitest";
import type { Habit, HabitLog, HabitSchedule } from "../data/types";
import {
  computeHabitStats,
  firstHabitDay,
  habitDayCounts,
  habitDayStatus,
  habitsDueOn,
  isHabitDueOn,
  isHabitScheduledOn,
  pickTopStreak,
  sortHabitsForDay,
  weekProgress,
} from "./habits";

// 2026-12-14 is a Monday.
const TODAY = "2026-12-14";

function habit(schedule: HabitSchedule, archived = false): Habit {
  return { id: "h", name: "Hábito", schedule, archived, createdAt: "2026-11-01T08:00:00Z" };
}

function logs(...dates: string[]): HabitLog[] {
  return dates.map((date) => ({ id: `log-${date}`, habitId: "h", date }));
}

describe("isHabitScheduledOn", () => {
  it("follows the schedule type", () => {
    expect(isHabitScheduledOn(habit({ type: "daily" }), TODAY)).toBe(true);
    expect(isHabitScheduledOn(habit({ type: "weekdays", days: [1, 3, 5] }), TODAY)).toBe(true);
    expect(isHabitScheduledOn(habit({ type: "weekdays", days: [2, 4] }), TODAY)).toBe(false);
    expect(isHabitScheduledOn(habit({ type: "timesPerWeek", count: 3 }), TODAY)).toBe(true);
  });

  it("is never scheduled when archived", () => {
    expect(isHabitScheduledOn(habit({ type: "daily" }, true), TODAY)).toBe(false);
  });
});

describe("computeHabitStats — daily", () => {
  const daily = habit({ type: "daily" });

  it("counts consecutive days up to today", () => {
    const stats = computeHabitStats(daily, logs("2026-12-12", "2026-12-13", "2026-12-14"), TODAY);
    expect(stats).toMatchObject({ currentStreak: 3, bestStreak: 3, streakUnit: "day" });
  });

  it("keeps the streak while today is still pending", () => {
    const stats = computeHabitStats(daily, logs("2026-12-12", "2026-12-13"), TODAY);
    expect(stats.currentStreak).toBe(2);
  });

  it("breaks the streak on a missed day and keeps the best run", () => {
    const stats = computeHabitStats(
      daily,
      logs("2026-12-08", "2026-12-09", "2026-12-10", "2026-12-12"),
      TODAY,
    );
    expect(stats.currentStreak).toBe(0); // 13 was missed
    expect(stats.bestStreak).toBe(3);
  });

  it("ignores logs of other habits and duplicated days", () => {
    const mixed = [
      ...logs("2026-12-14", "2026-12-14"),
      { id: "x", habitId: "other", date: "2026-12-13" },
    ];
    const stats = computeHabitStats(daily, mixed, TODAY);
    expect(stats).toMatchObject({ currentStreak: 1, totalDone: 1 });
  });

  it("returns zeros without logs", () => {
    expect(computeHabitStats(daily, [], TODAY)).toEqual({
      currentStreak: 0,
      bestStreak: 0,
      streakUnit: "day",
      totalDone: 0,
      completionRate: 0,
      bestMonthKey: null,
    });
  });
});

describe("computeHabitStats — weekdays", () => {
  const gym = habit({ type: "weekdays", days: [1, 3, 5] }); // seg, qua, sex

  it("skips days that are not scheduled", () => {
    // Every Mon/Wed/Fri done since 2 Dec; today (Mon) still pending.
    const stats = computeHabitStats(
      gym,
      logs("2026-12-02", "2026-12-04", "2026-12-07", "2026-12-09", "2026-12-11"),
      TODAY,
    );
    expect(stats).toMatchObject({ currentStreak: 5, bestStreak: 5, streakUnit: "day" });
  });

  it("breaks on a missed scheduled day", () => {
    // Wed 9 missed.
    const stats = computeHabitStats(gym, logs("2026-12-07", "2026-12-11", "2026-12-14"), TODAY);
    expect(stats.currentStreak).toBe(2);
  });

  it("measures completion against scheduled days only", () => {
    // Last 30 days (15 Nov – 14 Dec) have 13 Mon/Wed/Fri; today pending is not counted.
    const stats = computeHabitStats(
      gym,
      logs("2026-12-02", "2026-12-04", "2026-12-07", "2026-12-09", "2026-12-11"),
      TODAY,
    );
    expect(stats.completionRate).toBe(Math.round((5 / 12) * 100));
  });
});

describe("computeHabitStats — times per week", () => {
  const english = habit({ type: "timesPerWeek", count: 3 });

  it("counts consecutive weeks that hit the target, current week in progress", () => {
    const stats = computeHabitStats(
      english,
      logs(
        "2026-12-01",
        "2026-12-02",
        "2026-12-03",
        "2026-12-08",
        "2026-12-10",
        "2026-12-11",
        "2026-12-14",
      ),
      TODAY,
    );
    expect(stats).toMatchObject({ currentStreak: 2, bestStreak: 2, streakUnit: "week" });
  });

  it("includes the current week once the target is met", () => {
    const stats = computeHabitStats(
      english,
      logs("2026-12-08", "2026-12-10", "2026-12-11", "2026-12-14", "2026-12-15", "2026-12-16"),
      "2026-12-16",
    );
    expect(stats.currentStreak).toBe(2);
  });

  it("breaks on a past week below the target", () => {
    const stats = computeHabitStats(english, logs("2026-12-01", "2026-12-08", "2026-12-09"), TODAY);
    expect(stats.currentStreak).toBe(0);
  });
});

describe("computeHabitStats — best month", () => {
  it("picks the month with most completions", () => {
    const stats = computeHabitStats(
      habit({ type: "daily" }),
      logs("2026-11-10", "2026-12-01", "2026-12-02"),
      TODAY,
    );
    expect(stats.bestMonthKey).toBe("2026-12");
  });
});

function named(id: string, schedule: HabitSchedule, extra: Partial<Habit> = {}): Habit {
  return { id, name: id, schedule, archived: false, createdAt: "2026-11-01T08:00:00Z", ...extra };
}

function logsOf(habitId: string, ...dates: string[]): HabitLog[] {
  return dates.map((date) => ({ id: `${habitId}-${date}`, habitId, date }));
}

describe("weekProgress", () => {
  it("counts this week's logs up to the date for times-per-week habits", () => {
    const weekly = habit({ type: "timesPerWeek", count: 3 });
    // Week of 2026-12-14 (Mon) .. 20 (Sun); 12-13 belongs to the previous week.
    const result = weekProgress(
      weekly,
      logs("2026-12-13", "2026-12-14", "2026-12-16"),
      "2026-12-16",
    );
    expect(result).toEqual({ done: 2, target: 3 });
  });

  it("is null for other schedules", () => {
    expect(weekProgress(habit({ type: "daily" }), [], TODAY)).toBeNull();
  });
});

describe("isHabitDueOn", () => {
  const weekly = habit({ type: "timesPerWeek", count: 2 });

  it("stops asking for a weekly habit once the target was met on earlier days", () => {
    const done = logs("2026-12-14", "2026-12-15");
    expect(isHabitDueOn(weekly, done, "2026-12-16")).toBe(false);
  });

  it("keeps a weekly habit due on the day it was done and before the target", () => {
    const done = logs("2026-12-14", "2026-12-15");
    expect(isHabitDueOn(weekly, done, "2026-12-15")).toBe(true);
    expect(isHabitDueOn(weekly, logs("2026-12-14"), "2026-12-15")).toBe(true);
  });

  it("starts over on Monday", () => {
    expect(isHabitDueOn(weekly, logs("2026-12-08", "2026-12-09"), "2026-12-14")).toBe(true);
  });

  it("follows the schedule for other habits", () => {
    expect(isHabitDueOn(habit({ type: "weekdays", days: [2] }), [], TODAY)).toBe(false);
    expect(isHabitDueOn(habit({ type: "daily" }), [], TODAY)).toBe(true);
    expect(isHabitDueOn(habit({ type: "daily" }, true), [], TODAY)).toBe(false);
  });
});

describe("habitsDueOn / habitDayCounts", () => {
  const daily = named("a", { type: "daily" });
  const later = named("b", { type: "daily" }, { createdAt: "2026-12-15T12:00:00Z" });
  const weekly = named("c", { type: "timesPerWeek", count: 1 });

  it("leaves out habits created after the day", () => {
    expect(habitsDueOn([daily, later], [], TODAY).map((h) => h.id)).toEqual(["a"]);
  });

  it("counts done over due habits of the day", () => {
    const all = [...logsOf("a", TODAY), ...logsOf("c", "2026-12-14")];
    expect(habitDayCounts([daily, weekly], all, TODAY)).toEqual({ done: 2, total: 2 });
    // Next day: weekly target already met, only the daily habit counts.
    expect(habitDayCounts([daily, weekly], all, "2026-12-15")).toEqual({ done: 0, total: 1 });
  });
});

describe("pickTopStreak", () => {
  it("picks the habit with the longest current streak", () => {
    const a = named("a", { type: "daily" });
    const b = named("b", { type: "daily" });
    const all = [
      ...logsOf("a", "2026-12-13", TODAY),
      ...logsOf("b", "2026-12-11", "2026-12-12", "2026-12-13"),
    ];
    const top = pickTopStreak([a, b], all, TODAY);
    expect(top?.habit.id).toBe("b");
    expect(top?.stats.currentStreak).toBe(3);
  });

  it("prefers day-based habits over weekly ones", () => {
    const weekly = named("w", { type: "timesPerWeek", count: 1 });
    const daily = named("d", { type: "daily" });
    const top = pickTopStreak([weekly, daily], logsOf("w", "2026-12-07", TODAY), TODAY);
    expect(top?.habit.id).toBe("d");
  });

  it("falls back to weekly habits and ignores archived ones", () => {
    const weekly = named("w", { type: "timesPerWeek", count: 1 });
    const archived = named("x", { type: "daily" }, { archived: true });
    expect(pickTopStreak([weekly, archived], [], TODAY)?.habit.id).toBe("w");
    expect(pickTopStreak([archived], [], TODAY)).toBeNull();
  });
});

describe("sortHabitsForDay", () => {
  it("puts open habits first, then by reminder time and creation", () => {
    const early = named("early", { type: "daily" }, { reminderTime: "07:00" });
    const late = named("late", { type: "daily" }, { reminderTime: "21:00" });
    const none = named("none", { type: "daily" }, { createdAt: "2026-10-01T08:00:00Z" });
    const none2 = named("none2", { type: "daily" });
    const done = named("done", { type: "daily" }, { reminderTime: "06:00" });
    const sorted = sortHabitsForDay([none2, done, late, none, early], new Set(["done"]));
    expect(sorted.map((h) => h.id)).toEqual(["early", "late", "none", "none2", "done"]);
  });
});

describe("habitDayStatus", () => {
  const weekdays = habit({ type: "weekdays", days: [1, 3] }); // Mon, Wed

  it("tells done, missed, off, open and future days apart", () => {
    const done = logs("2026-12-09");
    expect(habitDayStatus(weekdays, done, "2026-12-09", TODAY)).toBe("done");
    expect(habitDayStatus(weekdays, done, "2026-12-07", TODAY)).toBe("missed");
    expect(habitDayStatus(weekdays, done, "2026-12-08", TODAY)).toBe("off");
    expect(habitDayStatus(weekdays, done, TODAY, TODAY)).toBe("open");
    expect(habitDayStatus(weekdays, done, "2026-12-16", TODAY)).toBe("future");
  });

  it("treats days before the habit existed as off", () => {
    expect(habitDayStatus(weekdays, [], "2026-10-05", TODAY)).toBe("off");
  });

  it("never marks a weekly habit's day as missed", () => {
    expect(habitDayStatus(habit({ type: "timesPerWeek", count: 3 }), [], "2026-12-10", TODAY)).toBe(
      "open",
    );
  });
});

describe("firstHabitDay", () => {
  it("is the creation day, or an earlier log", () => {
    const daily = habit({ type: "daily" }); // created 2026-11-01
    expect(firstHabitDay(daily, [])).toBe("2026-11-01");
    expect(firstHabitDay(daily, logs("2026-10-20", "2026-11-05"))).toBe("2026-10-20");
  });
});
