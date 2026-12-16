import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TimeGrid, type TimeGridDay } from "./TimeGrid";

const DAY: TimeGridDay = {
  date: "2026-12-16",
  weekdayShort: "Qua",
  weekdayLetter: "Q",
  dayNumber: "16",
  fullAriaLabel: "Quarta, 16 de dezembro",
  ariaLabel: "Quarta, 16 de dezembro, nenhum evento",
  isToday: true,
  blocks: [],
};

function grid(props: { initialScrollMinute: number; scrollKey: string }) {
  return (
    <TimeGrid
      days={[DAY]}
      timezoneLabel="GMT−3"
      nowLine={null}
      onBlockClick={() => {}}
      onSlotClick={() => {}}
      {...props}
    />
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("TimeGrid", () => {
  it("scrolls by itself only when the view or period changes", () => {
    // 24 h drawn in 1440px: one pixel per minute.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      height: 1440,
    } as DOMRect);

    const { container, rerender } = render(grid({ initialScrollMinute: 600, scrollKey: "day-a" }));
    const scroller = container.firstElementChild as HTMLElement;
    expect(scroller.scrollTop).toBe(600);

    // The user scrolls; a minute later "now - 1 h" moves on: the grid stays where it was.
    scroller.scrollTop = 1200;
    rerender(grid({ initialScrollMinute: 601, scrollKey: "day-a" }));
    expect(scroller.scrollTop).toBe(1200);

    // Another day: it scrolls again.
    rerender(grid({ initialScrollMinute: 420, scrollKey: "day-b" }));
    expect(scroller.scrollTop).toBe(420);
  });
});
