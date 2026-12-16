import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProjectProgressCard } from "./ProjectProgressCard";

vi.mock("../../lib/haptics", () => ({ celebrateFeedback: vi.fn() }));
const { celebrateFeedback } = await import("../../lib/haptics");

function card(done: number, total = 4) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return <ProjectProgressCard projectName="TCC" done={done} total={total} percent={percent} />;
}

describe("ProjectProgressCard", () => {
  it("closes the project like Hoje closes the day when the last task is done", () => {
    vi.mocked(celebrateFeedback).mockClear();
    const { rerender, container } = render(card(3));
    rerender(card(4));
    expect(screen.getByText("100%")).toHaveClass("moment-rise");
    expect(screen.getByText("4 de 4 tarefas")).toHaveClass("moment-rise-later");
    expect(container.querySelector(".moment-beat")).not.toBeNull();
    expect(container.querySelectorAll(".moment-burst > span")).toHaveLength(8);
    expect(celebrateFeedback).toHaveBeenCalledTimes(1);
  });

  it("only sweeps a segment when tasks are still open", () => {
    const { rerender, container } = render(card(1));
    rerender(card(2));
    expect(container.querySelector(".moment-beat")).toBeNull();
    expect(screen.getByText("50%")).not.toHaveClass("moment-rise");
  });

  it("stays still when the project opens already done or a task is undone", () => {
    vi.mocked(celebrateFeedback).mockClear();
    const { rerender, container } = render(card(4));
    expect(container.querySelector(".moment-beat")).toBeNull();
    rerender(card(3));
    expect(container.querySelector(".moment-burst")).toBeNull();
    expect(celebrateFeedback).not.toHaveBeenCalled();
  });
});
