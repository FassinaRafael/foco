import { describe, expect, it } from "vitest";
import {
  formatNoteCardDate,
  formatDayNoteTitle,
  formatDaySummaryLine,
  formatOverdueLabel,
  formatOverdueCount,
  formatProjectTaskDue,
  formatTomorrowSummary,
  buildHabitTrail,
  buildHeatmapMonthLabels,
  buildHeatmapWeeks,
  formatBuildDate,
  formatCalendarDayColumn,
  formatCalendarDayTitle,
  formatCalendarMonthTitle,
  formatDurationMinutes,
  formatEventCount,
  formatEventDetailsDate,
  formatFocusClock,
  formatGreeting,
  formatHabitSchedule,
  formatRelativeCountdown,
  formatRelativeDue,
  formatRemaining,
  formatRepeatRule,
  formatTimezoneOffset,
  formatVaultSentAt,
  formatWeekdayDate,
} from "./formatters";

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

  it("includes the interval for weekly rules and handles all 7 days", () => {
    expect(formatRepeatRule({ type: "weekly", interval: 2, days: [1] })).toBe(
      "A cada 2 semanas: Seg",
    );
    expect(formatRepeatRule({ type: "weekly", interval: 2, days: [0, 1, 2, 3, 4, 5, 6] })).toBe(
      "Todos os dias, a cada 2 semanas",
    );
  });
});

