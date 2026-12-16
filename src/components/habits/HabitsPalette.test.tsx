import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HabitRow } from "./HabitRow";
import { MonthCalendar } from "./MonthCalendar";
import { WeekStrip } from "./WeekStrip";

describe("habit completion in positive", () => {
  it("fills done days of the week strip in positive and rings today in accent", () => {
    render(
      <WeekStrip
        days={[
          { key: "a", shortLabel: "S", ariaLabel: "Segunda: feito", status: "done" },
          { key: "b", shortLabel: "T", ariaLabel: "Terça: hoje", status: "today" },
        ]}
      />,
    );
    expect(screen.getByRole("img", { name: "Segunda: feito" })).toHaveClass("bg-positive");
    expect(screen.getByRole("img", { name: "Terça: hoje" })).toHaveClass("border-accent");
  });

  it("paints done trail dots in positive", () => {
    render(
      <ul>
        <HabitRow
          id="h"
          name="Ler"
          done
          onToggle={() => {}}
          streakLabel="2 dias"
          trailLabel="1 de 2 últimos dias"
          trail={[
            { key: "1", done: true },
            { key: "2", done: false, isToday: true },
          ]}
        />
      </ul>,
    );
    const dots = screen.getByRole("img", { name: "1 de 2 últimos dias" }).children;
    expect(dots[0]).toHaveClass("bg-positive");
    expect(dots[1]).toHaveClass("bg-track");
    expect(screen.getByRole("checkbox", { name: "Desmarcar Ler" }).firstElementChild).toHaveClass(
      "bg-positive",
    );
  });

  it("marks done days of the month in positive", () => {
    render(
      <MonthCalendar
        monthLabel="Dezembro"
        leadingEmptyDays={0}
        days={[
          { day: 1, done: true, isToday: false },
          { day: 2, done: false, isToday: true },
        ]}
      />,
    );
    expect(screen.getByText("Dia 1: feito").parentElement).toHaveClass("bg-positive");
    expect(screen.getByText("Dia 2 (hoje)").parentElement).toHaveClass("border-accent");
  });
});
