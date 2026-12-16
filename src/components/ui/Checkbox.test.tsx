import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("draws the check when it becomes checked", () => {
    const { rerender } = render(<Checkbox checked={false} onChange={() => {}} label="Feito" />);
    rerender(<Checkbox checked onChange={() => {}} label="Feito" />);
    const icon = screen.getByRole("checkbox").querySelector("svg");
    expect(icon).toHaveClass("animate-check");
  });

  it("does not animate a box that starts checked", () => {
    render(<Checkbox checked onChange={() => {}} label="Feito" />);
    const icon = screen.getByRole("checkbox").querySelector("svg");
    expect(icon).not.toHaveClass("animate-check");
  });

  it("fills a checked box in accent and leaves an open one outlined", () => {
    const { rerender } = render(<Checkbox checked onChange={() => {}} label="Feito" />);
    const box = () => screen.getByRole("checkbox").firstElementChild;
    expect(box()).toHaveClass("bg-accent");
    expect(box()).not.toHaveClass("bg-positive");
    rerender(<Checkbox checked={false} onChange={() => {}} label="Feito" />);
    expect(box()).toHaveClass("border-control-off");
    expect(box()).not.toHaveClass("bg-accent");
  });
});

describe("Checkbox moment", () => {
  it("pops the box and spreads a ripple when it becomes checked", () => {
    const { rerender } = render(<Checkbox checked={false} onChange={() => {}} label="Feito" />);
    rerender(<Checkbox checked onChange={() => {}} label="Feito" />);
    const button = screen.getByRole("checkbox");
    expect(button.querySelector(".moment-ripple")).not.toBeNull();
    expect(button.querySelector(".moment-pop")).toHaveClass("bg-accent");
  });

  it("stays still for a box that starts checked", () => {
    render(<Checkbox checked onChange={() => {}} label="Feito" />);
    const button = screen.getByRole("checkbox");
    expect(button.querySelector(".moment-ripple")).toBeNull();
    expect(button.querySelector(".moment-pop")).toBeNull();
  });
});
