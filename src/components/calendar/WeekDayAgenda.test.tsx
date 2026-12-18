import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WeekDayAgenda, type WeekDayAgendaProps } from "./WeekDayAgenda";

function props(overrides: Partial<WeekDayAgendaProps> = {}): WeekDayAgendaProps {
  return {
    dayAriaLabel: "Sexta, 18 de dezembro",
    allDay: [],
    sections: [],
    onSelectEvent: vi.fn(),
    onCreateAt: vi.fn(),
    onPrevDay: vi.fn(),
    onNextDay: vi.fn(),
    onTaskOpen: vi.fn(),
    onTaskToggle: vi.fn(),
    onDeadlineOpen: vi.fn(),
    ...overrides,
  };
}

describe("WeekDayAgenda", () => {
  it("comes in from the side time moved to", () => {
    const { rerender } = render(<WeekDayAgenda {...props({ enterFrom: "right" })} />);
    const list = screen.getByRole("region", { name: "Agenda de Sexta, 18 de dezembro" });
    expect(list).toHaveClass("animate-slide-from-right");

    rerender(<WeekDayAgenda {...props({ enterFrom: "left" })} />);
    expect(list).toHaveClass("animate-slide-from-left");
  });

  it("does not move on the first day shown", () => {
    render(<WeekDayAgenda {...props()} />);
    const list = screen.getByRole("region", { name: "Agenda de Sexta, 18 de dezembro" });
    expect(list.className).not.toMatch(/animate-slide/);
  });
});
