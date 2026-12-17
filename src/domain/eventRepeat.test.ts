import { describe, expect, it } from "vitest";
import type { CalendarEvent } from "../data/types";
import { eventsInRange, layoutDayEvents } from "./calendar";
import {
  eventsOnDay,
  expandEvents,
  findOccurrence,
  localDateTime,
  localParts,
  occursOn,
  seriesIdOf,
  upcomingEvents,
} from "./events";

// 2026-12-14 is a Monday.
function event(patch: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: "aula",
    title: "Aula de Compiladores",
    start: localDateTime("2026-12-14", "19:00"),
    end: localDateTime("2026-12-14", "20:40"),
    source: "local",
    ...patch,
  };
}

const weekly = { type: "weekly" as const, interval: 1, days: [1, 3] }; // seg, qua

describe("occursOn", () => {
  it("daily every N days from the start", () => {
    const rule = { type: "daily" as const, interval: 2 };
    expect(occursOn(rule, "2026-12-14", "2026-12-14")).toBe(true);
    expect(occursOn(rule, "2026-12-14", "2026-12-15")).toBe(false);
    expect(occursOn(rule, "2026-12-14", "2026-12-16")).toBe(true);
    expect(occursOn(rule, "2026-12-14", "2026-12-12")).toBe(false);
  });

  it("weekly on the listed weekdays, every N weeks from the start's week", () => {
    expect(occursOn(weekly, "2026-12-14", "2026-12-16")).toBe(true);
    expect(occursOn(weekly, "2026-12-14", "2026-12-15")).toBe(false);
    const everyOther = { ...weekly, interval: 2 };
    expect(occursOn(everyOther, "2026-12-14", "2026-12-21")).toBe(false);
    expect(occursOn(everyOther, "2026-12-14", "2026-12-28")).toBe(true);
    // A start on Wednesday leaves out the Monday before it.
    expect(occursOn(weekly, "2026-12-16", "2026-12-14")).toBe(false);
  });

  it("monthly on the same day, or the last day of a shorter month", () => {
    const rule = { type: "monthly" as const, interval: 1 };
    expect(occursOn(rule, "2027-01-31", "2027-02-28")).toBe(true);
    expect(occursOn(rule, "2027-01-31", "2027-03-31")).toBe(true);
    expect(occursOn(rule, "2027-01-31", "2027-03-28")).toBe(false);
    expect(occursOn({ ...rule, interval: 2 }, "2027-01-15", "2027-02-15")).toBe(false);
  });
});

describe("expandEvents", () => {
  it("gives each day its own id and the series id, at the same local time", () => {
    const days = expandEvents([event({ repeat: weekly })], "2026-12-14", "2026-12-20");
    expect(days.map((day) => day.id)).toEqual(["aula~2026-12-14", "aula~2026-12-16"]);
    const wednesday = days[1]!;
    expect(wednesday.seriesId).toBe("aula");
    expect(localParts(wednesday.start)).toEqual({ date: "2026-12-16", time: "19:00" });
    expect(localParts(wednesday.end!)).toEqual({ date: "2026-12-16", time: "20:40" });
    expect(seriesIdOf(wednesday)).toBe("aula");
  });

  it("stops at repeatUntil and leaves out skipped days", () => {
    const series = event({
      repeat: weekly,
      repeatUntil: "2026-12-21",
      skipDates: ["2026-12-16"],
    });
    const days = expandEvents([series], "2026-12-14", "2027-01-31");
    expect(days.map((day) => localParts(day.start).date)).toEqual(["2026-12-14", "2026-12-21"]);
  });

  it("keeps events that don't repeat as they are", () => {
    const single = event();
    expect(expandEvents([single], "2027-01-01", "2027-01-07")).toEqual([single]);
  });

  it("keeps all-day occurrences all day", () => {
    const series = event({
      start: localDateTime("2026-12-14", "00:00"),
      end: undefined,
      allDay: true,
      repeat: { type: "daily", interval: 1 },
    });
    delete series.end;
    const [day] = expandEvents([series], "2026-12-20", "2026-12-20").filter(
      (item) => localParts(item.start).date === "2026-12-20",
    );
    expect(day).toMatchObject({ allDay: true, start: localDateTime("2026-12-20", "00:00") });
    expect(day).not.toHaveProperty("end");
  });
});

describe("readers see the days of a repeating event", () => {
  const series = event({ repeat: weekly });

  it("eventsOnDay, upcomingEvents and eventsInRange", () => {
    expect(eventsOnDay([series], "2027-03-03").map((day) => day.id)).toEqual(["aula~2027-03-03"]);
    expect(eventsOnDay([series], "2027-03-02")).toEqual([]);
    expect(upcomingEvents([series], "2026-12-20", 7).map((day) => day.id)).toEqual([
      "aula~2026-12-21",
      "aula~2026-12-23",
    ]);
    expect(eventsInRange([series], "2026-12-21", "2026-12-27")).toHaveLength(2);
  });

  it("layoutDayEvents", () => {
    const [block] = layoutDayEvents([series], "2027-01-04");
    expect(block).toMatchObject({ id: "aula~2027-01-04", topMin: 19 * 60, heightMin: 100 });
  });
});

describe("findOccurrence", () => {
  const series = event({ repeat: weekly, skipDates: ["2026-12-21"] });

  it("rebuilds a day of the series from its id", () => {
    expect(findOccurrence([series], "aula~2026-12-23")).toMatchObject({
      id: "aula~2026-12-23",
      seriesId: "aula",
    });
  });

  it("gives nothing for a skipped day or a day off the rule", () => {
    expect(findOccurrence([series], "aula~2026-12-21")).toBeUndefined();
    expect(findOccurrence([series], "aula~2026-12-22")).toBeUndefined();
  });

  it("finds events that don't repeat by their id", () => {
    const single = event({ id: "dentista" });
    expect(findOccurrence([single], "dentista")).toBe(single);
  });
});
