import { describe, expect, it } from "vitest";
import type { CalendarEvent } from "../data/types";
import {
  buildEventTimes,
  eventsOnDay,
  localDateTime,
  localParts,
  shiftEventDays,
  upcomingEvents,
} from "./events";

// Tests run in America/Sao_Paulo (UTC−3).

function event(id: string, start: string): CalendarEvent {
  return { id, title: id, start, source: "local" };
}

describe("local date and time", () => {
  it("round-trips a local evening time without shifting the day", () => {
    const iso = localDateTime("2026-12-14", "22:30");
    expect(iso).toBe("2026-12-15T01:30:00.000Z");
    expect(localParts(iso)).toEqual({ date: "2026-12-14", time: "22:30" });
  });

  it("rejects malformed times", () => {
    expect(() => localDateTime("2026-12-14", "25:00")).toThrow();
  });
});

describe("buildEventTimes", () => {
  it("builds start and optional end", () => {
    expect(buildEventTimes({ date: "2026-12-14", startTime: "09:00" })).toEqual({
      ok: true,
      start: "2026-12-14T12:00:00.000Z",
    });
    expect(buildEventTimes({ date: "2026-12-14", startTime: "09:00", endTime: "10:15" })).toEqual({
      ok: true,
      start: "2026-12-14T12:00:00.000Z",
      end: "2026-12-14T13:15:00.000Z",
    });
  });

  it("refuses an end at or before the start, and invalid fields", () => {
    expect(buildEventTimes({ date: "2026-12-14", startTime: "09:00", endTime: "09:00" })).toEqual({
      ok: false,
      error: "endBeforeStart",
    });
    expect(buildEventTimes({ date: "2026-12-14", startTime: "" })).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(buildEventTimes({ date: "", startTime: "09:00" })).toEqual({
      ok: false,
      error: "invalid",
    });
  });
});

describe("eventsOnDay and upcomingEvents", () => {
  const events = [
    event("late-today", "2026-12-15T01:30:00.000Z"), // 14th 22:30 local
    event("morning-today", "2026-12-14T12:00:00.000Z"), // 14th 09:00 local
    event("offset-format", "2026-12-14T10:00:00-03:00"), // 14th 10:00 local
    event("tomorrow", "2026-12-15T12:00:00.000Z"),
    event("in-a-week", "2026-12-21T12:00:00.000Z"),
    event("too-far", "2026-12-22T12:00:00.000Z"),
    event("yesterday", "2026-12-13T12:00:00.000Z"),
  ];

  it("lists a local day's events by start time, whatever the stored offset", () => {
    expect(eventsOnDay(events, "2026-12-14").map((e) => e.id)).toEqual([
      "morning-today",
      "offset-format",
      "late-today",
    ]);
  });

  it("lists the next days' events, excluding today and past the window", () => {
    expect(upcomingEvents(events, "2026-12-14", 7).map((e) => e.id)).toEqual([
      "tomorrow",
      "in-a-week",
    ]);
  });
});

describe("shiftEventDays", () => {
  it("moves start and end by whole days, keeping the local times", () => {
    const event = {
      start: localDateTime("2026-12-16", "14:00"),
      end: localDateTime("2026-12-16", "15:30"),
    };
    expect(shiftEventDays(event, 1)).toEqual({
      start: localDateTime("2026-12-17", "14:00"),
      end: localDateTime("2026-12-17", "15:30"),
    });
    expect(shiftEventDays(event, 7)).toEqual({
      start: localDateTime("2026-12-23", "14:00"),
      end: localDateTime("2026-12-23", "15:30"),
    });
  });

  it("crosses into the next year and keeps an event without end without one", () => {
    expect(shiftEventDays({ start: localDateTime("2026-12-31", "23:30") }, 1)).toEqual({
      start: localDateTime("2027-01-01", "23:30"),
    });
  });

  it("keeps an end on the next day on the next day", () => {
    const shifted = shiftEventDays(
      { start: localDateTime("2026-12-16", "23:00"), end: localDateTime("2026-12-17", "01:00") },
      7,
    );
    expect(localParts(shifted.start)).toEqual({ date: "2026-12-23", time: "23:00" });
    expect(localParts(shifted.end!)).toEqual({ date: "2026-12-24", time: "01:00" });
  });
});
