import { describe, expect, it } from "vitest";
import type { Habit } from "../data/types";
import { buildHabitRowModel, formatHabitCount, habitCountsOn } from "./habitRows";

const TODAY = "2026-12-14";
const water: Habit = {
  id: "w",
  name: "Água",
  schedule: { type: "daily" },
  goal: { amount: 8, unit: "copos" },
  archived: false,
  createdAt: "2026-11-01T08:00:00Z",
};

describe("formatHabitCount", () => {
  it("adds the unit when there is one", () => {
    expect(formatHabitCount(3, { amount: 8, unit: "copos" })).toBe("3 de 8 copos");
    expect(formatHabitCount(3, { amount: 8 })).toBe("3 de 8");
  });
});

describe("buildHabitRowModel", () => {
  it("adds one while below the goal", () => {
    const counts = habitCountsOn([{ id: "c", habitId: "w", date: TODAY, count: 3 }], TODAY);
    const model = buildHabitRowModel(water, [], counts, TODAY);
    expect(model.streakLabel).toBe("3 de 8 copos · 0 dias");
    expect(model.counter).toEqual({
      count: 3,
      goal: 8,
      label: "Adicionar 1 em Água (3 de 8 copos)",
      next: 4,
    });
  });

  it("undoes one once the goal is reached, and treats a bare log as the goal", () => {
    const model = buildHabitRowModel(
      water,
      [{ id: "l", habitId: "w", date: TODAY }],
      new Map(),
      TODAY,
    );
    expect(model.done).toBe(true);
    expect(model.counter).toMatchObject({
      count: 8,
      next: 7,
      label: "Desfazer 1 em Água (8 de 8 copos)",
    });
  });

  it("has no counter for plain habits", () => {
    const plain = { ...water, goal: undefined };
    expect(buildHabitRowModel(plain, [], new Map(), TODAY).counter).toBeUndefined();
  });
});
