import { describe, expect, it } from "vitest";
import type { Habit, HabitLog, HabitMove, HabitSchedule } from "../data/types";
import {
  applyHabitMove,
  canMoveHabitDays,
  canMoveHabitDayFrom,
  checkHabitMove,
  defaultHabitMoveSource,
  habitMoveSources,
  habitMoveTargets,
  habitsMovedAwayOn,
  isWeekdayHabitOn,
  pendingHabitMoves,
  planEventHabitMove,
} from "./habitMoves";
import { computeHabitStats, habitDayStatus, habitsDueOn, isHabitScheduledOn } from "./habits";

// 2026-12-18 is a Friday. Academia: Mon, Tue, Thu, Fri.
const FRI = "2026-12-18";
const SAT = "2026-12-19";
const SUN = "2026-12-20";
const MON = "2026-12-21";
const THU = "2026-12-17";

function academia(moves?: HabitMove[], schedule?: HabitSchedule): Habit {
  return {
    id: "h",
    name: "Academia",
    schedule: schedule ?? { type: "weekdays", days: [1, 2, 4, 5] },
    archived: false,
    createdAt: "2026-11-01T08:00:00Z",
    ...(moves ? { moves } : {}),
  };
}

function logs(...dates: string[]): HabitLog[] {
  return dates.map((date) => ({ id: `log-${date}`, habitId: "h", date }));
}

describe("canMoveHabitDays", () => {
  it("only takes habits on specific weekdays", () => {
    expect(canMoveHabitDays(academia())).toBe(true);
    expect(canMoveHabitDays(academia(undefined, { type: "daily" }))).toBe(false);
    expect(canMoveHabitDays(academia(undefined, { type: "timesPerWeek", count: 3 }))).toBe(false);
    expect(canMoveHabitDays({ ...academia(), archived: true })).toBe(false);
  });
});

describe("isWeekdayHabitOn", () => {
  it("drops the day moved away and adds the day moved in", () => {
    const habit = academia([{ from: FRI, to: SAT }]);
    expect(isWeekdayHabitOn(habit, FRI)).toBe(false);
    expect(isWeekdayHabitOn(habit, SAT)).toBe(true);
    expect(isWeekdayHabitOn(habit, THU)).toBe(true);
    expect(isWeekdayHabitOn(habit, SUN)).toBe(false);
    expect(isHabitScheduledOn(habit, SAT)).toBe(true);
    expect(isHabitScheduledOn(habit, FRI)).toBe(false);
  });

  it("leaves the next weeks alone", () => {
    const habit = academia([{ from: FRI, to: SAT }]);
    expect(isWeekdayHabitOn(habit, "2026-12-25")).toBe(true);
    expect(isWeekdayHabitOn(habit, "2026-12-26")).toBe(false);
  });
});

describe("applyHabitMove", () => {
  it("adds a move", () => {
    expect(applyHabitMove(undefined, FRI, SAT)).toEqual([{ from: FRI, to: SAT }]);
  });

  it("moving a moved day again keeps the original day", () => {
    expect(applyHabitMove([{ from: FRI, to: SAT }], SAT, SUN)).toEqual([{ from: FRI, to: SUN }]);
  });

  it("bringing it back to the original day removes the move", () => {
    expect(applyHabitMove([{ from: FRI, to: SAT }], SAT, FRI)).toEqual([]);
  });

  it("ignores a move to the same day", () => {
    expect(applyHabitMove([], FRI, FRI)).toEqual([]);
  });

  it("keeps the moves sorted by original day", () => {
    expect(applyHabitMove([{ from: FRI, to: SAT }], THU, SUN)).toEqual([
      { from: THU, to: SUN },
      { from: FRI, to: SAT },
    ]);
  });
});

describe("habitMoveSources and defaultHabitMoveSource", () => {
  it("offers today first when it still waits", () => {
    const habit = academia();
    expect(defaultHabitMoveSource(habit, [], FRI)).toBe(FRI);
    expect(habitMoveSources(habit, [], FRI)).toContain(THU);
  });

  it("skips days already done", () => {
    const habit = academia();
    expect(habitMoveSources(habit, logs(FRI, THU), FRI)).not.toContain(FRI);
    expect(defaultHabitMoveSource(habit, logs(FRI, THU), FRI)).toBe("2026-12-15");
  });

  it("on a day off, offers the day that went by without it", () => {
    expect(defaultHabitMoveSource(academia(), logs(THU), SAT)).toBe(FRI);
  });

  it("with nothing missed, offers the next day", () => {
    const done = logs("2026-12-14", "2026-12-15", THU, FRI);
    expect(defaultHabitMoveSource(academia(), done, SAT)).toBe(MON);
  });

  it("offers nothing for other schedules", () => {
    expect(habitMoveSources(academia(undefined, { type: "daily" }), [], FRI)).toEqual([]);
  });
});

