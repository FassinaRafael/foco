import { describe, expect, it } from "vitest";
import {
  formatActiveProjectsSubtitle,
  formatDailyFocusHeadline,
  formatDailyFocusSubline,
  formatTimelineAxisDay,
  formatTimelineRowAriaLabel,
  formatTodayChipLabel,
  formatUndatedProjectsLabel,
  formatWeekAverage,
  formatWeekDayAriaLabel,
  formatWeekRange,
  formatWeekdayShortPt,
} from "./dashboardFormat";
import { weekDays } from "./calendar";

describe("formatWeekRange", () => {
  it("formats same-month ranges cleanly with en-dash and single-digit start", () => {
    expect(formatWeekRange(weekDays("2026-12-17"))).toBe("14\u201320 dez");
    expect(formatWeekRange(["2026-12-01", "2026-12-07"])).toBe("1\u20137 dez");
  });

  it("includes both months when the week crosses month boundaries", () => {
    expect(formatWeekRange(weekDays("2026-12-02"))).toBe("30 nov\u20136 dez");
    expect(formatWeekRange(weekDays("2026-12-30"))).toBe("28 dez\u20133 jan");
  });

  it("returns empty string for empty input", () => {
    expect(formatWeekRange([])).toBe("");
  });
});

describe("formatWeekAverage", () => {
  it("returns null when average is null and formats percentage otherwise", () => {
    expect(formatWeekAverage(null)).toBeNull();
    expect(formatWeekAverage(64)).toBe("Média 64% por dia");
    expect(formatWeekAverage(0)).toBe("Média 0% por dia");
  });
});

describe("formatWeekDayAriaLabel", () => {
  it("formats past/today, future, and empty days with proper singular/plural", () => {
    expect(
      formatWeekDayAriaLabel({
        day: "2026-12-15",
        done: 3,
        total: 5,
        percent: 60,
        taskDone: 2,
        taskTotal: 3,
        habitDone: 1,
        habitTotal: 2,
        kind: "past",
        completedTasks: 2,
      }),
    ).toBe("Terça, 15 dez: 3 de 5 feitos, 60%");

    expect(
      formatWeekDayAriaLabel({
        day: "2026-12-16",
        done: 1,
        total: 1,
        percent: 100,
        taskDone: 1,
        taskTotal: 1,
        habitDone: 0,
        habitTotal: 0,
        kind: "today",
        completedTasks: 1,
      }),
    ).toBe("Quarta, 16 dez: 1 de 1 feito, 100%");

    expect(
      formatWeekDayAriaLabel({
        day: "2026-12-18",
        done: 0,
        total: 3,
        percent: 0,
        taskDone: 0,
        taskTotal: 3,
        habitDone: 0,
        habitTotal: 0,
        kind: "future",
        completedTasks: 0,
      }),
    ).toBe("Sexta, 18 dez: 3 planejados");

    expect(
      formatWeekDayAriaLabel({
        day: "2026-12-19",
        done: 0,
        total: 0,
        percent: 0,
        taskDone: 0,
        taskTotal: 0,
        habitDone: 0,
        habitTotal: 0,
        kind: "future",
        completedTasks: 0,
      }),
    ).toBe("Sábado, 19 dez: nada planejado");
  });
});

describe("daily focus text formatters", () => {
  it("handles empty, single, multiple and completed day headlines", () => {
    expect(formatDailyFocusHeadline({ done: 0, total: 0 })).toBe("Dia livre por enquanto");
    expect(formatDailyFocusHeadline({ done: 3, total: 3 })).toBe("Tudo feito por hoje");
    expect(formatDailyFocusHeadline({ done: 0, total: 1 })).toBe("1 item hoje");
    expect(formatDailyFocusHeadline({ done: 2, total: 5 })).toBe("Você tem 5 itens hoje");
  });

  it("handles daily focus sublines cleanly", () => {
    expect(formatDailyFocusSubline({ done: 0, total: 0, remaining: 0 })).toBeNull();
    expect(formatDailyFocusSubline({ done: 1, total: 1, remaining: 0 })).toBe(
      "1 feito · nenhum pendente",
    );
    expect(formatDailyFocusSubline({ done: 2, total: 3, remaining: 1 })).toBe("2 feitos · falta 1");
    expect(formatDailyFocusSubline({ done: 2, total: 5, remaining: 3 })).toBe(
      "2 feitos · faltam 3",
    );
  });
});

describe("project and timeline formatters", () => {
  it("formats active project counts and undated footer labels", () => {
    expect(formatActiveProjectsSubtitle(0)).toBe("Nenhum projeto ativo");
    expect(formatActiveProjectsSubtitle(1)).toBe("1 projeto ativo");
    expect(formatActiveProjectsSubtitle(3)).toBe("3 projetos ativos");

    expect(formatUndatedProjectsLabel(1)).toBe("Sem prazo: 1 projeto");
    expect(formatUndatedProjectsLabel(2)).toBe("Sem prazo: 2 projetos");
    expect(formatTodayChipLabel(3)).toBe("3 hoje");
  });

  it("formats timeline aria labels across statuses and helper axis labels", () => {
    expect(
      formatTimelineRowAriaLabel({
        name: "Monografia",
        percent: 65,
        dueDate: "2026-12-20",
        status: "active",
      }),
    ).toBe("Monografia, 65%, prazo 20 dez");

    expect(
      formatTimelineRowAriaLabel({
        name: "Site",
        percent: 100,
        dueDate: "2026-12-19",
        status: "done",
      }),
    ).toBe("Site, 100%, entregue, prazo 19 dez");

    expect(
      formatTimelineRowAriaLabel({
        name: "TCC",
        percent: 70,
        dueDate: "2026-12-15",
        status: "overdue",
      }),
    ).toBe("TCC, 70%, atrasado, prazo 15 dez");

    expect(formatTimelineAxisDay("2026-12-05")).toBe("5");
    expect(formatTimelineAxisDay("2026-12-17")).toBe("17");
    expect(formatWeekdayShortPt("2026-12-14")).toBe("Seg");
    expect(formatWeekdayShortPt("2026-12-20")).toBe("Dom");
  });
});
