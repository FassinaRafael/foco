import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HabitRow } from "./HabitRow";
import { MonthCalendar } from "./MonthCalendar";
import { WeekStrip } from "./WeekStrip";

describe("habit history in accent", () => {
  it("fills done days of the week strip in accent and rings today in accent", () => {
    render(
      <WeekStrip
        days={[
          { key: "a", shortLabel: "S", ariaLabel: "Segunda: feito", status: "done" },
          { key: "b", shortLabel: "T", ariaLabel: "Terça: hoje", status: "today" },
        ]}
      />,
    );
    expect(screen.getByRole("img", { name: "Segunda: feito" })).toHaveClass("bg-accent");
    expect(screen.getByRole("img", { name: "Terça: hoje" })).toHaveClass("border-accent");
  });

  it("draws a partial day as an accent arc over the track", () => {
    render(
      <WeekStrip
        days={[
          {
            key: "a",
            shortLabel: "S",
            ariaLabel: "Segunda: 1 de 2 hábitos",
            status: "partial",
            fraction: 0.5,
          },
        ]}
      />,
    );
    const circles = screen
      .getByRole("img", { name: "Segunda: 1 de 2 hábitos" })
      .querySelectorAll("circle");
    expect(circles[0]).toHaveClass("stroke-track");
    expect(circles[1]).toHaveClass("stroke-accent");
  });

  it("paints done trail dots in accent", () => {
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
    expect(dots[0]).toHaveClass("bg-accent");
    expect(dots[1]).toHaveClass("bg-track");
    expect(screen.getByRole("checkbox", { name: "Desmarcar Ler" }).firstElementChild).toHaveClass(
      "bg-accent",
    );
  });

  it("marks done days of the month in accent and tells missed from off days", () => {
    render(
      <MonthCalendar
        monthLabel="Dezembro"
        leadingEmptyDays={0}
        days={[
          { day: 1, date: "2026-12-01", status: "done", isToday: false, label: "1 de dezembro" },
          { day: 2, date: "2026-12-02", status: "missed", isToday: false, label: "2 de dezembro" },
          { day: 3, date: "2026-12-03", status: "off", isToday: false, label: "3 de dezembro" },
          { day: 4, date: "2026-12-04", status: "open", isToday: true, label: "4 de dezembro" },
        ]}
      />,
    );
    expect(screen.getByText("1 de dezembro: feito").previousElementSibling).toHaveClass(
      "bg-accent",
    );
    expect(screen.getByText("2 de dezembro: não feito").previousElementSibling).toHaveClass(
      "bg-surface-tint",
    );
    expect(screen.getByText("3 de dezembro: fora da agenda").previousElementSibling).toHaveClass(
      "opacity-40",
    );
    expect(screen.getByText("4 de dezembro (hoje): pendente").previousElementSibling).toHaveClass(
      "border-accent",
    );
  });

  it("turns past days into toggles and leaves future days alone", () => {
    const onToggleDay = vi.fn();
    render(
      <MonthCalendar
        monthLabel="Dezembro"
        leadingEmptyDays={0}
        onToggleDay={onToggleDay}
        days={[
          { day: 1, date: "2026-12-01", status: "missed", isToday: false, label: "1 de dezembro" },
          { day: 2, date: "2026-12-02", status: "done", isToday: false, label: "2 de dezembro" },
          { day: 3, date: "2026-12-03", status: "future", isToday: false, label: "3 de dezembro" },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "1 de dezembro: não feito" }));
    expect(onToggleDay).toHaveBeenLastCalledWith("2026-12-01", true);
    fireEvent.click(screen.getByRole("button", { name: "2 de dezembro: feito" }));
    expect(onToggleDay).toHaveBeenLastCalledWith("2026-12-02", false);
    expect(screen.queryByRole("button", { name: /3 de dezembro/ })).not.toBeInTheDocument();
  });
});

describe("HabitRow moment", () => {
  const row = (done: boolean) => (
    <ul>
      <HabitRow
        id="h1"
        name="Ler"
        done={done}
        onToggle={() => {}}
        streakLabel={done ? "6 dias" : "5 dias"}
        trail={[{ key: "today", done, isToday: true }]}
        trailLabel="Últimos dias"
      />
    </ul>
  );

  it("flashes the row, pops today's dot and rolls the streak when done here", () => {
    const { rerender } = render(row(false));
    rerender(row(true));
    const item = screen.getByRole("listitem");
    expect(item).toHaveClass("moment-flash");
    expect(item.querySelector(".moment-dot-pop")).not.toBeNull();
    expect(screen.getByText("6 dias")).toHaveClass("moment-streak-in");
    expect(screen.getByText("Ler")).toHaveClass("moment-strike-on");
  });

  it("stays still for a habit that opens done", () => {
    render(row(true));
    expect(screen.getByRole("listitem")).not.toHaveClass("moment-flash");
    expect(screen.getByText("6 dias")).not.toHaveClass("moment-streak-in");
  });
});
