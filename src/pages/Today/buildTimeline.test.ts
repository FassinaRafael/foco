import { describe, expect, it } from "vitest";
import { mockEvents } from "../../mocks/data";
import { buildTodayTimeline } from "./buildTimeline";

const now = new Date("2026-12-14T10:30:00-03:00");

describe("buildTodayTimeline", () => {
  it("inserts the now line before the first future event", () => {
    const items = buildTodayTimeline(mockEvents, now);
    expect(items.map((item) => item.id)).toEqual([
      "event-daily",
      "now-line",
      "event-aula-compiladores",
      "event-review",
    ]);
  });

  it("puts the now line last when every event is past", () => {
    const items = buildTodayTimeline(mockEvents, new Date("2026-12-14T20:00:00-03:00"));
    expect(items.at(-1)).toEqual({ kind: "now", id: "now-line", timeLabel: "20:00" });
    expect(items).toHaveLength(4);
  });

  it("gives the countdown only to the first future event", () => {
    const items = buildTodayTimeline(mockEvents, now);
    const countdowns = items.map((item) =>
      item.kind === "event" ? item.countdownLabel : undefined,
    );
    expect(countdowns[2]).toBeDefined();
    expect(countdowns[3]).toBeUndefined();
    expect(countdowns[0]).toBeUndefined();
  });

  it("returns [] with no events", () => {
    expect(buildTodayTimeline([], now)).toEqual([]);
  });
});
