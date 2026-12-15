import { describe, expect, it } from "vitest";
import { formatBuildDate, formatRepeatRule, formatWeekdayDate } from "./formatters";

describe("formatRepeatRule", () => {
  it("describes no repetition and daily/monthly intervals", () => {
    expect(formatRepeatRule(undefined)).toBe("Não");
    expect(formatRepeatRule({ type: "daily", interval: 1 })).toBe("Todo dia");
    expect(formatRepeatRule({ type: "daily", interval: 3 })).toBe("A cada 3 dias");
    expect(formatRepeatRule({ type: "monthly", interval: 1 })).toBe("Todo mês");
    expect(formatRepeatRule({ type: "monthly", interval: 2 })).toBe("A cada 2 meses");
  });

  it("lists weekly days in order and names the weekday shortcut", () => {
    expect(formatRepeatRule({ type: "weekly", interval: 1, days: [5, 1, 3] })).toBe(
      "Seg, Qua, Sex",
    );
    expect(formatRepeatRule({ type: "weekly", interval: 1, days: [1, 2, 3, 4, 5] })).toBe(
      "Seg–Sex",
    );
  });

  it("includes the interval for weekly rules", () => {
    expect(formatRepeatRule({ type: "weekly", interval: 2, days: [1] })).toBe(
      "A cada 2 semanas: Seg",
    );
  });
});

describe("formatWeekdayDate", () => {
  it("shows a short weekday and date", () => {
    expect(formatWeekdayDate("2026-12-16")).toBe("Qua, 16 dez");
  });
});

describe("formatBuildDate", () => {
  it("shows the local date and time of a UTC timestamp", () => {
    expect(formatBuildDate("2026-12-15T01:10:00.000Z")).toBe("14 dez, 22:10");
  });
});
