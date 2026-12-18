import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MonthCalendar, type MonthCalendarDay, type MonthCalendarProps } from "./MonthCalendar";

function day(n: number, status: MonthCalendarDay["status"]): MonthCalendarDay {
  return {
    day: n,
    date: `2026-12-${String(n).padStart(2, "0")}`,
    status,
    isToday: false,
    label: `${n} de dezembro`,
  };
}

function props(overrides: Partial<MonthCalendarProps> = {}): MonthCalendarProps {
  return {
    monthLabel: "Dezembro de 2026",
    leadingEmptyDays: 0,
    days: [day(1, "open"), day(2, "missed")],
    onToggleDay: vi.fn(),
    onPrevMonth: vi.fn(),
    onNextMonth: vi.fn(),
    ...overrides,
  };
}

describe("MonthCalendar motion", () => {
  it("brings the next month in from the right and the last one from the left", async () => {
    const { rerender, container } = render(<MonthCalendar {...props()} />);
    expect(container.querySelector("[data-month-days]")?.className).not.toMatch(/animate-slide/);

    await userEvent.click(screen.getByRole("button", { name: "Próximo mês" }));
    rerender(<MonthCalendar {...props({ monthLabel: "Janeiro de 2027" })} />);
    expect(container.querySelector("[data-month-days]")).toHaveClass("animate-slide-from-right");

    await userEvent.click(screen.getByRole("button", { name: "Mês anterior" }));
    rerender(<MonthCalendar {...props()} />);
    expect(container.querySelector("[data-month-days]")).toHaveClass("animate-slide-from-left");
  });

  it("pops the day that was just marked, and only that one", async () => {
    const onToggleDay = vi.fn();
    const { rerender } = render(<MonthCalendar {...props({ onToggleDay })} />);
    await userEvent.click(screen.getByRole("button", { name: "1 de dezembro: pendente" }));
    expect(onToggleDay).toHaveBeenCalledWith("2026-12-01", true);

    rerender(<MonthCalendar {...props({ onToggleDay, days: [day(1, "done"), day(2, "done")] })} />);
    const marked = screen.getByRole("button", { name: "1 de dezembro: feito" });
    const other = screen.getByRole("button", { name: "2 de dezembro: feito" });
    expect(marked.firstElementChild).toHaveClass("moment-pop");
    expect(other.firstElementChild).not.toHaveClass("moment-pop");
  });
});
