import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { DayBlock } from "../../domain/calendar";
import { EventBlock } from "./EventBlock";

function block(heightMin: number): DayBlock {
  return {
    event: { id: "e1", title: "Reunião", start: "2026-12-16T10:00:00-03:00", source: "local" },
    id: "e1",
    topMin: 600,
    heightMin,
    lane: 0,
    lanes: 1,
    continuesBefore: false,
    continuesAfter: false,
    hasEnd: true,
    past: false,
    current: false,
  };
}

function renderBlock(heightMin: number, props: { isDayView?: boolean; compact?: boolean }) {
  render(
    <EventBlock
      block={block(heightMin)}
      timeLabel="10:00–10:30"
      dayAriaLabel="Quarta, 16 de dezembro"
      onClick={() => {}}
      {...props}
    />,
  );
  return screen.getByRole("button", { name: /^Reunião,/ });
}

describe("EventBlock", () => {
  it.each([15, 30, 45])("puts title and time on one line for %i min in the Day view", (min) => {
    const button = renderBlock(min, { isDayView: true });
    expect(button).toHaveAttribute("data-layout", "inline");
    expect(screen.getByText("10:00–10:30")).toBeInTheDocument();
  });

  it("stacks title and time from one hour on", () => {
    const button = renderBlock(60, { isDayView: true });
    expect(button).toHaveAttribute("data-layout", "stacked");
    expect(screen.getByText("10:00–10:30")).toBeInTheDocument();
  });

  it("keeps only the title, over two lines, for 45 min in the compact Week view", () => {
    const button = renderBlock(45, { compact: true });
    expect(button).toHaveAttribute("data-layout", "stacked");
    expect(screen.getByText("Reunião")).toHaveClass("line-clamp-2");
    expect(screen.queryByText("10:00–10:30")).not.toBeInTheDocument();
  });

  it("wraps the title and adds the time from one hour on in the compact Week view", () => {
    renderBlock(90, { compact: true });
    expect(screen.getByText("Reunião")).toHaveClass("line-clamp-3");
    expect(screen.getByText("10:00–10:30")).toBeInTheDocument();
  });
});
