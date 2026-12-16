import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { monthGrid } from "../../domain/calendar";
import { MiniMonth } from "./MiniMonth";

function renderMonth(focusedDay?: string) {
  render(
    <MiniMonth
      monthMain="Dezembro"
      monthYear="2026"
      weeks={monthGrid("2026-12-16")}
      today="2026-12-16"
      focusedDay={focusedDay}
      milestoneDays={new Set(["2026-12-20"])}
      onSelectDay={() => {}}
      onPrevMonth={() => {}}
      onNextMonth={() => {}}
    />,
  );
}

describe("MiniMonth", () => {
  it("marks today as accent-text without a fill and the focused day as the only pill", () => {
    renderMonth("2026-12-18");
    const today = screen.getByRole("gridcell", { name: "2026-12-16" });
    expect(today).toHaveClass("text-accent-text");
    expect(today).not.toHaveClass("bg-surface");
    expect(today.className).not.toMatch(/bg-primary|bg-accent/);
    expect(screen.getByRole("gridcell", { name: "2026-12-18" })).toHaveClass("bg-surface");
  });

  it("shows deadlines as a milestone dot with a single Prazo legend", () => {
    renderMonth();
    const deadline = screen.getByRole("gridcell", { name: "2026-12-20" });
    expect(deadline.querySelector(".bg-milestone")).not.toBeNull();
    expect(screen.getByText("Prazo")).toBeInTheDocument();
    expect(screen.queryByText("Em dia")).not.toBeInTheDocument();
    expect(screen.queryByText("Hoje")).not.toBeInTheDocument();
  });
});
