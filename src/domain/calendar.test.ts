import { describe, expect, it } from "vitest";
import type { CalendarEvent } from "../data/types";
import {
  DAY_MINUTES,
  eventInterval,
  eventProgress,
  eventsByDay,
  eventsInRange,
  initialScrollMinute,
  isDayVisible,
  layoutDayEvents,
  minuteOfDay,
  monthGrid,
  nowLinePosition,
  shiftPeriod,
  startOfWeek,
  visibleDays,
  weekDays,
} from "./calendar";
import { localDateTime } from "./events";

// Tests run in America/Sao_Paulo (UTC−3, no DST since 2019).

function event(
  id: string,
  date: string,
  start: string,
  end?: string,
  endDate = date,
): CalendarEvent {
  return {
    id,
    title: id,
    start: localDateTime(date, start),
    ...(end ? { end: localDateTime(endDate, end) } : {}),
    source: "local",
  };
}

function at(date: string, time: string): Date {
  return new Date(localDateTime(date, time));
}

describe("weeks", () => {
  it("starts on Monday by default", () => {
    // 2026-12-15 is a Tuesday.
    expect(startOfWeek("2026-12-15")).toBe("2026-12-14");
    expect(startOfWeek("2026-12-14")).toBe("2026-12-14");
    expect(startOfWeek("2026-12-20")).toBe("2026-12-14"); // Sunday closes the week
  });

  it("can start on Sunday", () => {
    expect(startOfWeek("2026-12-15", 0)).toBe("2026-12-13");
    expect(startOfWeek("2026-12-20", 0)).toBe("2026-12-20");
  });

  it("lists the 7 days, across months and years", () => {
    expect(weekDays("2026-12-31")).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
  });
});

describe("monthGrid", () => {
  it("builds full weeks with the filler days marked", () => {
    const grid = monthGrid("2026-12-15");
    // December 2026: Tue 1 to Thu 31 → 5 weeks, Mon 30 Nov to Sun 3 Jan.
    expect(grid).toHaveLength(5);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    expect(grid[0]?.[0]).toEqual({ date: "2026-11-30", inMonth: false });
    expect(grid[0]?.[1]).toEqual({ date: "2026-12-01", inMonth: true });
    expect(grid[4]?.[3]).toEqual({ date: "2026-12-31", inMonth: true });
    expect(grid[4]?.[6]).toEqual({ date: "2027-01-03", inMonth: false });
    expect(grid.flat().filter((cell) => cell.inMonth)).toHaveLength(31);
  });

  it("uses 4 weeks when the month fits, or 6 when asked", () => {
    // February 2027 starts on a Monday and has 28 days.
    expect(monthGrid("2027-02-10")).toHaveLength(4);
    const fixed = monthGrid("2027-02-10", { fixedWeeks: true });
    expect(fixed).toHaveLength(6);
    expect(fixed[5]?.[6]).toEqual({ date: "2027-03-14", inMonth: false });
  });

  it("uses 6 weeks when the month needs them", () => {
    // August 2026 starts on a Saturday and has 31 days.
    const grid = monthGrid("2026-08-01");
    expect(grid).toHaveLength(6);
    expect(grid[5]?.[0]).toEqual({ date: "2026-08-31", inMonth: true });
  });

  it("follows the week start", () => {
    expect(monthGrid("2026-12-15", { weekStartsOn: 0 })[0]?.[0]?.date).toBe("2026-11-29");
  });
});

describe("shiftPeriod", () => {
  it("moves by days and weeks", () => {
    expect(shiftPeriod("2026-12-31", "day", 1)).toBe("2027-01-01");
    expect(shiftPeriod("2026-12-15", "day", -1)).toBe("2026-12-14");
    expect(shiftPeriod("2026-12-29", "week", 1)).toBe("2027-01-05");
    expect(shiftPeriod("2026-12-15", "week", -2)).toBe("2026-12-01");
  });

  it("moves by months keeping the day, or going to the last day", () => {
    expect(shiftPeriod("2026-12-15", "month", 1)).toBe("2027-01-15");
    expect(shiftPeriod("2027-01-31", "month", 1)).toBe("2027-02-28");
    expect(shiftPeriod("2028-01-31", "month", 1)).toBe("2028-02-29");
    expect(shiftPeriod("2026-03-31", "month", -1)).toBe("2026-02-28");
    expect(shiftPeriod("2026-12-31", "month", -12)).toBe("2025-12-31");
  });
});

