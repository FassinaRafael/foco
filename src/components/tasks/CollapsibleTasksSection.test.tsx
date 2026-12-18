import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { CollapsibleTasksSection } from "./CollapsibleTasksSection";
import type { TaskListItem } from "./TaskList";

const ITEMS: TaskListItem[] = [{ id: "a", title: "Ler capítulo", done: false }];

function renderSection(defaultExpanded = false) {
  render(
    <MemoryRouter>
      <CollapsibleTasksSection
        label="Sem data"
        items={ITEMS}
        onToggle={vi.fn()}
        defaultExpanded={defaultExpanded}
      />
    </MemoryRouter>,
  );
}

describe("CollapsibleTasksSection", () => {
  it("brings the rows in when opened with a tap", async () => {
    renderSection();
    await userEvent.click(screen.getByRole("button", { name: /Mostrar/ }));
    const list = screen.getByText("Ler capítulo").closest("[id]");
    expect(list).toHaveClass("animate-row-in");
  });

  it("does not move when it starts open", () => {
    renderSection(true);
    const list = screen.getByText("Ler capítulo").closest("[id]");
    expect(list).not.toHaveClass("animate-row-in");
  });
});
