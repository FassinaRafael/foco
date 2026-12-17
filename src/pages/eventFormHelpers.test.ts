import { describe, expect, it } from "vitest";
import type { Habit } from "../data/types";
import {
  eventDraftSearch,
  habitOptions,
  nextFullHour,
  parseEventDraft,
  repeatFromForm,
  withDraftHabit,
} from "./eventFormHelpers";

describe("nextFullHour", () => {
  it("returns the next whole hour before 23:00", () => {
    expect(nextFullHour(new Date(2026, 11, 15, 10, 30))).toBe("11:00");
    expect(nextFullHour(new Date(2026, 11, 15, 22, 45))).toBe("23:00");
  });

  it("advances in 15-minute steps after 23:00 without going back in time [A-10]", () => {
    expect(nextFullHour(new Date(2026, 11, 15, 23, 0))).toBe("23:15");
    expect(nextFullHour(new Date(2026, 11, 15, 23, 30))).toBe("23:45");
    expect(nextFullHour(new Date(2026, 11, 15, 23, 45))).toBe("23:59");
    expect(nextFullHour(new Date(2026, 11, 15, 23, 59))).toBe("23:59");
  });
});

describe("eventDraftSearch / parseEventDraft", () => {
  const fallback = { date: "2026-12-16", startTime: "15:00" };

  it("round-trips a block and its title", () => {
    const search = eventDraftSearch("2026-12-18", {
      title: " Estudar grafos & árvores ",
      block: { startMin: 600, endMin: 645 },
    });
    expect(parseEventDraft(new URLSearchParams(search), fallback)).toEqual({
      title: "Estudar grafos & árvores",
      date: "2026-12-18",
      startTime: "10:00",
      endTime: "10:45",
    });
  });

  it("sends a block that ends at midnight as 23:59 and leaves out an empty title", () => {
    const search = eventDraftSearch("2026-12-18", {
      title: "  ",
      block: { startMin: 1410, endMin: 1440 },
    });
    expect(search).toBe("?data=2026-12-18&inicio=23%3A30&fim=23%3A59");
  });

  it("falls back on anything missing or invalid", () => {
    expect(parseEventDraft(new URLSearchParams(""), fallback)).toEqual({
      title: "",
      date: "2026-12-16",
      startTime: "15:00",
    });
    expect(
      parseEventDraft(
        new URLSearchParams("data=2026-02-31&inicio=25:00&fim=abc&titulo="),
        fallback,
      ),
    ).toEqual({ title: "", date: "2026-12-16", startTime: "15:00" });
  });

  it("drops an end that is not after the start", () => {
    expect(parseEventDraft(new URLSearchParams("inicio=10:00&fim=09:00"), fallback)).toEqual({
      title: "",
      date: "2026-12-16",
      startTime: "10:00",
    });
  });
});

describe("repeatFromForm", () => {
  const base = { title: "Aula", date: "2026-12-14", startTime: "09:00" };

  it("returns nothing for an event that doesn't repeat, even with an old end date", () => {
    expect(repeatFromForm({ ...base, repeatUntil: "2026-12-01" })).toEqual({ ok: true });
  });

  it("keeps the rule and the end of the repetition", () => {
    const repeat = { type: "weekly" as const, interval: 1, days: [1] };
    expect(repeatFromForm({ ...base, repeat, repeatUntil: "2027-01-31" })).toEqual({
      ok: true,
      repeat,
      repeatUntil: "2027-01-31",
    });
    expect(repeatFromForm({ ...base, repeat })).toEqual({ ok: true, repeat });
  });

  it("refuses an end before the event's date", () => {
    const result = repeatFromForm({
      ...base,
      repeat: { type: "daily", interval: 1 },
      repeatUntil: "2026-12-13",
    });
    expect(result.ok).toBe(false);
  });
});

describe("habitOptions / withDraftHabit", () => {
  const habit = (id: string, extra: Partial<Habit> = {}): Habit => ({
    id,
    name: id,
    schedule: { type: "daily" },
    archived: false,
    createdAt: "2026-12-01T12:00:00.000Z",
    ...extra,
  });
  const habits = [
    habit("gym", { name: "Academia", schedule: { type: "weekdays", days: [3, 1] } }),
    habit("old", { archived: true }),
    habit("water", { schedule: { type: "timesPerWeek", count: 3 } }),
  ];

  it("offers active habits, plus the event's own archived one, with their days", () => {
    expect(habitOptions(habits)).toEqual([
      { id: "gym", name: "Academia", repeat: { type: "weekly", interval: 1, days: [1, 3] } },
      { id: "water", name: "water" },
    ]);
    expect(habitOptions(habits, "old").map((option) => option.id)).toEqual(["gym", "old", "water"]);
  });

  it("opens the form for a habit: its name, its id and its days", () => {
    const values = { title: "", date: "2026-12-14", startTime: "18:00" };
    expect(withDraftHabit(values, "gym", habitOptions(habits))).toEqual({
      ...values,
      title: "Academia",
      habitId: "gym",
      repeat: { type: "weekly", interval: 1, days: [1, 3] },
    });
    expect(withDraftHabit(values, "old", habitOptions(habits))).toBe(values);
    expect(withDraftHabit(values, null, habitOptions(habits))).toBe(values);
  });
});