describe("visible period", () => {
  it("lists the days of each view", () => {
    expect(visibleDays("2026-12-15", "day")).toEqual(["2026-12-15"]);
    expect(visibleDays("2026-12-15", "week")).toEqual(weekDays("2026-12-15"));
    const month = visibleDays("2026-12-15", "month");
    expect(month).toHaveLength(35);
    expect(month[0]).toBe("2026-11-30");
  });

  it("says whether today is in the period shown", () => {
    expect(isDayVisible("2026-12-15", "2026-12-15", "day")).toBe(true);
    expect(isDayVisible("2026-12-15", "2026-12-16", "day")).toBe(false);
    expect(isDayVisible("2026-12-15", "2026-12-20", "week")).toBe(true);
    expect(isDayVisible("2026-12-15", "2026-12-21", "week")).toBe(false);
    expect(isDayVisible("2026-12-15", "2026-12-01", "month")).toBe(true);
    // A filler day of the grid is not "this month".
    expect(isDayVisible("2026-11-30", "2026-12-15", "month")).toBe(false);
  });
});

describe("eventInterval", () => {
  it("counts a missing or non-positive end as 30 minutes", () => {
    const start = Date.parse(localDateTime("2026-12-15", "10:00"));
    expect(eventInterval(event("a", "2026-12-15", "10:00"))).toEqual({
      startMs: start,
      endMs: start + 30 * 60_000,
      hasEnd: false,
    });
    expect(eventInterval(event("b", "2026-12-15", "10:00", "10:00")).hasEnd).toBe(false);
    expect(eventInterval(event("c", "2026-12-15", "10:00", "11:00")).hasEnd).toBe(true);
  });
});

describe("eventProgress", () => {
  const gym = event("gym", "2026-12-17", "09:30", "10:30");
  const at = (time: string) => new Date(localDateTime("2026-12-17", time));

  it("says how far in and how long is left while the event is happening", () => {
    expect(eventProgress(gym, at("10:15"))).toEqual({ fraction: 0.75, remainingMinutes: 15 });
    expect(eventProgress(gym, at("09:30"))).toEqual({ fraction: 0, remainingMinutes: 60 });
  });

  it("rounds the time left up, to at least one minute", () => {
    const now = new Date(Date.parse(localDateTime("2026-12-17", "10:29")) + 30_000);
    expect(eventProgress(gym, now)?.remainingMinutes).toBe(1);
  });

  it("is null before the start, from the end on, and for events without an end", () => {
    expect(eventProgress(gym, at("09:29"))).toBeNull();
    expect(eventProgress(gym, at("10:30"))).toBeNull();
    expect(eventProgress(event("call", "2026-12-17", "10:00"), at("10:15"))).toBeNull();
  });

  it("is null for an all-day event", () => {
    const allDay = { ...event("trip", "2026-12-17", "00:00"), allDay: true as const };
    expect(eventProgress(allDay, at("10:15"))).toBeNull();
  });
});

describe("eventsInRange", () => {
  it("keeps the events that touch the days, in real time order", () => {
    const late = event("late", "2026-12-15", "22:30"); // 01:30Z the next UTC day
    const early = event("early", "2026-12-15", "08:00", "09:00");
    const before = event("before", "2026-12-14", "23:00");
    const after = event("after", "2026-12-16", "00:00");
    expect(eventsInRange([late, after, early, before], "2026-12-15", "2026-12-15")).toEqual([
      early,
      late,
    ]);
    expect(
      eventsInRange([late, after, early, before], "2026-12-14", "2026-12-16").map((e) => e.id),
    ).toEqual(["before", "early", "late", "after"]);
  });

  it("includes an event that crosses midnight on both days", () => {
    const night = event("night", "2026-12-15", "22:00", "02:00", "2026-12-16");
    expect(eventsInRange([night], "2026-12-15", "2026-12-15")).toEqual([night]);
    expect(eventsInRange([night], "2026-12-16", "2026-12-16")).toEqual([night]);
    expect(eventsInRange([night], "2026-12-17", "2026-12-17")).toEqual([]);
  });

  it("does not spill an event that ends exactly at midnight, or one without end", () => {
    const toMidnight = event("toMidnight", "2026-12-15", "23:00", "00:00", "2026-12-16");
    const noEnd = event("noEnd", "2026-12-15", "23:50");
    expect(eventsInRange([toMidnight, noEnd], "2026-12-16", "2026-12-16")).toEqual([]);
  });

  it("puts the longer of two events with the same start first", () => {
    const short = event("short", "2026-12-15", "10:00", "10:30");
    const long = event("long", "2026-12-15", "10:00", "12:00");
    expect(eventsInRange([short, long], "2026-12-15", "2026-12-15")).toEqual([long, short]);
  });

  it("groups by day", () => {
    const night = event("night", "2026-12-15", "22:00", "02:00", "2026-12-16");
    const lunch = event("lunch", "2026-12-16", "12:00", "13:00");
    const map = eventsByDay([lunch, night], ["2026-12-15", "2026-12-16", "2026-12-17"]);
    expect(map.get("2026-12-15")).toEqual([night]);
    expect(map.get("2026-12-16")).toEqual([night, lunch]);
    expect(map.get("2026-12-17")).toEqual([]);
  });
});

