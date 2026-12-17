import { describe, expect, it } from "vitest";
import {
  eventDraftSearch,
  nextFullHour,
  parseEventDraft,
  repeatFromForm,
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
