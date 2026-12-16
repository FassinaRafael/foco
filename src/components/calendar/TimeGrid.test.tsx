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
    expect(scroller.scrollTop).toBe(600);

    // The user scrolls; a minute later "now - 1 h" moves on: the grid stays where it was.
    scroller.scrollTop = 1200;
    rerender(grid({ initialScrollMinute: 601, scrollKey: "day-a" }));
    expect(scroller.scrollTop).toBe(1200);

    // Another day: it scrolls again.
    rerender(grid({ initialScrollMinute: 420, scrollKey: "day-b" }));
    expect(scroller.scrollTop).toBe(420);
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
