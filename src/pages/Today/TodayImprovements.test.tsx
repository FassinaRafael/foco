import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { TaskRow } from "../../components/tasks/TaskRow";
import { db } from "../../data/db";
import { createTask } from "../../data/repositories/tasksRepo";
import { markWelcomeSeen } from "../../lib/welcome";

const TODAY = "2026-12-16";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function renderRow(props: Partial<Parameters<typeof TaskRow>[0]> = {}) {
  const router = createMemoryRouter([
    {
      path: "/",
      element: (
        <ul>
          <TaskRow id="t1" title="Ler capítulo" done={false} onToggle={vi.fn()} {...props} />
        </ul>
      ),
    },
  ]);
  render(<RouterProvider router={router} />);
}

describe("Today improvements", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${TODAY}T14:00:00-03:00`));
    await db.delete();
    await db.open();
    markWelcomeSeen();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows priority, repetition and subtask progress on a row", () => {
    renderRow({ highPriority: true, repeating: true, subtasks: { done: 2, total: 5 } });
    const row = screen.getByRole("listitem");
    expect(within(row).getByText("Prioridade alta")).toBeInTheDocument();
    expect(within(row).getByText("Repete")).toBeInTheDocument();
    expect(row).toHaveTextContent("2/5 subtarefas feitas");
  });

  it("keeps a plain row free of extra metadata", () => {
    renderRow({ subtasks: { done: 0, total: 0 } });
    const row = screen.getByRole("listitem");
    expect(within(row).queryByText("Prioridade alta")).not.toBeInTheDocument();
    expect(row).not.toHaveTextContent("0/0");
  });

  it("orders Hoje by time, then priority, and marks subtasks", async () => {
    await createTask({ title: "Sem hora", dueDate: TODAY });
    await createTask({ title: "Urgente", dueDate: TODAY, priority: "high" });
    const parent = await createTask({ title: "Às nove", dueDate: TODAY, dueTime: "09:00" });
    await createTask({ title: "Sub", parentId: parent.id });
    renderRoute("/");

    const heading = await screen.findByRole("heading", { name: "Tarefas" });
    const rows = within(heading.closest("section")!).getAllByRole("listitem");
    expect(rows.map((row) => within(row).getAllByRole("link")[0]?.textContent)).toEqual([
      "Às nove",
      "Urgente",
      "Sem hora",
    ]);
    expect(rows[0]).toHaveTextContent("0/1 subtarefas feitas");
    expect(within(rows[1]!).getByText("Prioridade alta")).toBeInTheDocument();
  });
});
