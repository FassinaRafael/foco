import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createTask, setTaskDone } from "../../data/repositories/tasksRepo";
import { markDayPlanned } from "../../lib/dayPlanStore";
import { focusActions, readFocusSession } from "../../lib/focusStore";
import { markWeekReviewed } from "../../lib/weekReviewStore";
import { markWelcomeSeen } from "../../lib/welcome";

const TODAY = "2026-12-17";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

async function focusOn(title: string) {
  const task = await createTask({ title, dueDate: TODAY });
  focusActions.start({ title, taskId: task.id, durationMinutes: 30 });
  return task;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T17:50:00-03:00`));
  localStorage.clear();
  markDayPlanned(TODAY);
  markWeekReviewed(TODAY);
  markWelcomeSeen();
  await db.delete();
  await db.open();
});

afterEach(() => {
  act(() => focusActions.stop());
  vi.useRealTimers();
});

describe("finishing the task in focus", () => {
  it("Concluir tarefa on the running focus marks the task done and ends the focus", async () => {
    const user = userEvent.setup();
    const task = await focusOn("Lista de autômatos");
    // Another open task keeps the day open: closing it has its own moment.
    await createTask({ title: "Responder o e-mail", dueDate: TODAY });
    renderRoute("/");

    const card = await screen.findByRole("region", { name: "Foco" });
    await user.click(await within(card).findByRole("button", { name: "Concluir tarefa" }));

    expect(
      await screen.findByText("Lista de autômatos concluída. Foco encerrado."),
    ).toBeInTheDocument();
    expect(screen.getByText("Foco concluído")).toBeInTheDocument();
    expect(readFocusSession()).toBeNull();
    expect((await db.tasks.get(task.id))?.done).toBe(true);

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(readFocusSession()?.taskId).toBe(task.id));
    await waitFor(async () => expect((await db.tasks.get(task.id))?.done).toBe(false));
    expect(await screen.findByText("Em foco")).toBeInTheDocument();
  });

  it("ends the focus when its task is done anywhere else", async () => {
    const task = await focusOn("Lista de autômatos");
    renderRoute("/");
    await screen.findByText("Em foco");

    await act(() => setTaskDone(task.id, true));

    expect(
      await screen.findByText("Lista de autômatos concluída. Foco encerrado."),
    ).toBeInTheDocument();
    expect(readFocusSession()).toBeNull();
  });

  it("offers Concluir tarefa in the sheet that adjusts the running focus", async () => {
    const user = userEvent.setup();
    const task = await focusOn("Lista de autômatos");
    renderRoute("/");

    await user.click(
      await screen.findByRole("button", { name: "Ajustar foco: Lista de autômatos" }),
    );
    const sheet = screen.getByRole("dialog", { name: "Foco: Lista de autômatos" });
    await user.click(within(sheet).getByRole("button", { name: "Concluir tarefa" }));

    await waitFor(async () => expect((await db.tasks.get(task.id))?.done).toBe(true));
    expect(readFocusSession()).toBeNull();
  });

  it("keeps a focus on a task that was already done when it started", async () => {
    const task = await createTask({ title: "Revisão feita", dueDate: TODAY });
    await setTaskDone(task.id, true);
    focusActions.start({ title: "Revisão feita", taskId: task.id, durationMinutes: 30 });
    renderRoute("/");

    expect(await screen.findByText("Em foco")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Concluir tarefa" })).not.toBeInTheDocument();
    expect(readFocusSession()?.taskId).toBe(task.id);
  });
});
