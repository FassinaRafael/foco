import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createTask } from "../../data/repositories/tasksRepo";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
  localStorage.clear();
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.useRealTimers();
  window.history.replaceState(null, "");
});

function renderAt(entries: string[]) {
  const router = createMemoryRouter(routes, {
    initialEntries: entries,
    initialIndex: entries.length - 1,
  });
  render(<RouterProvider router={router} />);
  return router;
}

async function parentWithSubtasks() {
  const parent = await createTask({ title: "Preparar seminário", projectId: undefined });
  vi.setSystemTime(new Date("2026-12-14T10:31:00-03:00"));
  const first = await createTask({ title: "Ler o artigo", parentId: parent.id });
  vi.setSystemTime(new Date("2026-12-14T10:32:00-03:00"));
  const second = await createTask({ title: "Montar os slides", parentId: parent.id });
  vi.setSystemTime(new Date("2026-12-14T10:33:00-03:00"));
  return { parent, first, second };
}

describe("Subtarefas on the task", () => {
  it("lists subtasks in the order they were added, each one opening its own page", async () => {
    const user = userEvent.setup();
    const { parent, first, second } = await parentWithSubtasks();
    const router = renderAt([`/tarefas/${parent.id}`]);

    const section = (await screen.findByRole("heading", { name: "Subtarefas" })).closest("section");
    expect(section).not.toBeNull();
    const links = within(section as HTMLElement).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Ler o artigo", "Montar os slides"]);
    expect(links[1]).toHaveAttribute("href", `/tarefas/${second.id}`);

    await user.click(links[0] as HTMLElement);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/tarefas/${first.id}`));
    expect(await screen.findByLabelText("Título da subtarefa")).toHaveValue("Ler o artigo");
  });

  it("removes a subtask from its row and brings it back with Desfazer", async () => {
    const user = userEvent.setup();
    const { parent, first } = await parentWithSubtasks();
    renderAt([`/tarefas/${parent.id}`]);

    await user.click(await screen.findByRole("button", { name: "Excluir Ler o artigo" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Subtarefa excluída.");
    await waitFor(() => expect(screen.queryByText("Ler o artigo")).not.toBeInTheDocument());
    expect(await db.tasks.get(first.id)).toBeUndefined();
    expect(await db.tasks.get(parent.id)).toBeDefined();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await screen.findByText("Ler o artigo")).toBeInTheDocument();
    expect(await db.tasks.get(first.id)).toMatchObject({ parentId: parent.id });
  });

  it("renames a subtask and edits its notes on its own page", async () => {
    const user = userEvent.setup();
    const { parent, second } = await parentWithSubtasks();
    renderAt([`/tarefas/${parent.id}`, `/tarefas/${second.id}`]);

    const title = await screen.findByLabelText("Título da subtarefa");
    await user.clear(title);
    await user.type(title, "Montar 10 slides");
    await user.type(screen.getByLabelText("Anotações da tarefa"), "Usar o modelo da turma");
    await waitFor(async () =>
      expect(await db.tasks.get(second.id)).toMatchObject({
        title: "Montar 10 slides",
        notes: "Usar o modelo da turma",
      }),
    );
  });

  it("shows only what a subtask uses and links back to its task", async () => {
    const user = userEvent.setup();
    const { parent, second } = await parentWithSubtasks();
    const router = renderAt([`/tarefas/${second.id}`]);

    const back = await screen.findByRole("link", { name: /Subtarefa de\s*Preparar seminário/ });
    expect(screen.queryByRole("heading", { name: "Subtarefas" })).not.toBeInTheDocument();
    expect(screen.queryByText("Data")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Prioridade/ })).not.toBeInTheDocument();

    await user.click(back);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/tarefas/${parent.id}`));
  });

  it("deletes a subtask from its page, goes back to the task and can undo", async () => {
    const user = userEvent.setup();
    const { parent, second } = await parentWithSubtasks();
    // Opened from a link with no history (the browser router's first entry): back goes to
    // the parent task.
    window.history.replaceState({ idx: 0 }, "");
    const router = renderAt([`/tarefas/${second.id}`]);

    await user.click(await screen.findByRole("button", { name: "Excluir subtarefa" }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/tarefas/${parent.id}`));
    expect(await screen.findByRole("status")).toHaveTextContent("Subtarefa excluída.");
    expect(await db.tasks.get(second.id)).toBeUndefined();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await screen.findByText("Montar os slides")).toBeInTheDocument();
  });
});
