import { describe, expect, it } from "vitest";
import type { CalendarEvent } from "../data/types";
import {
  blockToEventTimes,
  busySlots,
  overlappingSlot,
  canShiftWindow,
  defaultBlock,
  formatBlockLabel,
  formatMinuteOfDay,
  initialWindow,
  moveBlock,
  newBlockSelection,
  slotSelection,
  overlappingEvent,
  resizeBlock,
  shiftWindow,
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

describe("window", () => {
  it("starts at the previous full hour and spans 4 hours", () => {
    expect(initialWindow(at("14:10"))).toEqual({ startMin: 840, endMin: 1080 });
  });

  it("never runs past midnight late in the day", () => {
    const window = initialWindow(at("22:40"));
    expect(window).toEqual({ startMin: 1200, endMin: 1440 });
    expect(canShiftWindow(window, 2)).toBe(false);
    expect(canShiftWindow(window, -2)).toBe(true);
  });

  it("shifts by hours within the day", () => {
    expect(shiftWindow({ startMin: 840, endMin: 1080 }, 2)).toEqual({
      startMin: 960,
      endMin: 1200,
    });
    expect(shiftWindow({ startMin: 60, endMin: 300 }, -2)).toEqual({ startMin: 0, endMin: 240 });
    expect(canShiftWindow({ startMin: 0, endMin: 240 }, -2)).toBe(false);
  });
});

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

describe("moveBlock", () => {
  const bounds = { startMin: 840, endMin: 1080 };

  it("moves by whole steps keeping the duration", () => {
    expect(moveBlock({ startMin: 990, endMin: 1035 }, 22, bounds)).toEqual({
      startMin: 1005,
      endMin: 1050,
    });
  });

  it("stops at the bounds", () => {
    expect(moveBlock({ startMin: 990, endMin: 1035 }, 120, bounds)).toEqual({
      startMin: 1035,
      endMin: 1080,
    });
    expect(moveBlock({ startMin: 850, endMin: 880 }, -30, bounds)).toEqual({
      startMin: 840,
      endMin: 870,
    });
  });
});

describe("resizeBlock", () => {
  const bounds = { startMin: 840, endMin: 1080 };

  it("keeps at least 15 minutes when shrinking the end", () => {
    expect(resizeBlock({ startMin: 990, endMin: 1035 }, "end", -40, bounds)).toEqual({
      startMin: 990,
      endMin: 1005,
    });
  });

  it("never moves the start past the end minus 15", () => {
    expect(resizeBlock({ startMin: 990, endMin: 1035 }, "start", 60, bounds)).toEqual({
      startMin: 1020,
      endMin: 1035,
    });
  });

  it("caps the duration at 4 hours and at the bounds", () => {
    const day = { startMin: 0, endMin: 1440 };
    expect(resizeBlock({ startMin: 600, endMin: 630 }, "end", 600, day).endMin).toBe(840);
    expect(resizeBlock({ startMin: 990, endMin: 1035 }, "end", 120, bounds).endMin).toBe(1080);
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
  it("snaps to the quarter hour and opens the window an hour earlier", () => {
    expect(slotSelection(607)).toEqual({
      block: { startMin: 600, endMin: 630 },
      window: { startMin: 540, endMin: 780 },
    });
  });

  it("keeps the block and window inside the day", () => {
    expect(slotSelection(10)).toEqual({
      block: { startMin: 0, endMin: 30 },
      window: { startMin: 0, endMin: 240 },
    });
    expect(slotSelection(1435)).toEqual({
      block: { startMin: 1410, endMin: 1440 },
      window: { startMin: 1200, endMin: 1440 },
    });
  });
});

describe("newBlockSelection", () => {
  it("starts after now on today", () => {
    expect(newBlockSelection("2026-12-15", "2026-12-15", at("14:20"))).toEqual({
      block: { startMin: 870, endMin: 900 },
      window: { startMin: 840, endMin: 1080 },
    });
  });

  it("starts at 09:00 on any other day, whatever the time now", () => {
    const expected = {
      block: { startMin: 540, endMin: 570 },
      window: { startMin: 480, endMin: 720 },
    };
    expect(newBlockSelection("2026-12-18", "2026-12-15", at("22:40"))).toEqual(expected);
    expect(newBlockSelection("2026-12-10", "2026-12-15", at("06:05"))).toEqual(expected);
  });
});
