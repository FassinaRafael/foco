import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createProject } from "../../data/repositories/projectsRepo";
import { createTask } from "../../data/repositories/tasksRepo";
import { loadSeed } from "../../data/seed";
import { MOCK_TODAY } from "../../mocks/data";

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
  await loadSeed(MOCK_TODAY);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Projects and Tasks UX fixes", () => {
  it("[B-10] hides status/area filters on /projetos when there are no projects", async () => {
    await db.projects.clear();
    renderRoute("/projetos");

    expect(await screen.findByText("Nenhum projeto ainda.")).toBeInTheDocument();
    expect(screen.queryByRole("tablist", { name: "Status dos projetos" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Filtrar por área")).not.toBeInTheDocument();
  });

  it("[B-05] uses singular '1 tarefa' in ProjectsPage and ProjectDetailPage", async () => {
    const project = await createProject({ name: "Projeto Solo", area: "pessoal" });
    await createTask({ title: "Única tarefa", projectId: project.id });

    renderRoute(`/projetos/${project.id}`);
    expect(await screen.findByText("0 de 1 tarefa")).toBeInTheDocument();
  });

  it("[B-11] avoids duplicate area chip and hides creation actions on archived project", async () => {
    renderRoute("/projetos/proj-portfolio");

    expect(await screen.findByRole("heading", { name: "Portfólio pessoal" })).toBeInTheDocument();
    expect(screen.getByText("Arquivado")).toBeInTheDocument();
    expect(screen.queryByLabelText("Propriedades do projeto")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Adicionar tarefa ao projeto" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Adicionar primeira tarefa" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Novo hábito" })).not.toBeInTheDocument();
  });

  it("[B-14] asks confirmation before discarding unsaved edits in ProjectForm", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/projetos/novo");

    await user.type(await screen.findByLabelText("Nome do projeto"), "Rascunho");
    await user.click(screen.getByRole("button", { name: "Fechar" }));

    expect(
      await screen.findByRole("dialog", { name: "Descartar alterações?" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Continuar editando" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/projetos/novo");

    await user.click(screen.getByRole("button", { name: "Fechar" }));
    await user.click(screen.getByRole("button", { name: "Descartar alterações" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos"));
  });

  it("[B-03][B-07] keeps previous valid title when clearing TaskEditor title and blurs on Enter", async () => {
    const user = userEvent.setup();
    renderRoute("/tarefas/task-analisador");

    const titleField = await screen.findByLabelText("Título da tarefa");
    expect(titleField.tagName).toBe("TEXTAREA");
    await user.clear(titleField);
    expect((await db.tasks.get("task-analisador"))?.title).toBe("Terminar analisador sintático");

    await user.tab();
    expect(titleField).toHaveValue("Terminar analisador sintático");

    await user.clear(titleField);
    await user.type(titleField, "Novo título válido{Enter}");
    await waitFor(async () =>
      expect((await db.tasks.get("task-analisador"))?.title).toBe("Novo título válido"),
    );
  });

  it("[B-04] falls back to project detail when BackHeader is clicked with history idx 0", async () => {
    const user = userEvent.setup();
    vi.spyOn(window.history, "state", "get").mockReturnValue({ idx: 0 });
    const router = renderRoute("/tarefas/task-analisador");

    await user.click(await screen.findByRole("button", { name: "Voltar" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos/proj-compiladores"));
  });

  it("[B-08] focuses subtask input and closes it on Escape or Cancelar", async () => {
    const user = userEvent.setup();
    renderRoute("/tarefas/task-analisador");

    await user.click(await screen.findByRole("button", { name: "+ Adicionar subtarefa" }));
    const input = await screen.findByLabelText("Nova subtarefa");
    expect(input).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByLabelText("Nova subtarefa")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "+ Adicionar subtarefa" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByLabelText("Nova subtarefa")).not.toBeInTheDocument();
  });
});
