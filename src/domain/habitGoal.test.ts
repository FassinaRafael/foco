import { describe, expect, it } from "vitest";
import {
  HABIT_COUNT_MAX,
  HABIT_GOAL_DEFAULT,
  HABIT_GOAL_MIN,
  clampHabitCount,
  clampHabitGoal,
  isGoalReached,
  nextCountOnTap,
} from "./habitGoal";

const goal = { amount: 8, unit: "copos" };

describe("clampHabitCount", () => {
  it("keeps counts between 0 and the max, as integers", () => {
    expect(clampHabitCount(-3)).toBe(0);
    expect(clampHabitCount(4.6)).toBe(5);
    expect(clampHabitCount(5000)).toBe(HABIT_COUNT_MAX);
    expect(clampHabitCount(Number.NaN)).toBe(0);
  });
});

describe("clampHabitGoal", () => {
  it("keeps goals between the min and the max", () => {
    expect(clampHabitGoal(1)).toBe(HABIT_GOAL_MIN);
    expect(clampHabitGoal(12)).toBe(12);
    expect(clampHabitGoal(10_000)).toBe(HABIT_COUNT_MAX);
    expect(clampHabitGoal(Number.NaN)).toBe(HABIT_GOAL_DEFAULT);
  });
});

describe("isGoalReached", () => {
  it("is reached at or past the goal", () => {
    expect(isGoalReached(7, goal)).toBe(false);
    expect(isGoalReached(8, goal)).toBe(true);
    expect(isGoalReached(10, goal)).toBe(true);
  });
});

describe("nextCountOnTap", () => {
  it("adds one until the goal and undoes one after", () => {
    expect(nextCountOnTap(0, goal)).toBe(1);
    expect(nextCountOnTap(7, goal)).toBe(8);
    expect(nextCountOnTap(8, goal)).toBe(7);
    expect(nextCountOnTap(10, goal)).toBe(9);
  });
});
