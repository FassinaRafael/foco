import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Task } from "../../data/types";
import { CalendarSidebar } from "./CalendarSidebar";

function task(id: string, dueDate: string, done: boolean): Task {
  return {
    id,
    title: id,
    dueDate,
    priority: "medium",
    done,
    doneAt: done ? `${dueDate}T15:00:00.000Z` : undefined,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
  };
}

describe("CalendarSidebar", () => {
  it("marks on-track days of the month in positive", () => {
    render(
      <CalendarSidebar
        focusedDay="2026-12-16"
        today="2026-12-16"
        dayTitle="Qua, 16 de dezembro"
        dayEvents={[]}
        dayMilestones={[]}
        allEvents={[]}
        milestoneDays={new Set()}
        tasks={[task("all-done", "2026-12-10", true), task("open", "2026-12-11", false)]}
        habits={[]}
        habitLogs={[]}
        projects={[]}
        onSelectDay={() => {}}
        onSelectEvent={() => {}}
      />,
    );
    expect(screen.getByRole("gridcell", { name: "2026-12-10" })).toHaveClass("bg-positive-tint");
    expect(screen.getByRole("gridcell", { name: "2026-12-11" })).not.toHaveClass(
      "bg-positive-tint",
    );
    expect(screen.getByText("Em dia")).toBeInTheDocument();
  });
});
