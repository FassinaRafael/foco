import { describe, expect, it } from "vitest";
import type { CalendarEvent } from "../data/types";
import {
  blockToEventTimes,
  busySlots,
  overlappingSlot,
  defaultBlock,
  formatBlockLabel,
  formatMinuteOfDay,
  newBlockSelection,
  parseMinuteOfDay,
  setBlockEnd,
  setBlockStart,
  slotSelection,
  stepMinute,
  overlappingEvent,
  timedEventFields,
} from "./blocks";
import { localDateTime } from "./events";

const at = (time: string) => new Date(`2026-12-15T${time}:00-03:00`);

function event(id: string, start: string, end?: string): CalendarEvent {
  return {
    id,
    title: id,
    start: localDateTime("2026-12-15", start),
    ...(end ? { end: localDateTime("2026-12-15", end) } : {}),
    source: "local",
  };
}

describe("defaultBlock", () => {
  it("starts at the next quarter hour with 30 minutes", () => {
    expect(defaultBlock(at("10:30"))).toEqual({ startMin: 645, endMin: 675 });
    expect(defaultBlock(at("22:40"))).toEqual({ startMin: 1365, endMin: 1395 });
  });

  it("ends at midnight at the latest", () => {
    expect(defaultBlock(at("23:50")).endMin).toBe(1440);
    expect(defaultBlock(at("23:50")).startMin).toBeLessThan(1440);
  });
});

describe("setBlockStart", () => {
  it("keeps the duration when the start moves", () => {
    expect(setBlockStart({ startMin: 990, endMin: 1035 }, 1020)).toEqual({
      startMin: 1020,
      endMin: 1065,
    });
  });

  it("stays within the day, cutting the end at midnight", () => {
    expect(setBlockStart({ startMin: 30, endMin: 90 }, -15)).toEqual({ startMin: 0, endMin: 60 });
    expect(setBlockStart({ startMin: 1380, endMin: 1440 }, 1440)).toEqual({
      startMin: 1425,
      endMin: 1440,
    });
  });
});

describe("setBlockEnd", () => {
  it("keeps at least 15 minutes after the start", () => {
    expect(setBlockEnd({ startMin: 990, endMin: 1035 }, 960)).toEqual({
      startMin: 990,
      endMin: 1005,
    });
  });

  it("never runs past midnight, but has no other limit", () => {
    expect(setBlockEnd({ startMin: 600, endMin: 630 }, 1500).endMin).toBe(1440);
    expect(setBlockEnd({ startMin: 600, endMin: 630 }, 1200).endMin).toBe(1200);
  });
});

describe("stepMinute", () => {
  it("moves to the next or previous quarter hour", () => {
    expect(stepMinute(600, 1)).toBe(615);
    expect(stepMinute(600, -1)).toBe(585);
    expect(stepMinute(607, 1)).toBe(615);
    expect(stepMinute(607, -1)).toBe(600);
  });
});

describe("parseMinuteOfDay", () => {
  it("reads a time of day and rejects anything else", () => {
    expect(parseMinuteOfDay("16:30")).toBe(990);
    expect(parseMinuteOfDay("00:00")).toBe(0);
    expect(parseMinuteOfDay("")).toBeNull();
    expect(parseMinuteOfDay("24:10")).toBeNull();
  });
});

describe("overlappingEvent", () => {
  const block = { startMin: 990, endMin: 1035 };

  it("finds an event that starts inside the block", () => {
    expect(overlappingEvent(block, [event("a", "17:00", "18:00")])?.id).toBe("a");
  });

  it("ignores an event that ends exactly when the block starts", () => {
    expect(overlappingEvent(block, [event("b", "16:00", "16:30")])).toBeUndefined();
  });

  it("treats an event without end as an instant", () => {
    expect(overlappingEvent(block, [event("c", "16:45")])?.id).toBe("c");
    expect(overlappingEvent(block, [event("d", "17:15")])).toBeUndefined();
  });
});

