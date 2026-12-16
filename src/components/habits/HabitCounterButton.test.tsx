import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HabitCounterButton } from "./HabitCounterButton";

function counter(count: number) {
  return <HabitCounterButton count={count} goal={8} label="Somar um copo" onTap={() => {}} />;
}

describe("HabitCounterButton moment", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stays still when it first shows", () => {
    const { container } = render(counter(6));
    expect(container.querySelector(".moment-tap, .moment-tap-alt, .moment-count-in")).toBeNull();
  });

  it("squeezes and rolls the number in on each tap, restarting every time", () => {
    const { rerender, container } = render(counter(5));
    rerender(counter(6));
    expect(container.querySelector(".moment-tap")).not.toBeNull();
    expect(screen.getByText("6")).toHaveClass("moment-count-in");
    rerender(counter(7));
    expect(container.querySelector(".moment-tap-alt")).not.toBeNull();
    expect(container.querySelector(".moment-tap")).toBeNull();
  });

  it("fills, draws the check and vibrates twice when the goal is reached", () => {
    const vibrate = vi.fn();
    vi.stubGlobal("navigator", { ...navigator, vibrate });
    const { rerender, container } = render(counter(7));
    rerender(counter(8));
    // The same "Mola" moment as a ticked checkbox (DESIGN.md §5).
    expect(container.querySelector(".moment-pop")).not.toBeNull();
    expect(container.querySelector(".moment-fill-spring")).toHaveClass("bg-accent");
    expect(container.querySelector(".moment-check-spring")).not.toBeNull();
    expect(vibrate).toHaveBeenCalledWith([12, 40, 20]);
  });

  it("shows a goal already reached without the fill animation", () => {
    const { container } = render(counter(8));
    expect(container.querySelector(".bg-accent")).not.toBeNull();
    expect(container.querySelector(".moment-fill-spring, .moment-check-spring")).toBeNull();
  });
});
