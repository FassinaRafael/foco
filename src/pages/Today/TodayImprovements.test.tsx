import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Sun } from "lucide-react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { TaskRow } from "../../components/tasks/TaskRow";
import { db } from "../../data/db";
import { createHabit } from "../../data/repositories/habitsRepo";
import { createEvent } from "../../data/repositories/eventsRepo";
import { createTask, setTaskDone } from "../../data/repositories/tasksRepo";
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
    expect(rows.map((row) => row.querySelector("a > span")?.textContent)).toEqual([
      "Às nove",
      "Urgente",
      "Sem hora",
    ]);
    expect(rows[0]).toHaveTextContent("0/1 subtarefas feitas");
    expect(within(rows[1]!).getByText("Prioridade alta")).toBeInTheDocument();
  });

  it("offers undo after completing a task, removing the next repetition", async () => {
    const user = userEvent.setup();
    const task = await createTask({
      title: "Regar plantas",
      dueDate: TODAY,
      repeat: { type: "daily", interval: 1 },
    });
    renderRoute("/");

    await user.click(await screen.findByRole("checkbox", { name: "Concluir Regar plantas" }));
    expect(
      await screen.findByText("Regar plantas concluída. Está em Concluídas hoje."),
    ).toBeInTheDocument();
    await waitFor(async () => expect(await db.tasks.count()).toBe(2));

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect(await db.tasks.get(task.id)).toMatchObject({ done: false }));
    expect(await db.tasks.count()).toBe(1);
    expect(
      await screen.findByRole("checkbox", { name: "Concluir Regar plantas" }),
    ).toBeInTheDocument();
  });

  it("moves every overdue task to today, with undo", async () => {
    const user = userEvent.setup();
    const a = await createTask({ title: "Relatório", dueDate: "2026-12-15" });
    const b = await createTask({ title: "Prova", dueDate: "2026-12-10", dueTime: "08:00" });
    renderRoute("/");

    const overdue = await screen.findByRole("region", { name: "Atrasadas" });
    expect(within(overdue).getByText("ontem")).toBeInTheDocument();
    expect(within(overdue).getByText("há 6 dias")).toBeInTheDocument();
    await user.click(within(overdue).getByRole("button", { name: "Mover para hoje" }));

    expect(await screen.findByText("2 tarefas movidas para hoje.")).toBeInTheDocument();
    expect(await db.tasks.get(b.id)).toMatchObject({ dueDate: TODAY, dueTime: "08:00" });
    const tasks = await screen.findByRole("region", { name: "Tarefas" });
    expect(within(tasks).getByText("Relatório")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await db.tasks.get(a.id))?.dueDate).toBe("2026-12-15"));
  });

  it("postpones an overdue task to tomorrow", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Relatório", dueDate: "2026-12-15" });
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Adiar Relatório para amanhã" }));
    expect(await screen.findByText("Tarefa adiada para amanhã.")).toBeInTheDocument();
    await waitFor(async () => expect((await db.tasks.get(task.id))?.dueDate).toBe("2026-12-17"));
  });

  it("pulls an undated task into today", async () => {
    const user = userEvent.setup();
    await createTask({ title: "Hoje mesmo", dueDate: TODAY });
    const task = await createTask({ title: "Algum dia" });
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Mostrar sem data (1)" }));
    await user.click(screen.getByRole("button", { name: "Fazer Algum dia hoje" }));
    expect(await screen.findByText("Tarefa movida para hoje.")).toBeInTheDocument();
    await waitFor(async () => expect((await db.tasks.get(task.id))?.dueDate).toBe(TODAY));
    const tasks = await screen.findByRole("region", { name: "Tarefas" });
    expect(await within(tasks).findByText("Algum dia")).toBeInTheDocument();
  });

  it("puts habits before the agenda", async () => {
    await createTask({ title: "Tarefa", dueDate: TODAY });
    await createHabit({ name: "Ler", schedule: { type: "daily" } });
    renderRoute("/");

    const habits = await screen.findByRole("heading", { name: "Hábitos" });
    const agenda = screen.getByRole("heading", { name: "Agenda" });
    expect(habits.compareDocumentPosition(agenda) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("offers to add a task on an empty day and opens Sem data", async () => {
    const user = userEvent.setup();
    await createTask({ title: "Algum dia" });
    renderRoute("/");

    expect(
      await screen.findByText("Nada para hoje. Puxe uma tarefa de Sem data ou crie uma nova."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fazer Algum dia hoje" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Adicionar tarefa" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("previews tomorrow once the day is done", async () => {
    const user = userEvent.setup();
    const today = await createTask({ title: "Feita", dueDate: TODAY });
    await setTaskDone(today.id, true);
    await createTask({ title: "Dentista", dueDate: "2026-12-17", dueTime: "09:00" });
    await createTask({ title: "Mercado", dueDate: "2026-12-17" });
    const router = renderRoute("/");

    const card = (await screen.findByRole("heading", { name: "Amanhã" })).closest("article")!;
    expect(within(card).getByText("2 tarefas")).toBeInTheDocument();
    expect(
      within(card)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Dentista", "Mercado"]);
    await user.click(within(card).getByRole("link", { name: "Ver na agenda" }));
    await waitFor(() => expect(router.state.location.search).toBe("?data=2026-12-17"));
  });

  it("hides the tomorrow card while the day still has work", async () => {
    await createTask({ title: "Aberta", dueDate: TODAY });
    await createTask({ title: "Mercado", dueDate: "2026-12-17" });
    renderRoute("/");

    await screen.findByRole("region", { name: "Tarefas" });
    expect(screen.queryByRole("heading", { name: "Amanhã" })).not.toBeInTheDocument();
  });

  it("previews tomorrow on a day with only events", async () => {
    await createEvent({
      title: "Reunião",
      start: new Date(`${TODAY}T18:00:00-03:00`).toISOString(),
    });
    await createTask({ title: "Mercado", dueDate: "2026-12-17" });
    renderRoute("/");

    expect(await screen.findByRole("heading", { name: "Amanhã" })).toBeInTheDocument();
  });

  it("keeps the title on its own line when the row is busy", () => {
    renderRow({
      urgentLabel: "há 12 dias",
      projectLabel: "Faculdade",
      dueLabel: "08:00",
      highPriority: true,
      repeating: true,
      subtasks: { done: 2, total: 5 },
      to: "/tarefas/t1",
      action: { label: "Adiar Ler capítulo para amanhã", icon: Sun, onClick: vi.fn() },
    });
    const link = screen.getByRole("link");
    expect(link).toHaveClass("flex-col");
    expect(link.firstElementChild).toHaveTextContent(/^Ler capítulo$/);
    expect(screen.getByRole("button", { name: "Adiar Ler capítulo para amanhã" })).toHaveClass(
      "size-touch",
    );
  });
});