describe("blockToEventTimes", () => {
  it("turns minutes into stored timestamps", () => {
    expect(blockToEventTimes("2026-12-15", { startMin: 990, endMin: 1035 })).toEqual({
      start: localDateTime("2026-12-15", "16:30"),
      end: localDateTime("2026-12-15", "17:15"),
    });
  });

  it("stores 24:00 as 23:59 of the same day, so the event stays editable", () => {
    expect(blockToEventTimes("2026-12-15", { startMin: 1410, endMin: 1440 }).end).toBe(
      localDateTime("2026-12-15", "23:59"),
    );
  });
});

describe("timedEventFields", () => {
  const block = { startMin: 990, endMin: 1035 };

  it("keeps start and end, drops the end, or saves the whole day", () => {
    expect(timedEventFields("2026-12-15", block, "range")).toEqual({
      start: localDateTime("2026-12-15", "16:30"),
      end: localDateTime("2026-12-15", "17:15"),
    });
    expect(timedEventFields("2026-12-15", block, "start")).toEqual({
      start: localDateTime("2026-12-15", "16:30"),
    });
    expect(timedEventFields("2026-12-15", block, "allDay")).toEqual({
      start: localDateTime("2026-12-15", "00:00"),
      allDay: true,
    });
  });
});

describe("formatMinuteOfDay", () => {
  it("formats as HH:mm", () => {
    expect(formatMinuteOfDay(990)).toBe("16:30");
    expect(formatMinuteOfDay(65)).toBe("01:05");
    expect(formatMinuteOfDay(1440)).toBe("24:00");
  });
});

describe("formatBlockLabel", () => {
  it("joins the time range and the duration", () => {
    expect(formatBlockLabel({ startMin: 990, endMin: 1035 })).toBe("16:30–17:15 · 45 min");
    expect(formatBlockLabel({ startMin: 600, endMin: 660 })).toBe("10:00–11:00 · 1 h");
    expect(formatBlockLabel({ startMin: 600, endMin: 675 })).toBe("10:00–11:15 · 1 h 15");
  });
});

describe("busySlots", () => {
  it("leaves out all-day events, so they never clash with a block", () => {
    const allDay: CalendarEvent = { ...event("p", "00:00"), allDay: true };
    expect(busySlots([allDay])).toEqual([]);
  });

  it("maps events to minute ranges and checks overlap on them", () => {
    const slots = busySlots([event("a", "17:00", "18:00"), event("c", "16:45")]);
    expect(slots).toEqual([
      { id: "a", title: "a", range: { startMin: 1020, endMin: 1080 } },
      { id: "c", title: "c", range: { startMin: 1005, endMin: 1005 } },
    ]);
    expect(overlappingSlot({ startMin: 990, endMin: 1010 }, slots)?.id).toBe("c");
    expect(overlappingSlot({ startMin: 1080, endMin: 1095 }, slots)).toBeUndefined();
  });
});

describe("slotSelection", () => {
  it("snaps to the quarter hour", () => {
    expect(slotSelection(607)).toEqual({ startMin: 600, endMin: 630 });
  });

  it("keeps the block inside the day", () => {
    expect(slotSelection(10)).toEqual({ startMin: 0, endMin: 30 });
    expect(slotSelection(1435)).toEqual({ startMin: 1410, endMin: 1440 });
  });
});

describe("newBlockSelection", () => {
  it("starts after now on today", () => {
    expect(newBlockSelection("2026-12-15", "2026-12-15", at("14:20"))).toEqual({
      startMin: 870,
      endMin: 900,
    });
  });

  it("starts at 09:00 on any other day, whatever the time now", () => {
    const expected = { startMin: 540, endMin: 570 };
    expect(newBlockSelection("2026-12-18", "2026-12-15", at("22:40"))).toEqual(expected);
    expect(newBlockSelection("2026-12-10", "2026-12-15", at("06:05"))).toEqual(expected);
  });
});
