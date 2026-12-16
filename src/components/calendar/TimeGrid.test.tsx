import { fireEvent, render, screen, within } from "@testing-library/react";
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
    // 10:00, 12px higher so its label clears the sticky header.
    expect(scroller.scrollTop).toBe(588);

    // The user scrolls; a minute later "now - 1 h" moves on: the grid stays where it was.
    scroller.scrollTop = 1200;
    rerender(grid({ initialScrollMinute: 601, scrollKey: "day-a" }));
    expect(scroller.scrollTop).toBe(1200);

    // Another day: it scrolls again.
    rerender(grid({ initialScrollMinute: 420, scrollKey: "day-b" }));
    expect(scroller.scrollTop).toBe(408);
  });

  it("starts on the whole hour before the minute, so no hour label is cut in half", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      height: 1440,
    } as DOMRect);
    // "Now - 1 h" at 15:56 starts the grid at 15:00, not with 16:00 under the header.
    const { container } = render(grid({ initialScrollMinute: 956, scrollKey: "day-a" }));
    expect((container.firstElementChild as HTMLElement).scrollTop).toBe(888);
  });

  it("brings the chosen day in when the Week view scrolls sideways, with the day before it", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 700,
      height: 1440,
    } as DOMRect);
    const week = Array.from({ length: 7 }, (_, index) => ({
      ...DAY,
      date: `2026-12-${String(14 + index)}`,
      isToday: false,
    }));
    const { container } = render(
      <TimeGrid
        days={week}
        timezoneLabel="GMT−3"
        nowLine={null}
        initialScrollMinute={540}
        initialDayIndex={3}
        scrollKey="week-a"
        onBlockClick={() => {}}
        onSlotClick={() => {}}
      />,
    );
    // Columns of 100px: Thursday (index 3) comes in with Wednesday before it.
    expect((container.firstElementChild as HTMLElement).scrollLeft).toBe(200);
  });

  it("leaves out the Dia todo row when no day has anything for the whole day", () => {
    render(grid({ initialScrollMinute: 0, scrollKey: "a" }));
    expect(screen.queryByText("Dia todo")).not.toBeInTheDocument();
  });

  it("draws tasks apart from events, and the circle marks them without opening a block", () => {
    const onTaskToggle = vi.fn();
    const onTaskOpen = vi.fn();
    const onSlotClick = vi.fn();
    const day: TimeGridDay = {
      ...DAY,
      tasks: [
        {
          taskId: "t1",
          title: "Ler artigo",
          done: true,
          timeLabel: "10:00",
          block: { topMin: 600, heightMin: 30, lane: 0, lanes: 1 },
        },
      ],
      allDay: [
        { kind: "deadline", projectId: "p1", name: "Prova" },
        { kind: "task", taskId: "t2", title: "Comprar café", done: false },
      ],
    };
    render(
      <TimeGrid
        days={[day]}
        timezoneLabel="GMT−3"
        nowLine={null}
        initialScrollMinute={0}
        scrollKey="a"
        onBlockClick={() => {}}
        onSlotClick={onSlotClick}
        onTaskOpen={onTaskOpen}
        onTaskToggle={onTaskToggle}
      />,
    );

    const open = screen.getByRole("button", {
      name: "Tarefa: Ler artigo, Quarta, 16 de dezembro, 10:00, concluída",
    });
    expect(within(open).getByText("Ler artigo")).toHaveClass("line-through");
    fireEvent.click(screen.getByRole("checkbox", { name: "Desmarcar Ler artigo" }));
    expect(onTaskToggle).toHaveBeenCalledWith("t1", false);
    fireEvent.click(open);
    expect(onTaskOpen).toHaveBeenCalledWith("t1");
    expect(onSlotClick).not.toHaveBeenCalled();

    const allDay = screen.getByRole("list", { name: "Dia todo, Quarta, 16 de dezembro" });
    expect(within(allDay).getByText("Prazo: Prova")).toBeInTheDocument();
    fireEvent.click(within(allDay).getByRole("checkbox", { name: "Concluir Comprar café" }));
    expect(onTaskToggle).toHaveBeenCalledWith("t2", true);
  });
});
