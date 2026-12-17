import { describe, expect, it } from "vitest";
import type { Habit, HabitLog } from "../data/types";
import { eventHabitState, habitRepeatRule } from "./eventHabits";
import { localDateTime } from "./events";

const gym: Habit = {
  id: "gym",
  name: "Academia",
  schedule: { type: "weekdays", days: [5, 1, 3] },
  archived: false,
  createdAt: "2026-12-01T12:00:00.000Z",
};

describe("habitRepeatRule", () => {
  it("repeats every day for a daily habit", () => {
    expect(habitRepeatRule({ type: "daily" })).toEqual({ type: "daily", interval: 1 });
  });

  it("repeats on the habit's weekdays, in order", () => {
    expect(habitRepeatRule(gym.schedule)).toEqual({ type: "weekly", interval: 1, days: [1, 3, 5] });
  });

  it("does not repeat a habit with no fixed days", () => {
    expect(habitRepeatRule({ type: "timesPerWeek", count: 3 })).toBeUndefined();
    expect(habitRepeatRule({ type: "weekdays", days: [] })).toBeUndefined();
  });
});

describe("eventHabitState", () => {
  const start = localDateTime("2026-12-16", "18:00");
  const logs: HabitLog[] = [{ id: "l1", habitId: "gym", date: "2026-12-16" }];

  it("is undefined without a habit or when the habit is gone", () => {
    expect(eventHabitState({ start }, [gym], logs, "2026-12-17")).toBeUndefined();
    expect(
      eventHabitState({ start, habitId: "deleted" }, [gym], logs, "2026-12-17"),
    ).toBeUndefined();
  });

  it("reads whether the habit was done on the event's day", () => {
    expect(eventHabitState({ start, habitId: "gym" }, [gym], logs, "2026-12-17")).toEqual({
      habitId: "gym",
      name: "Academia",
      day: "2026-12-16",
      done: true,
      canMark: true,
    });
    const nextDay = localDateTime("2026-12-17", "07:00");
    expect(
      eventHabitState({ start: nextDay, habitId: "gym" }, [gym], logs, "2026-12-17")?.done,
    ).toBe(false);
  });

  it("can't be marked on a future day or for an archived habit", () => {
    const future = localDateTime("2026-12-18", "07:00");
    expect(
      eventHabitState({ start: future, habitId: "gym" }, [gym], [], "2026-12-17")?.canMark,
    ).toBe(false);
    const archived = { ...gym, archived: true };
    expect(eventHabitState({ start, habitId: "gym" }, [archived], [], "2026-12-17")).toMatchObject({
      canMark: false,
      blockedBy: "archived",
    });
  });
});