describe("canMoveHabitDayFrom", () => {
  it("takes a day of the habit, not done, up to 6 days back", () => {
    expect(canMoveHabitDayFrom(academia(), [], FRI, FRI)).toBe(true);
    expect(canMoveHabitDayFrom(academia(), [], "2027-01-08", FRI)).toBe(true);
    expect(canMoveHabitDayFrom(academia(), [], SAT, FRI)).toBe(false);
    expect(canMoveHabitDayFrom(academia(), logs(FRI), FRI, FRI)).toBe(false);
    expect(canMoveHabitDayFrom(academia(), [], "2026-12-10", FRI)).toBe(false);
  });
});

describe("habitMoveTargets", () => {
  it("lists the next 6 days and marks the ones that already have it", () => {
    const targets = habitMoveTargets(academia(), FRI, FRI);
    expect(targets.map((target) => target.date)).toEqual([
      SAT,
      SUN,
      MON,
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
    ]);
    expect(targets.filter((target) => target.taken).map((target) => target.date)).toEqual([
      MON,
      "2026-12-22",
      "2026-12-24",
    ]);
  });

  it("never offers a past day", () => {
    const targets = habitMoveTargets(academia(), THU, SAT);
    expect(targets[0]?.date).toBe(SAT);
  });
});

describe("checkHabitMove", () => {
  it("accepts a free day", () => {
    expect(checkHabitMove(academia(), [], FRI, SAT, FRI)).toEqual({ ok: true });
  });

  it("refuses a day that has it, the past, done days and other schedules", () => {
    expect(checkHabitMove(academia(), [], FRI, MON, FRI)).toEqual({ ok: false, error: "taken" });
    expect(checkHabitMove(academia(), [], SAT, FRI, SAT)).toEqual({
      ok: false,
      error: "notScheduled",
    });
    expect(checkHabitMove(academia(), [], FRI, THU, FRI)).toEqual({ ok: false, error: "past" });
    expect(checkHabitMove(academia(), logs(FRI), FRI, SAT, FRI)).toEqual({
      ok: false,
      error: "done",
    });
    expect(checkHabitMove(academia(undefined, { type: "daily" }), [], FRI, SAT, FRI)).toEqual({
      ok: false,
      error: "notMovable",
    });
  });

  it("always lets a moved day go back to its original day", () => {
    const habit = academia([{ from: FRI, to: SAT }]);
    expect(checkHabitMove(habit, [], SAT, FRI, SAT)).toEqual({ ok: true });
  });
});

describe("planEventHabitMove", () => {
  it("moves the habit along with a one-day event", () => {
    expect(planEventHabitMove(academia(), [], FRI, SAT, FRI)).toEqual({
      kind: "move",
      from: FRI,
      to: SAT,
    });
  });

  it("stops the form on a day that already has it", () => {
    expect(planEventHabitMove(academia(), [], FRI, MON, FRI)).toEqual({ kind: "taken" });
  });

  it("lets the event go alone when the habit can't follow", () => {
    expect(planEventHabitMove(academia(), logs(FRI), FRI, SAT, FRI)).toEqual({ kind: "none" });
    expect(planEventHabitMove(academia(), [], SAT, SUN, FRI)).toEqual({ kind: "none" });
    expect(planEventHabitMove(undefined, [], FRI, SAT, FRI)).toEqual({ kind: "none" });
    expect(planEventHabitMove(academia(), [], FRI, FRI, FRI)).toEqual({ kind: "none" });
  });
});

describe("pendingHabitMoves and habitsMovedAwayOn", () => {
  it("shows a move until the new day passes or is done", () => {
    const habit = academia([{ from: FRI, to: SAT }]);
    expect(pendingHabitMoves(habit, [], FRI)).toHaveLength(1);
    expect(pendingHabitMoves(habit, logs(SAT), SAT)).toHaveLength(0);
    expect(pendingHabitMoves(habit, [], SUN)).toHaveLength(0);
  });

  it("lists habits moved away from a day", () => {
    const habit = academia([{ from: FRI, to: SAT }]);
    expect(habitsMovedAwayOn([habit], FRI)).toEqual([{ habit, to: SAT }]);
    expect(habitsMovedAwayOn([habit], SAT)).toEqual([]);
  });
});

describe("habits with a moved day", () => {
  it("counts the new day on Hoje and not the old one", () => {
    const habit = academia([{ from: FRI, to: SAT }]);
    expect(habitsDueOn([habit], [], FRI)).toEqual([]);
    expect(habitsDueOn([habit], [], SAT)).toEqual([habit]);
  });

  it("marks the old day as moved in the calendar, never missed", () => {
    const habit = academia([{ from: FRI, to: SAT }]);
    expect(habitDayStatus(habit, [], FRI, SUN)).toBe("moved");
    expect(habitDayStatus(habit, [], FRI, THU)).toBe("moved");
    expect(habitDayStatus(habit, [], SAT, SUN)).toBe("missed");
  });

  it("keeps the streak when the moved day is done on the new day", () => {
    const habit = academia([{ from: FRI, to: SAT }]);
    const done = logs("2026-12-14", "2026-12-15", THU, SAT);
    expect(computeHabitStats(habit, done, SAT).currentStreak).toBe(4);
    expect(computeHabitStats(academia(), done, SAT).currentStreak).toBe(0);
  });
});
