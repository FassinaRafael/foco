import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NowLine } from "./NowLine";

describe("NowLine", () => {
  it("draws the agora marker in accent-text, without pill or terracotta", () => {
    const { container } = render(<NowLine timeLabel="14:35" />);
    const label = screen.getByText("14:35");
    expect(label).toHaveClass("text-accent-text");
    expect(label).not.toHaveClass("rounded-pill");
    expect(container.querySelectorAll(".bg-accent-text")).toHaveLength(2);
    expect(container.querySelector('[class*="milestone"]')).toBeNull();
  });
});
