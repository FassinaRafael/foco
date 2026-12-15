import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { computeProgress } from "../../domain/progress";
import { ProgressCard } from "./ProgressCard";

function card(done: number) {
  const progress = computeProgress(
    Array.from({ length: 6 }, (_, index) => ({ done: index < done })),
  );
  return (
    <ProgressCard
      progress={progress}
      subtitle="Faltam"
      taskDone={done}
      taskTotal={6}
      habitDone={0}
      habitTotal={0}
    />
  );
}

describe("ProgressCard", () => {
  it("shows +1 when one more item is done", () => {
    const { rerender } = render(card(3));
    expect(screen.queryByText("+1")).not.toBeInTheDocument();
    rerender(card(4));
    expect(screen.getByText("+1")).toHaveClass("animate-bump");
  });

  it("shows nothing when an item is undone", () => {
    const { rerender } = render(card(4));
    rerender(card(3));
    expect(screen.queryByText("+1")).not.toBeInTheDocument();
  });
});
