import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { computeProgress } from "../../domain/progress";
import { ProgressSummary } from "./ProgressSummary";

function card(done: number) {
  const progress = computeProgress(
    Array.from({ length: 6 }, (_, index) => ({ done: index < done })),
  );
  return (
    <ProgressSummary
      progress={progress}
      subtitle="Faltam"
      taskDone={done}
      taskTotal={6}
      habitDone={0}
      habitTotal={0}
    />
  );
}

describe("ProgressSummary", () => {
  it("only updates the count when one more item is done (no +1, no nudge)", () => {
    const { rerender, container } = render(card(3));
    rerender(card(4));
    expect(screen.queryByText("+1")).not.toBeInTheDocument();
    expect(screen.getByText("4 de 6 feitos")).not.toHaveClass("moment-rise");
    expect(container.querySelector(".moment-nudge, .animate-bump")).toBeNull();
  });

  it("shows nothing when an item is undone", () => {
    const { rerender } = render(card(4));
    rerender(card(3));
    expect(screen.getByText("3 de 6 feitos")).not.toHaveClass("moment-rise");
  });
});

describe("ProgressSummary closing the day", () => {
  it("celebrates when the last item is done", () => {
    const { rerender, container } = render(card(5));
    rerender(card(6));
    expect(screen.queryByText("+1")).not.toBeInTheDocument();
    expect(screen.getByText("6 de 6 feitos")).toHaveClass("moment-rise");
    expect(container.querySelector(".moment-beat")).not.toBeNull();
    expect(container.querySelectorAll(".moment-burst > span")).toHaveLength(8);
  });

  it("sweeps in the segment that was just done", () => {
    const { rerender, container } = render(card(3));
    rerender(card(4));
    const segments = container.querySelectorAll("circle");
    expect(segments[3]).toHaveClass("moment-segment-sweep");
    expect(container.querySelectorAll(".moment-segment-sweep")).toHaveLength(1);
    expect(container.querySelector(".moment-burst")).toBeNull();
  });

  it("does not celebrate a day that opens already closed", () => {
    const { container } = render(card(6));
    expect(container.querySelector(".moment-beat")).toBeNull();
    expect(container.querySelector(".moment-burst")).toBeNull();
  });
});
