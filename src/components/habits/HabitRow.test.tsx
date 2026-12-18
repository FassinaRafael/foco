import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { HabitRow } from "./HabitRow";
import { markRestored } from "../../lib/recentlyRestored";

function renderRow(id: string) {
  return render(
    <MemoryRouter>
      <ul>
        <HabitRow id={id} name="Ler" done={false} onToggle={() => {}} streakLabel="3 dias" />
      </ul>
    </MemoryRouter>,
  );
}

describe("HabitRow", () => {
  it("comes in tinted when Desfazer just brought it back", () => {
    markRestored(["habit-back"]);
    const { container } = renderRow("habit-back");
    expect(container.querySelector("li")?.className).toContain("animate-restored");
  });

  it("has no tint on an ordinary render", () => {
    const { container } = renderRow("habit-plain");
    expect(container.querySelector("li")?.className).not.toContain("animate-restored");
  });
});
