import { describe, expect, it } from "vitest";
import { formatCalendarViewParam, parseCalendarDate, parseCalendarView } from "./calendarUrl";

describe("parseCalendarView", () => {
  it("reads the pt-BR view names", () => {
    expect(parseCalendarView("dia", "week")).toBe("day");
    expect(parseCalendarView("semana", "day")).toBe("week");
    expect(parseCalendarView("mes", "day")).toBe("month");
  });

  it("falls back for missing, unknown or inherited names", () => {
    expect(parseCalendarView(null, "week")).toBe("week");
    expect(parseCalendarView("ano", "week")).toBe("week");
    expect(parseCalendarView("toString", "week")).toBe("week");
    expect(parseCalendarView("constructor", "day")).toBe("day");
  });

  it("round-trips with formatCalendarViewParam", () => {
    for (const view of ["day", "week", "month"] as const) {
      expect(parseCalendarView(formatCalendarViewParam(view), "week")).toBe(view);
    }
  });
});

describe("parseCalendarDate", () => {
  it("keeps a valid date and falls back otherwise", () => {
    expect(parseCalendarDate("2026-12-16", "2026-12-14")).toBe("2026-12-16");
    expect(parseCalendarDate("2026-13-40", "2026-12-14")).toBe("2026-12-14");
    expect(parseCalendarDate(null, "2026-12-14")).toBe("2026-12-14");
  });
});
