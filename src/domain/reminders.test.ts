import { describe, expect, it } from "vitest";
import type { Habit, HabitLog, HabitSchedule } from "../data/types";
import { buildReminderPlan } from "./reminders";

// 2026-12-16 is a Wednesday; its week runs from Monday 14 to Sunday 20.
const TODAY = "2026-12-16";

function habit(id: string, schedule: HabitSchedule, extra: Partial<Habit> = {}): Habit {
  return {
    id,
    name: `Hábito ${id}`,
    schedule,
    reminderTime: "07:30",
    archived: false,
    createdAt: "2026-11-01T08:00:00Z",
    ...extra,
  };
}

function logs(habitId: string, ...dates: string[]): HabitLog[] {
  return dates.map((date) => ({ id: `${habitId}-${date}`, habitId, date }));
}

describe("buildReminderPlan", () => {
  it("builds a daily cron from the reminder time", () => {
    expect(buildReminderPlan([habit("a", { type: "daily" })], [], TODAY)).toEqual([
      { habitId: "a", cron: "30 7 * * *" },
    ]);
  });

  it("limits weekday habits to their days, sorted and without duplicates", () => {
    const plan = buildReminderPlan(
      [habit("a", { type: "weekdays", days: [5, 1, 3, 1] }, { reminderTime: "22:05" })],
      [],
      TODAY,
    );
    expect(plan).toEqual([{ habitId: "a", cron: "5 22 * * 1,3,5" }]);
  });

  it("reminds times-per-week habits every day", () => {
    const plan = buildReminderPlan([habit("a", { type: "timesPerWeek", count: 3 })], [], TODAY);
    expect(plan[0]?.cron).toBe("30 7 * * *");
  });

  it("skips archived habits, habits without a time and invalid data", () => {
    const plan = buildReminderPlan(
      [
        habit("a", { type: "daily" }, { archived: true }),
        habit("b", { type: "daily" }, { reminderTime: undefined }),
        habit("c", { type: "daily" }, { reminderTime: "7:30" }),
        habit("d", { type: "daily" }, { reminderTime: "24:00" }),
        habit("e", { type: "weekdays", days: [] }),
      ],
      [],
      TODAY,
    );
    expect(plan).toEqual([]);
  });

  it("skips today when the habit is already done today", () => {
    const plan = buildReminderPlan(
      [habit("a", { type: "daily" })],
      logs("a", "2026-12-15", TODAY),
      TODAY,
    );
    expect(plan[0]?.skipUntil).toBe(TODAY);
  });

  it("does not skip because of yesterday or another habit's log", () => {
    const plan = buildReminderPlan(
      [habit("a", { type: "daily" })],
      [...logs("a", "2026-12-15"), ...logs("b", TODAY)],
      TODAY,
    );
    expect(plan[0]).not.toHaveProperty("skipUntil");
  });

  it("skips the rest of the week once a times-per-week target is met", () => {
    const met = buildReminderPlan(
      [habit("a", { type: "timesPerWeek", count: 2 })],
      logs("a", "2026-12-14", "2026-12-15"),
      TODAY,
    );
    expect(met[0]?.skipUntil).toBe("2026-12-20");

    // Last week's logs do not count toward this week.
    const notMet = buildReminderPlan(
      [habit("a", { type: "timesPerWeek", count: 2 })],
      logs("a", "2026-12-12", "2026-12-13", "2026-12-14"),
      TODAY,
    );
    expect(notMet[0]).not.toHaveProperty("skipUntil");
  });

  it("returns a stable order by habit id", () => {
    const plan = buildReminderPlan(
      [habit("b", { type: "daily" }), habit("a", { type: "daily" })],
      [],
      TODAY,
    );
    expect(plan.map((item) => item.habitId)).toEqual(["a", "b"]);
  });

  describe("with a day moved to another day", () => {
    // TODAY (Wednesday 16): Friday 18 moved to Saturday 19.
    const moves = [{ from: "2026-12-18", to: "2026-12-19" }];

    it("also rings on the weekday of the day moved in this week", () => {
      const plan = buildReminderPlan(
        [habit("a", { type: "weekdays", days: [1, 2, 4, 5] }, { moves })],
        [],
        TODAY,
      );
      expect(plan).toEqual([{ habitId: "a", cron: "30 7 * * 1,2,4,5,6" }]);
    });

    it("drops that weekday once the day passed", () => {
      const plan = buildReminderPlan(
        [habit("a", { type: "weekdays", days: [1, 2, 4, 5] }, { moves })],
        [],
        "2026-12-21",
      );
      expect(plan).toEqual([{ habitId: "a", cron: "30 7 * * 1,2,4,5" }]);
    });

    it("skips the day moved away", () => {
      const plan = buildReminderPlan(
        [habit("a", { type: "weekdays", days: [1, 2, 4, 5] }, { moves })],
        [],
        "2026-12-18",
      );
      expect(plan).toEqual([{ habitId: "a", cron: "30 7 * * 1,2,4,5,6", skipUntil: "2026-12-18" }]);
    });
  });
});