describe("layoutDayEvents", () => {
  it("positions an event by its local time", () => {
    const [block] = layoutDayEvents([event("a", "2026-12-15", "09:15", "10:45")], "2026-12-15");
    expect(block).toMatchObject({
      id: "a",
      topMin: 555,
      heightMin: 90,
      lane: 0,
      lanes: 1,
      continuesBefore: false,
      continuesAfter: false,
      hasEnd: true,
      past: false,
      current: false,
    });
  });

  it("draws an event without end as 30 minutes, cut at midnight", () => {
    const blocks = layoutDayEvents(
      [event("noon", "2026-12-15", "12:00"), event("late", "2026-12-15", "23:50")],
      "2026-12-15",
    );
    expect(blocks.map((b) => [b.id, b.topMin, b.heightMin, b.hasEnd])).toEqual([
      ["noon", 720, 30, false],
      ["late", 1430, 10, false],
    ]);
    expect(layoutDayEvents([event("late", "2026-12-15", "23:50")], "2026-12-16")).toEqual([]);
  });

  it("keeps an event that ends at 23:59 on its day", () => {
    const [block] = layoutDayEvents([event("a", "2026-12-15", "22:00", "23:59")], "2026-12-15");
    expect(block).toMatchObject({ topMin: 1320, heightMin: 119, continuesAfter: false });
  });

  it("splits an event that crosses midnight between the two days", () => {
    const night = event("night", "2026-12-15", "22:00", "02:00", "2026-12-16");
    expect(layoutDayEvents([night], "2026-12-15")[0]).toMatchObject({
      topMin: 1320,
      heightMin: 120,
      continuesBefore: false,
      continuesAfter: true,
    });
    expect(layoutDayEvents([night], "2026-12-16")[0]).toMatchObject({
      topMin: 0,
      heightMin: 120,
      continuesBefore: true,
      continuesAfter: false,
    });
  });

  it("fills a whole middle day of an event longer than a day", () => {
    const trip = event("trip", "2026-12-14", "18:00", "09:00", "2026-12-16");
    expect(layoutDayEvents([trip], "2026-12-15")[0]).toMatchObject({
      topMin: 0,
      heightMin: DAY_MINUTES,
      continuesBefore: true,
      continuesAfter: true,
    });
  });

  it("puts overlapping events side by side, with the same columns in a group", () => {
    // a 09:00–11:00, b 09:30–10:00, c 10:00–10:30 (reuses b's column), d 12:00–13:00 alone.
    const blocks = layoutDayEvents(
      [
        event("d", "2026-12-15", "12:00", "13:00"),
        event("c", "2026-12-15", "10:00", "10:30"),
        event("b", "2026-12-15", "09:30", "10:00"),
        event("a", "2026-12-15", "09:00", "11:00"),
      ],
      "2026-12-15",
    );
    expect(blocks.map((b) => [b.id, b.lane, b.lanes])).toEqual([
      ["a", 0, 2],
      ["b", 1, 2],
      ["c", 1, 2],
      ["d", 0, 1],
    ]);
  });

  it("gives a chain of overlaps the widest column count", () => {
    // a 09–10 and b 09:30–10:30 overlap; c 10:00–11:00 overlaps b; e 09:45–10:15 overlaps all.
    const blocks = layoutDayEvents(
      [
        event("a", "2026-12-15", "09:00", "10:00"),
        event("b", "2026-12-15", "09:30", "10:30"),
        event("e", "2026-12-15", "09:45", "10:15"),
        event("c", "2026-12-15", "10:00", "11:00"),
      ],
      "2026-12-15",
    );
    expect(blocks.map((b) => [b.id, b.lane, b.lanes])).toEqual([
      ["a", 0, 3],
      ["b", 1, 3],
      ["e", 2, 3],
      ["c", 0, 3],
    ]);
  });

  it("does not treat events that only touch as overlapping", () => {
    const blocks = layoutDayEvents(
      [event("a", "2026-12-15", "09:00", "10:00"), event("b", "2026-12-15", "10:00", "11:00")],
      "2026-12-15",
    );
    expect(blocks.map((b) => [b.id, b.lane, b.lanes])).toEqual([
      ["a", 0, 1],
      ["b", 0, 1],
    ]);
  });

  it("makes short events collide by their drawn minimum height", () => {
    // 10:00–10:10 is drawn ~30 min tall, so 10:20 would be covered without a second column.
    const short = [
      event("a", "2026-12-15", "10:00", "10:10"),
      event("b", "2026-12-15", "10:20", "10:30"),
    ];
    expect(layoutDayEvents(short, "2026-12-15").map((b) => b.lanes)).toEqual([2, 2]);
    expect(
      layoutDayEvents(short, "2026-12-15", { minLayoutMinutes: 0 }).map((b) => b.lanes),
    ).toEqual([1, 1]);
  });

  it("marks past and current events against now", () => {
    const now = at("2026-12-15", "10:15");
    const blocks = layoutDayEvents(
      [
        event("past", "2026-12-15", "08:00", "09:00"),
        event("endsNow", "2026-12-15", "09:15", "10:15"),
        event("current", "2026-12-15", "10:00", "11:00"),
        event("noEnd", "2026-12-15", "10:00"),
        event("future", "2026-12-15", "12:00", "13:00"),
      ],
      "2026-12-15",
      { now },
    );
    const state = Object.fromEntries(blocks.map((b) => [b.id, [b.past, b.current]]));
    expect(state).toEqual({
      past: [true, false],
      endsNow: [true, false],
      current: [false, true],
      noEnd: [false, true],
      future: [false, false],
    });
  });

  it("uses the event's whole length for past and current across midnight", () => {
    const night = event("night", "2026-12-15", "22:00", "02:00", "2026-12-16");
    const [block] = layoutDayEvents([night], "2026-12-15", { now: at("2026-12-16", "01:00") });
    expect(block).toMatchObject({ past: false, current: true });
  });

  it("keeps a 1440-minute grid on an old DST day without midnight", () => {
    // 2018-11-04 in São Paulo: clocks jumped from 00:00 to 01:00.
    const blocks = layoutDayEvents(
      [
        event("morning", "2018-11-04", "08:00", "09:00"),
        event("night", "2018-11-04", "23:00", "01:00", "2018-11-05"),
      ],
      "2018-11-04",
    );
    expect(blocks.map((b) => [b.id, b.topMin, b.heightMin])).toEqual([
      ["morning", 480, 60],
      ["night", 1380, 60],
    ]);
  });
});

