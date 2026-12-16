import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProgressBar } from "./ProgressBar";

describe("ProgressBar", () => {
  it("fills in accent while in progress, on a plain track", () => {
    render(<ProgressBar value={50} segments={{ done: 1, total: 2 }} label="P" />);
    const bar = screen.getByRole("progressbar", { name: "P" });
    expect(bar.querySelectorAll(".bg-accent")).toHaveLength(1);
    expect(bar.querySelectorAll(".bg-track")).toHaveLength(1);
    expect(bar.querySelector(".bg-positive, .bg-track-striped")).toBeNull();
  });

  it("turns positive only once complete", () => {
    render(<ProgressBar value={100} segments={{ done: 2, total: 2 }} label="P" />);
    const bar = screen.getByRole("progressbar", { name: "P" });
    expect(bar.querySelectorAll(".bg-positive")).toHaveLength(2);
    expect(bar.querySelector(".bg-accent")).toBeNull();
  });

  it("uses the continuous bar above 12 segments with the same rule", () => {
    const { rerender } = render(
      <ProgressBar value={50} segments={{ done: 10, total: 20 }} label="P" />,
    );
    const fill = () => screen.getByRole("progressbar", { name: "P" }).firstElementChild;
    expect(fill()).toHaveClass("bg-accent");
    rerender(<ProgressBar value={100} segments={{ done: 20, total: 20 }} label="P" />);
    expect(fill()).toHaveClass("bg-positive");
  });

  it("keeps urgent for overdue projects", () => {
    render(<ProgressBar value={50} tone="urgent" label="P" />);
    expect(screen.getByRole("progressbar", { name: "P" }).firstElementChild).toHaveClass(
      "bg-urgent-text",
    );
  });
});

describe("ProgressBar animateIn", () => {
  it("fills done segments from the left, one after another", () => {
    render(<ProgressBar value={66} segments={{ done: 2, total: 3 }} label="P" animateIn />);
    const grown = [
      ...screen.getByRole("progressbar").querySelectorAll<HTMLElement>(".moment-grow-x"),
    ];
    expect(grown).toHaveLength(2);
    expect(grown.map((segment) => segment.style.animationDelay)).toEqual(["180ms", "240ms"]);
  });

  it("stays still by default", () => {
    render(<ProgressBar value={40} label="P" />);
    expect(screen.getByRole("progressbar").querySelector(".moment-grow-x")).toBeNull();
  });
});
