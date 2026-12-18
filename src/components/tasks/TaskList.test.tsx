import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TaskList, type TaskListItem } from "./TaskList";
import { TaskSection } from "./TaskSection";
import { markRestored } from "../../lib/recentlyRestored";
import { TICK_HOLD_MS, TICK_HOLD_REDUCED_MS, TICK_LEAVE_MS } from "./useTickHold";

const A: TaskListItem = { id: "a", title: "Ler capítulo", done: false };
const B: TaskListItem = { id: "b", title: "Lista 3", done: false };

function setReducedMotion(reduced: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduced && query.includes("reduce"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }));
}

function renderList(items: TaskListItem[], onToggle = vi.fn()) {
  const view = render(
    <MemoryRouter>
      <TaskList items={items} onToggle={onToggle} />
    </MemoryRouter>,
  );
  const rerender = (next: TaskListItem[]) =>
    view.rerender(
      <MemoryRouter>
        <TaskList items={next} onToggle={onToggle} />
      </MemoryRouter>,
    );
  return { ...view, rerender, onToggle };
}

beforeEach(() => {
  vi.useFakeTimers();
  setReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("TaskList: a ticked row stays a moment, then folds away", () => {
  it("keeps the ticked row in place, struck through, then folds and removes it", () => {
    const { rerender, onToggle } = renderList([A, B]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Concluir Ler capítulo" }));
    expect(onToggle).toHaveBeenCalledWith("a", true);

    // The page moves the task out of this list at once.
    rerender([B]);
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Ler capítulo");
    expect(screen.getByRole("checkbox", { name: "Desmarcar Ler capítulo" })).toBeChecked();

    act(() => vi.advanceTimersByTime(TICK_HOLD_MS));
    expect(document.querySelector(".moment-row-leave")).toHaveTextContent("Ler capítulo");

    act(() => vi.advanceTimersByTime(TICK_LEAVE_MS));
    expect(screen.queryByText("Ler capítulo")).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("unticking during the hold lets the task go back at once", () => {
    const { rerender, onToggle } = renderList([A, B]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Concluir Ler capítulo" }));
    rerender([B]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Desmarcar Ler capítulo" }));
    expect(onToggle).toHaveBeenLastCalledWith("a", false);
    rerender([A, B]);
    act(() => vi.advanceTimersByTime(TICK_HOLD_MS + TICK_LEAVE_MS));
    expect(screen.getByRole("checkbox", { name: "Concluir Ler capítulo" })).not.toBeChecked();
    expect(document.querySelector(".moment-row-leave")).toBeNull();
  });

  it("a row that leaves without being ticked here goes at once", () => {
    const { rerender } = renderList([A, B]);
    rerender([B]);
    expect(screen.queryByText("Ler capítulo")).toBeNull();
  });

  it("with reduced motion, holds briefly without folding", () => {
    setReducedMotion(true);
    const { rerender } = renderList([A, B]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Concluir Ler capítulo" }));
    rerender([B]);
    expect(screen.getByText("Ler capítulo")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(TICK_HOLD_REDUCED_MS));
    expect(screen.queryByText("Ler capítulo")).toBeNull();
    expect(document.querySelector(".moment-row-leave")).toBeNull();
  });
});

describe("TaskList: the ticked row holds the accent tint like a habit row", () => {
  it("flashes the row ticked here, and keeps the tint while it folds", () => {
    const { rerender } = renderList([A, B]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Concluir Ler capítulo" }));
    rerender([B]);
    const row = screen.getByText("Ler capítulo").closest("li");
    expect(row).toHaveClass("moment-flash");
    act(() => vi.advanceTimersByTime(TICK_HOLD_MS));
    expect(row).toHaveClass("moment-flash", "moment-row-leave");
  });

  it("does not flash rows that render already done", () => {
    renderList([{ ...A, done: true }]);
    expect(screen.getByRole("listitem")).not.toHaveClass("moment-flash");
  });
});

describe("TaskList: a row Desfazer brought back comes in tinted", () => {
  it("marks only the restored row, when it mounts again", () => {
    const { rerender } = renderList([A]);
    markRestored(["b"]);
    rerender([A, B]);
    expect(screen.getByText("Lista 3").closest("li")?.className).toContain("animate-restored");
    expect(screen.getByText("Ler capítulo").closest("li")?.className).not.toContain(
      "animate-restored",
    );
  });
});

describe("TaskSection: stays while its last ticked row folds away", () => {
  function renderSection(items: TaskListItem[]) {
    const onToggle = vi.fn();
    const view = render(
      <MemoryRouter>
        <TaskSection label="Atrasadas" items={items} onToggle={onToggle} />
      </MemoryRouter>,
    );
    const rerender = (next: TaskListItem[]) =>
      view.rerender(
        <MemoryRouter>
          <TaskSection label="Atrasadas" items={next} onToggle={onToggle} />
        </MemoryRouter>,
      );
    return { rerender };
  }

  it("keeps the section for the hold and the fold, then removes it", () => {
    const { rerender } = renderSection([A]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Concluir Ler capítulo" }));
    rerender([]);
    expect(screen.getByRole("region", { name: "Atrasadas" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Desmarcar Ler capítulo" })).toBeChecked();
    act(() => vi.advanceTimersByTime(TICK_HOLD_MS + TICK_LEAVE_MS));
    expect(screen.queryByRole("region", { name: "Atrasadas" })).toBeNull();
  });

  it("renders nothing when it has no tasks", () => {
    renderSection([]);
    expect(screen.queryByRole("region")).toBeNull();
  });
});
