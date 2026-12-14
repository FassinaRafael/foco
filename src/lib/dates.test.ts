import { describe, expect, it } from "vitest";
import { addDaysToKey, fromDateKey, toDateKey } from "./dates";

describe("toDateKey", () => {
  it("uses the local calendar day, not UTC", () => {
    // 23:30 local time must stay on the same day in any time zone.
    expect(toDateKey(new Date(2026, 11, 14, 23, 30))).toBe("2026-12-14");
    expect(toDateKey(new Date(2026, 0, 5, 0, 0))).toBe("2026-01-05");
  });
});

describe("fromDateKey", () => {
  it("round-trips with toDateKey", () => {
    expect(toDateKey(fromDateKey("2026-12-14"))).toBe("2026-12-14");
  });

  it("rejects malformed or impossible dates", () => {
    expect(() => fromDateKey("2026-2-1")).toThrow();
    expect(() => fromDateKey("2026-02-30")).toThrow();
  });
});

describe("addDaysToKey", () => {
  it("crosses month and year boundaries", () => {
    expect(addDaysToKey("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysToKey("2026-03-01", -1)).toBe("2026-02-28");
  });
});