describe("now line", () => {
  it("is placed in today's column at the current minute", () => {
    const now = at("2026-12-15", "14:37");
    expect(minuteOfDay(now)).toBe(877);
    expect(nowLinePosition(now, weekDays("2026-12-15"))).toEqual({ dayIndex: 1, minute: 877 });
    expect(nowLinePosition(now, ["2026-12-15"])).toEqual({ dayIndex: 0, minute: 877 });
  });

  it("is absent when today is not shown", () => {
    expect(nowLinePosition(at("2026-12-15", "14:37"), weekDays("2026-12-22"))).toBeNull();
  });

  it("follows the local day late in the evening (UTC is already tomorrow)", () => {
    const now = at("2026-12-15", "22:30");
    expect(nowLinePosition(now, ["2026-12-15", "2026-12-16"])).toEqual({
      dayIndex: 0,
      minute: 1350,
    });
  });

  it("moves to the next column after midnight", () => {
    const days = weekDays("2026-12-15");
    expect(nowLinePosition(at("2026-12-15", "23:59"), days)?.dayIndex).toBe(1);
    expect(nowLinePosition(at("2026-12-16", "00:00"), days)).toEqual({ dayIndex: 2, minute: 0 });
  });
});

describe("initialScrollMinute", () => {
  const now = at("2026-12-15", "14:30");

  it("starts an hour before now on today, or at 07:00 on other days", () => {
    expect(initialScrollMinute("2026-12-15", [], now)).toBe(810);
    expect(initialScrollMinute("2026-12-15", [], at("2026-12-15", "00:20"))).toBe(0);
    expect(initialScrollMinute("2026-12-16", [], now)).toBe(420);
  });

  it("goes to the first event when it comes earlier", () => {
    const events = [event("early", "2026-12-16", "06:00", "06:30")];
    expect(initialScrollMinute("2026-12-16", events, now)).toBe(360);
    expect(initialScrollMinute("2026-12-15", [event("a", "2026-12-15", "09:00")], now)).toBe(540);
    expect(initialScrollMinute("2026-12-16", [event("b", "2026-12-16", "08:00")], now)).toBe(420);
  });
});
