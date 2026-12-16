import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TICK_HOLD_MS,
  TICK_HOLD_REDUCED_MS,
  TICK_LEAVE_MS,
  TaskList,
  type TaskListItem,
} from "./TaskList";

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
