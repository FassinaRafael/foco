import { describe, expect, it } from "vitest";
import { nextDueDate } from "./recurrence";

describe("nextDueDate", () => {
  it("adds the daily interval", () => {
    expect(nextDueDate({ type: "daily", interval: 1 }, "2026-12-14")).toBe("2026-12-15");
    expect(nextDueDate({ type: "daily", interval: 3 }, "2026-12-30")).toBe("2027-01-02");
  });

  it("goes to the next listed weekday", () => {
    const weekdays = { type: "weekly" as const, interval: 1, days: [1, 2, 3, 4, 5] };
    expect(nextDueDate(weekdays, "2026-12-14")).toBe("2026-12-15"); // Mon -> Tue
    expect(nextDueDate(weekdays, "2026-12-18")).toBe("2026-12-21"); // Fri -> Mon
  });

  it("skips weeks when the weekly interval is greater than one", () => {
    const everyOtherMonday = { type: "weekly" as const, interval: 2, days: [1] };
    expect(nextDueDate(everyOtherMonday, "2026-12-14")).toBe("2026-12-28");
  });

  it("repeats on the same weekday when no days are listed", () => {
    expect(nextDueDate({ type: "weekly", interval: 1, days: [] }, "2026-12-16")).toBe("2026-12-23");
  });

  it("keeps the day of month, clamping short months", () => {
    expect(nextDueDate({ type: "monthly", interval: 1 }, "2026-12-14")).toBe("2027-01-14");
    expect(nextDueDate({ type: "monthly", interval: 1 }, "2027-01-31")).toBe("2027-02-28");
  });

  it("treats an interval below one as one", () => {
    expect(nextDueDate({ type: "daily", interval: 0 }, "2026-12-14")).toBe("2026-12-15");
  });
});
