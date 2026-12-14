import { describe, expect, it } from "vitest";
import type { Habit, HabitLog, HabitSchedule } from "../data/types";
import { computeHabitStats, isHabitScheduledOn } from "./habits";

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