describe("formatHabitSchedule", () => {
  it("sorts weekdays from Monday to Sunday and collapses 7 days", () => {
    expect(formatHabitSchedule({ type: "weekdays", days: [0, 5, 1] })).toBe("Seg, Sex, Dom");
    expect(formatHabitSchedule({ type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] })).toBe(
      "Todos os dias",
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

describe("formatGreeting", () => {
  it("returns Bom dia between 05:00 and 11:59", () => {
    expect(formatGreeting(new Date(2026, 11, 15, 5, 0))).toBe("Bom dia");
    expect(formatGreeting(new Date(2026, 11, 15, 11, 59))).toBe("Bom dia");
  });

  it("returns Boa tarde between 12:00 and 17:59", () => {
    expect(formatGreeting(new Date(2026, 11, 15, 12, 0))).toBe("Boa tarde");
    expect(formatGreeting(new Date(2026, 11, 15, 17, 59))).toBe("Boa tarde");
  });

  it("returns Boa noite outside morning and afternoon", () => {
    expect(formatGreeting(new Date(2026, 11, 15, 18, 0))).toBe("Boa noite");
    expect(formatGreeting(new Date(2026, 11, 15, 0, 30))).toBe("Boa noite");
    expect(formatGreeting(new Date(2026, 11, 15, 4, 59))).toBe("Boa noite");
  });
});

describe("formatDurationMinutes", () => {
  it("formats durations under 1h in minutes and >=1h in hours and minutes", () => {
    expect(formatDurationMinutes("2026-12-15T09:00:00", "2026-12-15T09:15:00")).toBe("15 min");
    expect(formatDurationMinutes("2026-12-15T09:00:00", "2026-12-15T10:40:00")).toBe("1 h 40");
    expect(formatDurationMinutes("2026-12-15T09:00:00", "2026-12-15T11:00:00")).toBe("2 h");
    expect(formatDurationMinutes("2026-12-15T10:00:00", "2026-12-15T09:50:00")).toBe("0 min");
  });
});

describe("formatRemaining", () => {
  it("says the time left in an event that is happening", () => {
    expect(formatRemaining(1)).toBe("falta 1 min");
    expect(formatRemaining(15)).toBe("faltam 15 min");
    expect(formatRemaining(60)).toBe("faltam 1 h");
    expect(formatRemaining(70)).toBe("faltam 1 h 10");
  });
});

describe("formatRelativeCountdown", () => {
  const now = new Date("2026-12-15T10:00:00");

  it("returns agora when target is past, current, or under one minute", () => {
    expect(formatRelativeCountdown("2026-12-15T09:45:00", now)).toBe("agora");
    expect(formatRelativeCountdown("2026-12-15T10:00:00", now)).toBe("agora");
    expect(formatRelativeCountdown("2026-12-15T10:00:45", now)).toBe("agora");
  });

  it("formats upcoming targets in minutes or hours+minutes", () => {
    expect(formatRelativeCountdown("2026-12-15T10:25:00", now)).toBe("em 25 min");
    expect(formatRelativeCountdown("2026-12-15T12:00:00", now)).toBe("em 2 h");
    expect(formatRelativeCountdown("2026-12-15T12:47:00", now)).toBe("em 2 h 47");
  });
});

describe("formatRelativeDue", () => {
  const todayIso = "2026-12-15";

  it("handles overdue, due today, 1-7 days ahead, and further dates", () => {
    expect(formatRelativeDue("2026-12-14", todayIso)).toBe("atrasado");
    expect(formatRelativeDue("2026-12-15", todayIso)).toBe("vence hoje");
    expect(formatRelativeDue("2026-12-16", todayIso)).toBe("em 1 dia");
    expect(formatRelativeDue("2026-12-19", todayIso)).toBe("em 4 dias");
    expect(formatRelativeDue("2026-12-22", todayIso)).toBe("em 7 dias");
    expect(formatRelativeDue("2026-12-23", todayIso)).toBe("23 dez");
  });
});

describe("buildHabitTrail", () => {
  it("builds a 7-day trail ending on todayIso filtered by habitId", () => {
    const logs = [
      { id: "1", habitId: "h1", date: "2026-12-08" },
      { id: "2", habitId: "h1", date: "2026-12-10" },
      { id: "3", habitId: "h2", date: "2026-12-11" },
      { id: "4", habitId: "h1", date: "2026-12-15" },
    ];

    const trail = buildHabitTrail(logs, "h1", "2026-12-15");
    expect(trail).toHaveLength(7);
    expect(trail[0]).toEqual({ key: "2026-12-09", done: false, isToday: false });
    expect(trail[1]).toEqual({ key: "2026-12-10", done: true, isToday: false });
    expect(trail[2]).toEqual({ key: "2026-12-11", done: false, isToday: false });
    expect(trail[6]).toEqual({ key: "2026-12-15", done: true, isToday: true });
  });
});

describe("buildHeatmapWeeks and buildHeatmapMonthLabels", () => {
  it("marks isToday and isFuture cells accurately", () => {
    const logs = [{ id: "1", habitId: "h1", date: "2026-12-15" }];
    const weeks = buildHeatmapWeeks(logs, "2026-12-15", 1, 12);

    expect(weeks).toHaveLength(12);
    const lastWeek = weeks[11]!;
    // Week starts on Monday 2026-12-14 -> Tuesday 2026-12-15 is index 1
    expect(lastWeek[0]).toMatchObject({ key: "2026-12-14", isToday: false, isFuture: false });
    expect(lastWeek[1]).toMatchObject({
      key: "2026-12-15",
      level: 3,
      ariaLabel: "15 dez: 1 concluído",
      isToday: true,
      isFuture: false,
    });
    expect(lastWeek[2]).toMatchObject({
      key: "2026-12-16",
      level: 0,
      ariaLabel: "16 dez: 0 concluídos",
      isToday: false,
      isFuture: true,
    });
  });

  it("extracts lowercase pt-BR month labels with 1-based colStart without adjacent collisions", () => {
    const weeks = buildHeatmapWeeks([], "2026-12-15", 1, 12);
    expect(buildHeatmapMonthLabels(weeks)).toEqual([
      { label: "out", colStart: 1 },
      { label: "nov", colStart: 5 },
      { label: "dez", colStart: 10 },
    ]);

    const weeksWithEarlySep = buildHeatmapWeeks([], "2026-12-13", 1, 12);
    expect(buildHeatmapMonthLabels(weeksWithEarlySep)).toEqual([
      { label: "out", colStart: 2 },
      { label: "nov", colStart: 6 },
      { label: "dez", colStart: 11 },
    ]);
  });
});

describe("formatFocusClock", () => {
  it("shows minutes and seconds, rounding up to the second", () => {
    expect(formatFocusClock(1_499_000)).toBe("24:59");
    expect(formatFocusClock(1_498_200)).toBe("24:59");
    expect(formatFocusClock(0)).toBe("00:00");
    expect(formatFocusClock(299_000)).toBe("04:59");
  });

  it("shows hours from 60 minutes on", () => {
    expect(formatFocusClock(3_600_000)).toBe("1:00:00");
  });
});

describe("calendar formatters", () => {
  it("formats day and month titles with separate year", () => {
    expect(formatCalendarDayTitle("2026-12-15")).toEqual({
      main: "Ter, 15 de dezembro",
      year: "2026",
    });
    expect(formatCalendarMonthTitle("2026-12-15")).toEqual({
      main: "Dezembro",
      year: "2026",
    });
  });

  it("formats day columns and event detail dates", () => {
    expect(formatCalendarDayColumn("2026-12-15")).toEqual({
      weekdayShort: "Ter",
      weekdayLetter: "T",
      dayNumber: "15",
      fullAriaLabel: "Terça, 15 de dezembro",
    });
    expect(formatEventDetailsDate("2026-12-16")).toBe("Qua, 16 dez 2026");
  });

  it("formats timezone offset using the Unicode minus sign", () => {
    const utcMinus3 = { getTimezoneOffset: () => 180 } as Date;
    const utcPlus530 = { getTimezoneOffset: () => -330 } as Date;
    const utcZero = { getTimezoneOffset: () => 0 } as Date;
    expect(formatTimezoneOffset(utcMinus3)).toBe("GMT\u22123");
    expect(formatTimezoneOffset(utcPlus530)).toBe("GMT+5:30");
    expect(formatTimezoneOffset(utcZero)).toBe("GMT");
  });
});

describe("formatNoteCardDate", () => {
  const today = "2026-12-14";
  it("shows the time for today and 'Ontem' for yesterday", () => {
    expect(formatNoteCardDate("2026-12-14T10:30:00-03:00", today)).toBe("Hoje, 10:30");
    expect(formatNoteCardDate("2026-12-14T00:10:00-03:00", today)).toBe("Hoje, 00:10");
    expect(formatNoteCardDate("2026-12-13T23:50:00-03:00", today)).toBe("Ontem");
  });

  it("shows the day, with the year only when it is another year", () => {
    expect(formatNoteCardDate("2026-12-02T09:00:00-03:00", today)).toBe("02 dez");
    expect(formatNoteCardDate("2025-12-14T09:00:00-03:00", today)).toBe("14 dez 2025");
  });

  it("uses the local day, not the UTC one", () => {
    // 22:30 in São Paulo is already the next day in UTC.
    expect(formatNoteCardDate("2026-12-13T22:30:00-03:00", today)).toBe("Ontem");
  });
});

describe("formatOverdueLabel", () => {
  it("says ontem for one day and counts days after that", () => {
    expect(formatOverdueLabel("2026-12-15", "2026-12-16")).toBe("ontem");
    expect(formatOverdueLabel("2026-12-13", "2026-12-16")).toBe("há 3 dias");
    expect(formatOverdueLabel("2026-11-25", "2026-12-16")).toBe("há 21 dias");
  });
});

describe("formatTomorrowSummary", () => {
  it("joins the non-zero counts with singular and plural", () => {
    expect(formatTomorrowSummary({ taskCount: 3, eventCount: 1, habitCount: 0 })).toBe(
      "3 tarefas · 1 evento",
    );
    expect(formatTomorrowSummary({ taskCount: 0, eventCount: 2, habitCount: 1 })).toBe(
      "2 eventos · 1 hábito",
    );
  });
});

describe("formatEventCount", () => {
  it("says none, one or many events in pt-BR", () => {
    expect(formatEventCount(0)).toBe("nenhum evento");
    expect(formatEventCount(1)).toBe("1 evento");
    expect(formatEventCount(4)).toBe("4 eventos");
  });
});

describe("formatProjectTaskDue", () => {
  const today = "2026-12-16";
  it("says hoje or amanhã, the short date after that, and adds the time", () => {
    expect(formatProjectTaskDue({ dueDate: today, done: false }, today)).toBe("hoje");
    expect(
      formatProjectTaskDue({ dueDate: "2026-12-17", dueTime: "14:00", done: false }, today),
    ).toBe("amanhã, 14:00");
    expect(formatProjectTaskDue({ dueDate: "2026-12-20", done: false }, today)).toBe("20 dez");
    expect(formatProjectTaskDue({ done: false }, today)).toBeUndefined();
  });

  it("shows only the time of an overdue open task, and the date of a done one", () => {
    expect(formatProjectTaskDue({ dueDate: "2026-12-10", done: false }, today)).toBeUndefined();
    expect(
      formatProjectTaskDue({ dueDate: "2026-12-10", dueTime: "09:00", done: false }, today),
    ).toBe("09:00");
    expect(formatProjectTaskDue({ dueDate: "2026-12-10", done: true }, today)).toBe("10 dez");
  });
});

describe("formatOverdueCount", () => {
  it("uses singular and plural", () => {
    expect(formatOverdueCount(1)).toBe("1 atrasada");
    expect(formatOverdueCount(3)).toBe("3 atrasadas");
  });
});

describe("formatDayNoteTitle", () => {
  it("writes the weekday and the date in full", () => {
    expect(formatDayNoteTitle("2026-12-18")).toBe("Sexta, 18 de dezembro");
    expect(formatDayNoteTitle("2026-12-19")).toBe("Sábado, 19 de dezembro");
    expect(formatDayNoteTitle("2027-01-03")).toBe("Domingo, 3 de janeiro");
  });
});

describe("formatDaySummaryLine", () => {
  it("joins tasks, habits and focus", () => {
    expect(formatDaySummaryLine({ tasksDone: 4, habitsDone: 2, focusMinutes: 80 })).toBe(
      "4 tarefas · 2 hábitos · 1 h 20 de foco",
    );
  });

  it("uses the singular and leaves out what is zero", () => {
    expect(formatDaySummaryLine({ tasksDone: 1, habitsDone: 0, focusMinutes: 0 })).toBe("1 tarefa");
    expect(formatDaySummaryLine({ tasksDone: 0, habitsDone: 1, focusMinutes: 25 })).toBe(
      "1 hábito · 25 min de foco",
    );
  });

  it("says so when nothing was done", () => {
    expect(formatDaySummaryLine({ tasksDone: 0, habitsDone: 0, focusMinutes: 0 })).toBe(
      "Nada concluído neste dia",
    );
  });
});

describe("formatVaultSentAt", () => {
  it("says today with the time, or the day", () => {
    expect(formatVaultSentAt("2026-12-19T17:32:00.000Z", "2026-12-19")).toBe("hoje, 14:32");
    expect(formatVaultSentAt("2026-12-18T17:32:00.000Z", "2026-12-19")).toBe("18 dez, 14:32");
  });
});
