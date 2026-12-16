import { render, screen } from "@testing-library/react";
import { Sun } from "lucide-react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./EmptyState";
import { Fab } from "./Fab";

describe("visual refinement", () => {
  it("turns the FAB icon only while its sheet is open, and only with motion allowed", () => {
    const { rerender } = render(<Fab onClick={() => {}} label="Adicionar" expanded={false} />);
    const icon = () => screen.getByRole("button", { name: "Adicionar" }).querySelector("svg");
    expect(screen.getByRole("button", { name: "Adicionar" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(icon()).not.toHaveClass("motion-safe:rotate-45");
    rerender(<Fab onClick={() => {}} label="Adicionar" expanded />);
    expect(icon()).toHaveClass("motion-safe:rotate-45");
  });

  it("puts the empty state icon in a 40px accent-tint circle", () => {
    render(<EmptyState icon={Sun} message="Nada para hoje." />);
    const circle = screen.getByRole("region", { name: "Nada para hoje." }).firstElementChild;
    expect(circle).toHaveClass("size-10", "rounded-full", "bg-accent-tint", "text-accent-text");
  });
});
