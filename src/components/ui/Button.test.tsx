import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "./Button";

describe("Button danger variants", () => {
  it("fills destructive confirmations with the danger color", () => {
    render(<Button variant="danger">Apagar tudo</Button>);
    const button = screen.getByRole("button", { name: "Apagar tudo" });
    expect(button.className).toContain("bg-danger-fill");
    expect(button.className).toContain("text-white");
  });

  it("colors destructive text actions", () => {
    render(<Button variant="danger-text">Excluir tarefa</Button>);
    const button = screen.getByRole("button", { name: "Excluir tarefa" });
    expect(button.className).toContain("text-danger");
    expect(button.className).toContain("hover:bg-danger-tint");
  });
});
