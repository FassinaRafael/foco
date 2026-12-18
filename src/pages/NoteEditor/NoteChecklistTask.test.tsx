import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createNote } from "../../data/repositories/notesRepo";
import { createTask } from "../../data/repositories/tasksRepo";
import { loadSeed } from "../../data/seed";
import { MOCK_TODAY } from "../../mocks/data";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function checklist(items: { text: string; taskId?: string; checked?: boolean }[]): string {
  const lis = items
    .map(
      (item) =>
        `<li data-checked="${item.checked ? "true" : "false"}"${item.taskId ? ` data-task-id="${item.taskId}"` : ""} data-type="taskItem"><p>${item.text}</p></li>`,
    )
    .join("");
  return `<ul data-type="taskList">${lis}</ul>`;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
  await db.delete();
  await db.open();
  await loadSeed(MOCK_TODAY);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("checklist item becomes a task", () => {
  it("offers + Tarefa on the checklist line being edited and links the new task", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/notas/nova");

    const body = await screen.findByRole("textbox", { name: "Conteúdo da nota" });
    await user.click(body);
    await user.click(screen.getByRole("button", { name: "Lista de tarefas" }));
    await user.type(body, "Comprar pão");

    await user.click(await screen.findByRole("button", { name: "Virar tarefa" }));

    await waitFor(async () => {
      expect(await db.tasks.filter((task) => task.title === "Comprar pão").count()).toBe(1);
    });
    const [task] = await db.tasks.filter((task) => task.title === "Comprar pão").toArray();
    expect(task).toMatchObject({ priority: "medium", done: false });
    expect(task?.dueDate).toBeUndefined();
    const noteId = router.state.location.pathname.replace("/notas/", "");
    expect(task?.noteId).toBe(noteId);
    expect(await screen.findByText("Tarefa criada.")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Abrir tarefa" })).toBeInTheDocument();
    await waitFor(async () => {
      expect((await db.notes.get(noteId))?.content).toContain(`data-task-id="${task?.id}"`);
    });
  });

  it("opens the linked task from its tag, and the task links back to the note", async () => {
    const note = await createNote({
      title: "Mercado",
      format: "html",
      content: checklist([{ text: "Comprar pão", taskId: "t-pao" }, { text: "Leite" }]),
    });
    await createTask({ id: "t-pao", title: "Comprar pão", noteId: note.id });
    const user = userEvent.setup();
    const router = renderRoute(`/notas/${note.id}`);

    const tags = await screen.findAllByRole("button", { name: "Abrir tarefa" }, { timeout: 3000 });
    expect(tags).toHaveLength(1);
    await user.click(tags[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe("/tarefas/t-pao"));

    const back = await screen.findByRole("link", { name: "Abrir a nota Mercado" });
    expect(back).toHaveTextContent("Da nota");
    expect(back).toHaveAttribute("href", `/notas/${note.id}`);
  });

  it("shows no tag when the linked task was deleted", async () => {
    const note = await createNote({
      title: "Mercado",
      format: "html",
      content: checklist([{ text: "Comprar pão", taskId: "t-gone" }]),
    });
    renderRoute(`/notas/${note.id}`);
    expect(
      await screen.findByRole("textbox", { name: "Conteúdo da nota" }, { timeout: 3000 }),
    ).toHaveTextContent("Comprar pão");
    expect(screen.queryByRole("button", { name: "Abrir tarefa" })).not.toBeInTheDocument();
  });

  it("completes the task when its item is ticked in the note", async () => {
    const note = await createNote({
      title: "Mercado",
      format: "html",
      content: checklist([{ text: "Comprar pão", taskId: "t-pao" }]),
    });
    await createTask({ id: "t-pao", title: "Comprar pão", noteId: note.id });
    const user = userEvent.setup();
    renderRoute(`/notas/${note.id}`);

    await screen.findByRole("button", { name: "Abrir tarefa" }, { timeout: 3000 });
    await user.click(screen.getByRole("checkbox"));
    await waitFor(async () => expect((await db.tasks.get("t-pao"))?.done).toBe(true));
  });

  it("hides the note link on a task whose note is in the trash", async () => {
    const note = await createNote({ title: "Mercado", content: "texto" });
    await createTask({ id: "t-pao", title: "Comprar pão", noteId: note.id });
    await db.notes.update(note.id, { deletedAt: "2026-12-14T13:00:00.000Z" });
    renderRoute("/tarefas/t-pao");
    expect(await screen.findByRole("textbox", { name: "Título da tarefa" })).toBeInTheDocument();
    expect(screen.queryByText("Da nota")).not.toBeInTheDocument();
  });
});
