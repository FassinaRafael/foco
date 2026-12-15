import { describe, expect, it } from "vitest";
import { nextFullHour } from "./eventFormHelpers";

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
