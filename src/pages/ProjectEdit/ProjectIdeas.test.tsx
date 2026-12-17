import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createProject, setProjectSections } from "../../data/repositories/projectsRepo";
import { createTask } from "../../data/repositories/tasksRepo";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Project ideas: description, icon, sections, duplicate and delete", () => {
  it("saves the description, the icon and new sections from the edit form", async () => {
    const user = userEvent.setup();
    const project = await createProject({ name: "TCC", area: "pessoal" });
    const router = renderRoute(`/projetos/${project.id}/editar`);

    await user.type(await screen.findByLabelText("Descrição (opcional)"), "Entregar em junho");
    await user.click(screen.getByRole("button", { name: "Livro" }));
    await user.type(screen.getByLabelText("Nova seção"), "Escrita{Enter}");
    await user.type(screen.getByLabelText("Nova seção"), "Revisão");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await user.click(screen.getByRole("button", { name: "Subir Revisão" }));
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/projetos/${project.id}`));
    const stored = await db.projects.get(project.id);
    expect(stored).toMatchObject({ description: "Entregar em junho", icon: "book" });
    expect(stored?.sections?.map((section) => section.name)).toEqual(["Revisão", "Escrita"]);
    // The detail loads after the redirect and can re-render once its data arrives, replacing the
    // node a findBy* returned; query again on every try. A busy CI runner can take over 1 s.
    await waitFor(() => expect(screen.getByText("Entregar em junho")).toBeInTheDocument(), {
      timeout: 5000,
    });
  });

  it("groups open tasks by section in the detail, loose tasks first", async () => {
    const project = await createProject({ name: "TCC", area: "pessoal" });
    await setProjectSections(project.id, [
      { id: "s1", name: "Escrita" },
      { id: "s2", name: "Vazia" },
    ]);
    await createTask({ title: "Sem seção", projectId: project.id });
    await createTask({ title: "Capítulo 1", projectId: project.id, sectionId: "s1" });

    renderRoute(`/projetos/${project.id}`);
    const writing = await screen.findByRole("region", { name: /Escrita/ });
    expect(within(writing).getByText("Capítulo 1")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: /Tarefas/ })).getByText("Sem seção"));
    expect(screen.queryByRole("region", { name: /Vazia/ })).not.toBeInTheDocument();
  });

  it("cycles a task's section from the task screen", async () => {
    const user = userEvent.setup();
    const project = await createProject({ name: "TCC", area: "pessoal" });
    await setProjectSections(project.id, [{ id: "s1", name: "Escrita" }]);
    const task = await createTask({ title: "Capítulo 1", projectId: project.id });

    renderRoute(`/tarefas/${task.id}`);
    await user.click(await screen.findByRole("button", { name: /Seção/ }));
    await waitFor(async () => expect((await db.tasks.get(task.id))?.sectionId).toBe("s1"));
    await user.click(screen.getByRole("button", { name: /Seção/ }));
    await waitFor(async () => expect((await db.tasks.get(task.id))?.sectionId).toBeUndefined());
  });

  it("duplicates a project and opens the copy", async () => {
    const user = userEvent.setup();
    const project = await createProject({ name: "Cálculo", area: "pessoal" });
    await createTask({ title: "Lista 1", projectId: project.id, dueDate: "2026-12-20" });
    const router = renderRoute(`/projetos/${project.id}/editar`);

    await user.click(await screen.findByRole("button", { name: "Duplicar projeto" }));
    expect(await screen.findByRole("heading", { name: "Cálculo (cópia)" })).toBeInTheDocument();
    expect(router.state.location.pathname).not.toBe(`/projetos/${project.id}`);
    expect(await db.projects.count()).toBe(2);
  });

  it("deletes a project keeping its tasks, and Desfazer brings it back", async () => {
    const user = userEvent.setup();
    const project = await createProject({ name: "TCC", area: "pessoal" });
    const task = await createTask({ title: "Capítulo 1", projectId: project.id });
    const router = renderRoute(`/projetos/${project.id}/editar`);

    await user.click(await screen.findByRole("button", { name: "Excluir projeto" }));
    const sheet = await screen.findByRole("dialog", { name: "Excluir projeto?" });
    expect(within(sheet).getByText(/O projeto tem 1 tarefa/)).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "Excluir e manter as tarefas" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos"));
    expect(await db.projects.get(project.id)).toBeUndefined();
    expect((await db.tasks.get(task.id))?.projectId).toBeUndefined();

    await user.click(await screen.findByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect(await db.projects.get(project.id)).toBeDefined());
    expect((await db.tasks.get(task.id))?.projectId).toBe(project.id);
  });

  it("shows one delete choice when the project has no tasks", async () => {
    const user = userEvent.setup();
    const project = await createProject({ name: "Vazio", area: "pessoal" });
    renderRoute(`/projetos/${project.id}/editar`);
    await user.click(await screen.findByRole("button", { name: "Excluir projeto" }));
    const sheet = await screen.findByRole("dialog", { name: "Excluir projeto?" });
    expect(within(sheet).queryByRole("button", { name: "Excluir e manter as tarefas" })).toBeNull();
    expect(within(sheet).getByRole("button", { name: "Excluir projeto" })).toBeInTheDocument();
  });
});
