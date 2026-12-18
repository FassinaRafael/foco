import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../app/routes";
import { db } from "../data/db";
import { loadSeed } from "../data/seed";
import { MOCK_TODAY } from "../mocks/data";
import { localDateTime } from "../domain/events";
import { markWelcomeSeen } from "../lib/welcome";
import { createTask, deleteTask, setTaskDone } from "../data/repositories/tasksRepo";
import { focusActions, readFocusSession } from "../lib/focusStore";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(async () => {
  // Fake only Date: Dexie and React still need real timers.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
  await db.delete();
  await db.open();
  await loadSeed(MOCK_TODAY);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Foco pages with the local database", () => {
  it("renders Hoje and persists a task completion", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    expect(await screen.findByText("Segunda, 14 dez · Bom dia")).toBeInTheDocument();
    expect(screen.getByText("3 de 10 feitos")).toBeInTheDocument();
    // The overdue task shows in its list and, as the most urgent one, in "A seguir".
    expect(screen.getAllByText("Enviar relatório semanal")).not.toHaveLength(0);
    expect(screen.getByText("há 2 dias")).toBeInTheDocument();
    expect(screen.getByText("Aula de Compiladores")).toBeInTheDocument();
    expect(screen.getByText("10:30")).toBeInTheDocument(); // now line

    await user.click(
      screen.getByRole("checkbox", { name: "Concluir Terminar analisador sintático" }),
    );
    expect(await screen.findByText("4 de 10 feitos")).toBeInTheDocument();
    expect((await db.tasks.get("task-analisador"))?.done).toBe(true);
  });

  it("adds a task from QuickCapture on Hoje", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Adicionar item rápido" }));
    expect(screen.getByRole("dialog", { name: "Captura rápida" })).toBeInTheDocument();

    await user.type(screen.getByLabelText("Descrição do item"), "Estudar árvores B+");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await screen.findByText("Estudar árvores B+")).toBeInTheDocument();
    expect(screen.getByText("3 de 11 feitos")).toBeInTheDocument();
    expect(await db.tasks.filter((task) => task.title === "Estudar árvores B+").count()).toBe(1);
  });

  it("adds a task without a date and counts it on the Sem data line of Hoje", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Adicionar item rápido" }));
    await user.type(screen.getByLabelText("Descrição do item"), "Trocar o óleo do carro");
    await user.click(screen.getByRole("button", { name: "Sem data" }));
    expect(screen.queryByRole("button", { name: "Horário" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    const saved = await waitFor(async () => {
      const task = await db.tasks.filter((item) => item.title === "Trocar o óleo do carro").first();
      expect(task).toBeDefined();
      return task;
    });
    expect(saved).not.toHaveProperty("dueDate");
    // Not counted in today's progress: Hoje only counts it on the Sem data line.
    expect(screen.getByText("3 de 10 feitos")).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: /^\d+ tarefas? sem data\. Abrir Planejar o dia$/ }),
    ).toBeVisible();
    expect(screen.queryByText("Trocar o óleo do carro")).not.toBeInTheDocument();
  });

  it("removes a task's date and time from its detail", async () => {
    const user = userEvent.setup();
    await db.tasks.update("task-analisador", { dueTime: "14:00" });
    renderRoute("/tarefas/task-analisador");
    await user.click(await screen.findByRole("button", { name: "Remover data" }));
    await waitFor(async () => {
      const task = await db.tasks.get("task-analisador");
      expect(task).not.toHaveProperty("dueDate");
      expect(task).not.toHaveProperty("dueTime");
    });
    expect(await screen.findByText("Sem data")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remover data" })).not.toBeInTheDocument();
  });

  it("filters Projetos by area and status", async () => {
    const user = userEvent.setup();
    renderRoute("/projetos");

    expect(await screen.findByText("Trabalho de Compiladores")).toBeInTheDocument();
    expect(screen.getByText("Dashboard de métricas")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Estágio" }));
    expect(screen.queryByText("Trabalho de Compiladores")).not.toBeInTheDocument();
    expect(screen.getByText("Dashboard de métricas")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Arquivados" }));
    expect(screen.getByText("Nenhum projeto nesta área.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ver todas as áreas" }));
    expect(screen.getByText("Portfólio pessoal")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Ativos" }));
    expect(screen.getByText("Trabalho de Compiladores")).toBeInTheDocument();
  });

  it("renders ProjectDetail with tasks, linked notes, and an empty project", async () => {
    renderRoute("/projetos/proj-compiladores");
    expect(
      await screen.findByRole("heading", { name: "Trabalho de Compiladores" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Gramática da linguagem")).toBeInTheDocument();

    renderRoute("/projetos/proj-portfolio");
    expect(await screen.findByRole("heading", { name: "Portfólio pessoal" })).toBeInTheDocument();
    expect(screen.getByText("Nenhuma tarefa ainda.")).toBeInTheDocument();
  });

  it("creates a project from Projetos", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/projetos");
    await user.click(await screen.findByRole("button", { name: "Novo projeto" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos/novo"));

    const submit = await screen.findByRole("button", { name: "Criar projeto" });
    expect(submit).toBeDisabled();
    await user.type(screen.getByLabelText("Nome do projeto"), "TCC");
    const areas = screen.getByRole("group", { name: "Área" });
    expect(within(areas).getByRole("button", { name: "Faculdade" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(within(areas).getByRole("button", { name: "Estágio" }));
    fireEvent.change(screen.getByLabelText("Prazo (opcional)"), {
      target: { value: "2026-12-30" },
    });
    await user.click(submit);

    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/projetos\/(?!novo)/));
    expect(await screen.findByRole("heading", { name: "TCC" })).toBeInTheDocument();
    const saved = await db.projects.filter((project) => project.name === "TCC").toArray();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ area: "estagio", dueDate: "2026-12-30", status: "active" });
  });

  it("creates a project in a new area and groups it under that area", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/projetos/novo");
    await user.type(await screen.findByLabelText("Nome do projeto"), "Site da banda");
    await user.click(screen.getByRole("button", { name: "Nova área" }));
    await user.type(screen.getByLabelText("Nome da nova área"), "Freelas{Enter}");

    const areas = screen.getByRole("group", { name: "Área" });
    expect(await within(areas).findByRole("button", { name: "Freelas" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    // Enter in the area field must not submit the project form.
    expect(router.state.location.pathname).toBe("/projetos/novo");
    await user.click(screen.getByRole("button", { name: "Criar projeto" }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/projetos\/(?!novo)/));

    const area = await db.areas.filter((item) => item.name === "Freelas").first();
    const saved = await db.projects.filter((project) => project.name === "Site da banda").first();
    expect(saved?.area).toBe(area?.id);

    renderRoute("/projetos");
    expect(await screen.findAllByRole("button", { name: "Freelas" })).not.toHaveLength(0);
    expect(screen.getAllByText("Site da banda").length).toBeGreaterThan(0);
  });

  it("edits a project's name, area and deadline", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/projetos/proj-compiladores");
    await user.click(await screen.findByRole("button", { name: "Editar" }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/projetos/proj-compiladores/editar"),
    );

    const nameInput = await screen.findByLabelText("Nome do projeto");
    expect(nameInput).toHaveValue("Trabalho de Compiladores");
    expect(screen.getByLabelText("Prazo (opcional)")).toHaveValue("2026-12-20");
    await user.clear(nameInput);
    await user.type(nameInput, "Compiladores: entrega final");
    await user.click(screen.getByRole("button", { name: "Pessoal" }));
    await user.click(screen.getByRole("button", { name: "Remover prazo" }));
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos/proj-compiladores"));
    expect(
      await screen.findByRole("heading", { name: "Compiladores: entrega final" }),
    ).toBeInTheDocument();
    const saved = await db.projects.get("proj-compiladores");
    expect(saved).toMatchObject({ name: "Compiladores: entrega final", area: "pessoal" });
    expect(saved).not.toHaveProperty("dueDate");
  });

  it("archives and reactivates a project from its edit screen", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/projetos/proj-compiladores/editar");
    await user.click(await screen.findByRole("button", { name: "Arquivar projeto" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos/proj-compiladores"));
    expect(await screen.findByText("Arquivado")).toBeInTheDocument();
    expect((await db.projects.get("proj-compiladores"))?.status).toBe("archived");

    await router.navigate("/projetos/proj-compiladores/editar");
    await screen.findByRole("heading", { name: "Editar projeto" });
    await user.click(screen.getByRole("button", { name: "Reativar projeto" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos/proj-compiladores"));
    await waitFor(() => expect(screen.queryByText("Arquivado")).not.toBeInTheDocument());
    expect((await db.projects.get("proj-compiladores"))?.status).toBe("active");
  });

  it("searches Notas and opens a note", async () => {
    const user = userEvent.setup();
    renderRoute("/notas");

    expect(await screen.findByText("Gramática da linguagem")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Buscar notas"), "gestora");
    expect(screen.queryByText("Gramática da linguagem")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /1:1 com a gestora/ })).toBeInTheDocument();

    renderRoute("/notas/note-gramatica");
    expect(await screen.findByDisplayValue("Gramática da linguagem")).toBeInTheDocument();
  });

  it("creates a new note only once it has text, and keeps editing it", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/notas/nova");

    const title = await screen.findByLabelText("Título da nota");
    expect(await db.notes.count()).toBe(5);

    await user.type(title, "Plano de estudos");
    await waitFor(() => expect(router.state.location.pathname).not.toBe("/notas/nova"));

    const created = await db.notes.filter((note) => note.title === "Plano de estudos").toArray();
    expect(created).toHaveLength(1);
    expect(router.state.location.pathname).toBe(`/notas/${created[0]?.id}`);
    expect(screen.getByLabelText("Título da nota")).toHaveValue("Plano de estudos");
  });

  it("opens a plain-text note in the rich editor and saves formatted text", async () => {
    const user = userEvent.setup();
    renderRoute("/notas/note-viagem");
    const body = await screen.findByRole("textbox", { name: "Conteúdo da nota" });
    expect(within(body).getByText("Dia 27: chegada").tagName).toBe("P");
    expect(within(body).getByText("Dia 30: volta").tagName).toBe("P");

    // The cursor starts at the top: the first line becomes a list item.
    await user.click(screen.getByRole("button", { name: "Lista com marcadores" }));
    expect(screen.getByRole("button", { name: "Lista com marcadores" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await waitFor(async () => {
      const saved = await db.notes.get("note-viagem");
      expect(saved?.format).toBe("html");
      expect(saved?.content).toMatch(/^<ul><li><p>Dia 27: chegada<\/p><\/li><\/ul><p>Dia 28/);
    });

    renderRoute("/notas");
    expect(await screen.findByText(/Dia 27: chegada/)).toBeInTheDocument();
    expect(screen.queryByText(/<ul>/)).not.toBeInTheDocument();
  });

  it("toggles a habit in HabitDetail and creates a habit in HabitNew", async () => {
    const user = userEvent.setup();
    renderRoute("/habitos");
    expect(await screen.findByRole("link", { name: "Beber 2 L de água" })).toBeInTheDocument();
    expect(screen.getByText("Últimas 12 semanas")).toBeInTheDocument();

    renderRoute("/habitos/habit-leitura");
    expect(await screen.findByRole("heading", { name: "Ler 20 minutos" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Marcar como feito hoje" }));
    expect(await screen.findByRole("button", { name: "Feito hoje" })).toBeInTheDocument();
    expect(
      await db.habitLogs.where("[habitId+date]").equals(["habit-leitura", MOCK_TODAY]).count(),
    ).toBe(1);

    const router = renderRoute("/habitos/novo");
    await user.type(await screen.findByLabelText("Nome do hábito"), "Meditar");
    await user.click(screen.getByRole("button", { name: "Salvar hábito" }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/habitos\/(?!novo)/));
    expect(await db.habits.filter((habit) => habit.name === "Meditar").count()).toBe(1);
  });

  it("edits a habit's name, schedule and reminder", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/habitos/habit-leitura");
    await user.click(await screen.findByRole("button", { name: "Editar" }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/habitos/habit-leitura/editar"),
    );

    const nameInput = await screen.findByLabelText("Nome do hábito");
    expect(nameInput).toHaveValue("Ler 20 minutos");
    expect(screen.getByLabelText("Horário do lembrete")).toHaveValue("22:00");

    await user.clear(nameInput);
    await user.type(nameInput, "Ler 30 minutos");
    await user.click(screen.getByRole("tab", { name: "Dias específicos" }));
    await user.click(screen.getByRole("button", { name: "Domingo" }));
    await user.click(screen.getByRole("switch", { name: "Ativar lembrete" }));
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/habitos/habit-leitura"));
    expect(await screen.findByRole("heading", { name: "Ler 30 minutos" })).toBeInTheDocument();
    const saved = await db.habits.get("habit-leitura");
    expect(saved).toMatchObject({
      name: "Ler 30 minutos",
      schedule: { type: "weekdays", days: [0, 1, 3, 5] },
    });
    expect(saved).not.toHaveProperty("reminderTime");
  });

  it("archives and reactivates a habit, and lists habits not due today", async () => {
    const user = userEvent.setup();
    await db.habits.update("habit-academia", { schedule: { type: "weekdays", days: [2, 4] } });
    renderRoute("/habitos");
    const otherDays = await screen.findByRole("region", { name: "Outros dias" });
    expect(within(otherDays).getByText("Academia")).toBeInTheDocument();
    expect(within(otherDays).getByText("Ter, Qui")).toBeInTheDocument();

    const router = renderRoute("/habitos/habit-agua/editar");
    await user.click(await screen.findByRole("button", { name: "Arquivar hábito" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/habitos/habit-agua"));
    expect(await screen.findByText("Arquivado")).toBeInTheDocument();
    // Archived: no way to check it off (seed has it done today, so the label would be "Feito hoje").
    expect(screen.queryByRole("button", { name: /feito hoje/i })).toBeNull();
    expect((await db.habits.get("habit-agua"))?.archived).toBe(true);

    renderRoute("/habitos");
    const archived = await screen.findByRole("region", { name: "Arquivados" });
    expect(within(archived).getByText("Beber 2 L de água")).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "Concluir Beber 2 L de água" }),
    ).not.toBeInTheDocument();

    renderRoute("/habitos/habit-agua");
    await user.click(await screen.findByRole("button", { name: "Reativar hábito" }));
    expect(await screen.findByRole("button", { name: "Feito hoje" })).toBeInTheDocument();
    expect((await db.habits.get("habit-agua"))?.archived).toBe(false);
  });

  it("deletes a habit with its history and undoes it", async () => {
    const user = userEvent.setup();
    const logs = await db.habitLogs.where("habitId").equals("habit-agua").count();
    expect(logs).toBeGreaterThan(0);

    const router = renderRoute("/habitos/habit-agua/editar");
    await user.click(await screen.findByRole("button", { name: "Excluir hábito" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/habitos"));
    expect(await screen.findByText("Hábito excluído.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Beber 2 L de água" })).not.toBeInTheDocument();
    expect(await db.habitLogs.where("habitId").equals("habit-agua").count()).toBe(0);

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await screen.findByRole("link", { name: "Beber 2 L de água" })).toBeInTheDocument();
    expect(await db.habitLogs.where("habitId").equals("habit-agua").count()).toBe(logs);
  });

  it("creates a habit inside a project and moves it out", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/projetos/proj-compiladores");
    expect(await screen.findByText("Sem hábitos nem anexos.")).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Novo hábito" }));
    await waitFor(() => expect(router.state.location.search).toBe("?projeto=proj-compiladores"));

    await user.type(await screen.findByLabelText("Nome do hábito"), "Revisar 1 tópico");
    const projectGroup = screen.getByRole("group", { name: "Projeto" });
    expect(
      within(projectGroup).getByRole("button", { name: "Trabalho de Compiladores" }),
    ).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Salvar hábito" }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/habitos\/(?!novo)/));
    // The detail links back to the project.
    expect(await screen.findByRole("link", { name: "Trabalho de Compiladores" })).toBeVisible();
    const habit = await db.habits.filter((item) => item.name === "Revisar 1 tópico").first();
    expect(habit?.projectId).toBe("proj-compiladores");

    await router.navigate("/projetos/proj-compiladores");
    expect(await screen.findByRole("link", { name: "Revisar 1 tópico" })).toBeVisible();

    await router.navigate(`/habitos/${habit?.id}/editar`);
    await user.click(
      within(await screen.findByRole("group", { name: "Projeto" })).getByRole("button", {
        name: "Nenhum",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(async () =>
      expect(await db.habits.get(habit?.id ?? "")).not.toHaveProperty("projectId"),
    );
  });

  it("adds a habit to the project from the project's quick capture", async () => {
    const user = userEvent.setup();
    renderRoute("/projetos/proj-dashboard");
    await user.click(await screen.findByRole("button", { name: "Adicionar tarefa ao projeto" }));
    await user.click(screen.getByRole("tab", { name: "Hábito" }));
    await user.type(screen.getByLabelText("Descrição do item"), "Ler 1 PR por dia");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByRole("link", { name: "Ler 1 PR por dia" })).toBeVisible();
    expect(
      (await db.habits.filter((item) => item.name === "Ler 1 PR por dia").first())?.projectId,
    ).toBe("proj-dashboard");
  });

  it("edits TaskDetail and creates the next occurrence of a repeating task", async () => {
    const user = userEvent.setup();
    renderRoute("/tarefas/task-analisador");
    expect(await screen.findByDisplayValue("Terminar analisador sintático")).toBeInTheDocument();
    expect(screen.getByText("Escrever testes da gramática")).toBeInTheDocument();

    renderRoute("/tarefas/task-daily");
    await user.click(await screen.findByRole("checkbox", { name: "Desmarcar Daily do time" }));
    await user.click(await screen.findByRole("checkbox", { name: "Concluir Daily do time" }));
    await waitFor(async () =>
      expect(await db.tasks.where("dueDate").equals("2026-12-15").count()).toBeGreaterThan(0),
    );
    const tomorrow = await db.tasks.where("dueDate").equals("2026-12-15").toArray();
    expect(tomorrow.filter((task) => task.title === "Daily do time")).toHaveLength(1);
  });

  it("sets, changes and removes a task's repetition", async () => {
    const user = userEvent.setup();
    renderRoute("/tarefas/task-analisador");
    const repeatRow = await screen.findByRole("button", { name: /Repetir/ });
    expect(repeatRow).toHaveTextContent("Não");

    // Weekly preselects the due date's weekday (Monday, 2026-12-14).
    await user.click(repeatRow);
    const sheet = await screen.findByRole("dialog", { name: "Repetir tarefa" });
    await user.click(within(sheet).getByRole("button", { name: "Semanal" }));
    expect(within(sheet).getByRole("button", { name: "Segunda" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(within(sheet).getByRole("button", { name: "Quarta" }));
    await user.click(within(sheet).getByRole("button", { name: "Aumentar intervalo" }));
    await user.click(within(sheet).getByRole("button", { name: "Aplicar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => expect(repeatRow).toHaveTextContent("A cada 2 semanas: Seg, Qua"));
    expect((await db.tasks.get("task-analisador"))?.repeat).toEqual({
      type: "weekly",
      interval: 2,
      days: [1, 3],
    });

    // Opening again starts from the saved rule; cancel keeps it.
    await user.click(repeatRow);
    const again = await screen.findByRole("dialog", { name: "Repetir tarefa" });
    expect(within(again).getByRole("button", { name: "Quarta" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(within(again).getByRole("button", { name: "Não repetir" }));
    await user.click(within(again).getByRole("button", { name: "Cancelar" }));
    expect((await db.tasks.get("task-analisador"))?.repeat).toBeDefined();

    await user.click(repeatRow);
    const last = await screen.findByRole("dialog", { name: "Repetir tarefa" });
    await user.click(within(last).getByRole("button", { name: "Não repetir" }));
    await user.click(within(last).getByRole("button", { name: "Aplicar" }));
    await waitFor(() => expect(repeatRow).toHaveTextContent("Não"));
    expect(await db.tasks.get("task-analisador")).not.toHaveProperty("repeat");
  });

  it("starts a repetition today when the task has no date", async () => {
    const user = userEvent.setup();
    await db.tasks.update("task-analisador", { dueDate: undefined });
    renderRoute("/tarefas/task-analisador");
    await user.click(await screen.findByRole("button", { name: /Repetir/ }));
    const sheet = await screen.findByRole("dialog", { name: "Repetir tarefa" });
    await user.click(within(sheet).getByRole("button", { name: "Diário" }));
    expect(within(sheet).getByText("Sem data: a repetição começa hoje.")).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "Aplicar" }));
    await waitFor(async () =>
      expect(await db.tasks.get("task-analisador")).toMatchObject({
        dueDate: MOCK_TODAY,
        repeat: { type: "daily", interval: 1 },
      }),
    );
  });

  it("deletes a task with its subtasks and undoes it from the toast", async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(routes, {
      initialEntries: ["/projetos/proj-compiladores", "/tarefas/task-analisador"],
      initialIndex: 1,
    });
    render(<RouterProvider router={router} />);

    await user.click(await screen.findByRole("button", { name: "Excluir tarefa" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos/proj-compiladores"));
    expect(await screen.findByRole("status")).toHaveTextContent("Tarefa excluída.");
    expect(screen.queryByText("Terminar analisador sintático")).not.toBeInTheDocument();
    expect(await db.tasks.get("task-analisador-testes")).toBeUndefined();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await screen.findByText("Terminar analisador sintático")).toBeInTheDocument();
    expect(await db.tasks.get("task-analisador-testes")).toMatchObject({
      parentId: "task-analisador",
    });
    expect(screen.queryByText("Tarefa excluída.")).not.toBeInTheDocument();
  });

  it("creates events from Hoje, today and on a later day", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/");
    await router.navigate(`/agenda/novo?data=${MOCK_TODAY}&inicio=10%3A45&fim=11%3A15`);

    expect(await screen.findByLabelText("Data")).toHaveValue(MOCK_TODAY);
    expect(screen.getByLabelText("Início")).toHaveValue("10:45");
    expect(screen.getByLabelText("Fim (opcional)")).toHaveValue("11:15");
    await user.type(screen.getByLabelText("Nome do evento"), "Prova de BD");
    fireEvent.change(screen.getByLabelText("Início"), { target: { value: "15:00" } });
    fireEvent.change(screen.getByLabelText("Fim (opcional)"), { target: { value: "14:00" } });
    await user.click(screen.getByRole("button", { name: "Criar evento" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O fim precisa ser depois do início.",
    );

    fireEvent.change(screen.getByLabelText("Fim (opcional)"), { target: { value: "17:00" } });
    await user.click(screen.getByRole("button", { name: "Criar evento" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(await screen.findByRole("link", { name: "Prova de BD, 15:00–17:00" })).toBeVisible();

    // Novo bloco picks another day itself: no separate form.
    await user.click(await screen.findByRole("button", { name: "Novo evento" }));
    const sheet = screen.getByRole("dialog", { name: "Novo bloco" });
    expect(within(sheet).getByText("Hoje")).toBeInTheDocument();
    expect(within(sheet).queryByRole("button", { name: "Mais opções" })).not.toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "Próximo dia" }));
    await user.click(within(sheet).getByRole("button", { name: "Próximo dia" }));
    expect(within(sheet).getByLabelText("Dia")).toHaveValue("2026-12-16");
    expect(within(sheet).getByText("Qua, 16 dez")).toBeInTheDocument();
    fireEvent.change(within(sheet).getByLabelText("Início"), { target: { value: "09:00" } });
    await user.type(within(sheet).getByLabelText("Título do bloco"), "Dentista");
    await user.click(within(sheet).getByRole("button", { name: "Adicionar à agenda" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // Hoje's agenda keeps to today; the next days are one line that opens Agenda.
    expect(
      await screen.findByRole("link", { name: /^Próximos 7 dias · \d+ eventos?$/ }),
    ).toBeVisible();
    await waitFor(async () =>
      expect(await db.events.filter((event) => event.title === "Dentista").count()).toBe(1),
    );
  });

  it("makes an event all day in the full form, and timed again", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/");
    await user.click(await screen.findByRole("link", { name: /^Daily do time, 09:30/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/agenda/event-daily"));

    await user.click(await screen.findByRole("switch", { name: "Dia todo" }));
    expect(screen.queryByLabelText("Início")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(await screen.findByRole("link", { name: /^Daily do time, Dia todo/ })).toBeVisible();
    expect(await db.events.get("event-daily")).toMatchObject({
      allDay: true,
      start: localDateTime(MOCK_TODAY, "00:00"),
    });
    expect(await db.events.get("event-daily")).not.toHaveProperty("end");

    await user.click(screen.getByRole("link", { name: /^Daily do time, Dia todo/ }));
    const allDaySwitch = await screen.findByRole("switch", { name: "Dia todo" });
    expect(allDaySwitch).toHaveAttribute("aria-checked", "true");
    await user.click(allDaySwitch);
    expect(screen.getByLabelText("Início")).toHaveValue("09:00");
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(await screen.findByRole("link", { name: "Daily do time, 09:00" })).toBeVisible();
    expect((await db.events.get("event-daily"))?.allDay).toBeUndefined();
  });

  it("edits an event and deletes it with undo", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/");
    await user.click(await screen.findByRole("link", { name: /^Daily do time, 09:30/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/agenda/event-daily"));

    const name = await screen.findByLabelText("Nome do evento");
    expect(name).toHaveValue("Daily do time");
    expect(screen.getByLabelText("Fim (opcional)")).toHaveValue("09:45");
    await user.clear(name);
    await user.type(name, "Daily");
    await user.click(screen.getByRole("button", { name: "Remover horário de fim" }));
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(await screen.findByRole("link", { name: "Daily, 09:30" })).toBeVisible();
    expect(await db.events.get("event-daily")).not.toHaveProperty("end");

    await user.click(screen.getByRole("link", { name: "Daily, 09:30" }));
    await user.click(await screen.findByRole("button", { name: "Excluir evento" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(await screen.findByText("Evento excluído.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Daily, 09:30" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await screen.findByRole("link", { name: "Daily, 09:30" })).toBeVisible();
  });

  it("welcomes a first open and starts empty, with examples or from a backup", async () => {
    const user = userEvent.setup();
    await db.delete();
    await db.open();
    localStorage.removeItem("foco_welcome_seen_v1");

    renderRoute("/");
    expect(await screen.findByRole("heading", { name: "Boas-vindas ao Foco" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Começar" }));
    expect(await screen.findByText("Nada para hoje. Aproveite ou planeje o amanhã.")).toBeVisible();
    expect(localStorage.getItem("foco_welcome_seen_v1")).toBe("1");

    // Examples: loads the seed and shows the regular Hoje.
    cleanup();
    localStorage.removeItem("foco_welcome_seen_v1");
    renderRoute("/");
    await user.click(await screen.findByRole("button", { name: "Explorar com dados de exemplo" }));
    expect(await screen.findByText("Terminar analisador sintático")).toBeInTheDocument();
    expect(await db.projects.count()).toBe(6);
  });

  it("sends 'Tenho um backup' to Ajustes", async () => {
    const user = userEvent.setup();
    await db.delete();
    await db.open();
    localStorage.removeItem("foco_welcome_seen_v1");

    const router = renderRoute("/");
    await user.click(await screen.findByRole("button", { name: "Tenho um backup" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/ajustes"));
    expect(localStorage.getItem("foco_welcome_seen_v1")).toBe("1");
  });

  it("offers example data in Settings only when the database is empty", async () => {
    const user = userEvent.setup();
    renderRoute("/ajustes");
    expect(await screen.findByRole("heading", { name: "Ajustes" })).toBeInTheDocument();
    expect(screen.getByText(/^Versão 0\.1\.0 · \w+$/)).toBeInTheDocument();
    expect(screen.getByText(/^Publicada em /)).toBeInTheDocument();
    expect(screen.getByText("Tema")).toBeInTheDocument();
    expect(screen.queryByText("Conectar Google Calendar")).not.toBeInTheDocument();
    expect(screen.queryByText("Carregar dados de exemplo")).not.toBeInTheDocument();

    await db.delete();
    await db.open();
    renderRoute("/ajustes");
    await user.click(await screen.findByText("Carregar dados de exemplo"));
    expect(await screen.findByText("Dados de exemplo carregados.")).toBeInTheDocument();
    expect(await db.projects.count()).toBe(6);
  });

  it("renders not-found states for unknown ids", async () => {
    renderRoute("/projetos/inexistente");
    expect(await screen.findByText("Projeto não encontrado.")).toBeInTheDocument();

    renderRoute("/tarefas/inexistente");
    expect(await screen.findByText("Tarefa não encontrada.")).toBeInTheDocument();

    renderRoute("/agenda/inexistente");
    expect(await screen.findByText("Evento não encontrado.")).toBeInTheDocument();

    renderRoute("/notas/inexistente");
    expect(await screen.findByText("Nota não encontrada.")).toBeInTheDocument();
  });
});

describe("Destructive actions", () => {
  it.each([
    ["/tarefas/task-analisador", "Excluir tarefa"],
    ["/agenda/event-daily", "Excluir evento"],
    ["/habitos/habit-agua/editar", "Excluir hábito"],
    ["/ajustes", "Apagar todos os dados"],
  ])("%s shows %s in the danger color", async (path, name) => {
    renderRoute(path);
    expect((await screen.findByRole("button", { name })).className).toContain("text-danger");
  });

  it("confirms erasing everything with a danger button", async () => {
    const user = userEvent.setup();
    renderRoute("/ajustes");

    await user.click(await screen.findByRole("button", { name: "Apagar todos os dados" }));
    expect(screen.getByRole("button", { name: "Apagar tudo" }).className).toContain(
      "bg-danger-fill",
    );
  });

  it("keeps the confirm-new-area icon in the accent color", async () => {
    const user = userEvent.setup();
    renderRoute("/ajustes");
    const section = await screen.findByRole("region", { name: "Áreas dos projetos" });
    await user.click(within(section).getByRole("button", { name: "Nova área" }));
    await user.type(within(section).getByLabelText("Nome da nova área"), "Freelas");
    const confirm = within(section).getByRole("button", { name: "Adicionar área" });
    expect(confirm.className).toContain("text-accent-text");
    expect(confirm.className).not.toContain("text-secondary");
  });

  it("marks the area delete icon in the danger color", async () => {
    renderRoute("/ajustes");
    const buttons = await screen.findAllByRole("button", { name: /^Excluir área / });
    for (const button of buttons) expect(button.className).toContain("text-danger");
  });
});

describe("Hoje done today", () => {
  it("moves a completed overdue task to Concluídas hoje and back", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    const overdue = await screen.findByRole("region", { name: "Atrasadas" });
    expect(screen.getByText("3 de 10 feitos")).toBeInTheDocument();
    await user.click(
      within(overdue).getByRole("checkbox", { name: "Concluir Enviar relatório semanal" }),
    );

    expect(await screen.findByText("4 de 10 feitos")).toBeInTheDocument();
    // The ticked row stays a moment, checked, in its section, then folds away with it.
    expect(
      within(overdue).getByRole("checkbox", { name: "Desmarcar Enviar relatório semanal" }),
    ).toBeChecked();
    await waitFor(
      () => expect(screen.queryByRole("region", { name: "Atrasadas" })).not.toBeInTheDocument(),
      { timeout: 2000 },
    );
    expect(
      screen.getByText("Enviar relatório semanal concluída. Está em Concluídas hoje."),
    ).toBeInTheDocument();
    const done = screen.getByRole("region", { name: "Concluídas hoje" });
    expect(within(done).getByText("2")).toBeInTheDocument(); // count badge
    await user.click(screen.getByRole("button", { name: "Mostrar concluídas hoje (2)" }));
    expect(screen.getByRole("button", { name: "Ocultar concluídas hoje" })).toBeInTheDocument();
    await user.click(
      within(done).getByRole("checkbox", { name: "Desmarcar Enviar relatório semanal" }),
    );

    expect(await screen.findByText("3 de 10 feitos")).toBeInTheDocument();
    expect(
      within(await screen.findByRole("region", { name: "Atrasadas" })).getByText(
        "Enviar relatório semanal",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Enviar relatório semanal reaberta.")).toBeInTheDocument();
  });

  it("keeps the day on screen when everything is done", async () => {
    await Promise.all([db.tasks.clear(), db.habits.clear(), db.events.clear()]);
    const task = await createTask({ title: "Pagar boleto" });
    await setTaskDone(task.id, true);
    renderRoute("/");

    expect(await screen.findByText("Tudo feito por hoje")).toBeInTheDocument();
    expect(
      screen.queryByText("Nada para hoje. Aproveite ou planeje o amanhã."),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Concluídas hoje" })).toBeInTheDocument();
  });
});

describe("Hoje focus session", () => {
  const start = new Date("2026-12-14T10:30:00-03:00").getTime();
  const advanceTo = (minutes: number) => {
    vi.setSystemTime(new Date(start + minutes * 60_000));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
  };

  beforeEach(async () => {
    localStorage.clear();
    await db.events.clear();
  });

  it("focuses on the suggested task, pauses, finishes and completes it", async () => {
    const user = userEvent.setup();
    const task = await createTask({
      title: "Revisar PR",
      dueDate: MOCK_TODAY,
      dueTime: "10:25",
    });
    renderRoute("/");

    const card = await screen.findByRole("region", { name: "Foco" });
    expect(within(card).getByText("A seguir")).toBeInTheDocument();
    expect(within(card).getByText("Revisar PR")).toBeInTheDocument();
    expect(within(card).getByText("Agora · 10:25")).toBeInTheDocument();

    await user.click(within(card).getByRole("button", { name: "Focar" }));
    expect(screen.getByText("Para agora · 10:25 às 10:55")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Duração do foco" })).toHaveAttribute(
      "aria-valuenow",
      "25",
    );
    await user.click(screen.getByRole("button", { name: "Começar foco" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(card).getByText("Em foco")).toBeInTheDocument();
    expect(within(card).getByText("25:00")).toBeInTheDocument();

    advanceTo(1);
    expect(within(card).getByText("24:00")).toBeInTheDocument();

    await user.click(within(card).getByRole("button", { name: "Pausar" }));
    expect(within(card).getByText("Pausado")).toBeInTheDocument();
    advanceTo(26);
    await user.click(within(card).getByRole("button", { name: "Retomar" }));
    expect(within(card).getByText("24:00")).toBeInTheDocument();

    advanceTo(50);
    expect(within(card).getByText("Sessão concluída")).toBeInTheDocument();
    await user.click(within(card).getByRole("button", { name: "Concluir tarefa" }));

    // The completed task moves to "Concluídas hoje".
    const done = await screen.findByRole("region", { name: "Concluídas hoje" });
    await user.click(within(done).getByRole("button", { name: /^Mostrar concluídas hoje/ }));
    expect(within(done).getByRole("checkbox", { name: "Desmarcar Revisar PR" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect((await db.tasks.get(task.id))?.done).toBe(true);
    // The card holds the done moment, then moves on to what comes next.
    expect(within(card).getByText("Foco concluído")).toBeInTheDocument();
    expect(await within(card).findByText("A seguir", {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it("does not offer to complete a task deleted during the session", async () => {
    const user = userEvent.setup();
    const task = await createTask({
      title: "Revisar PR",
      dueDate: MOCK_TODAY,
      dueTime: "10:25",
    });
    renderRoute("/");

    const card = await screen.findByRole("region", { name: "Foco" });
    await user.click(within(card).getByRole("button", { name: "Focar" }));
    await user.click(screen.getByRole("button", { name: "Começar foco" }));
    await deleteTask(task.id);
    await waitFor(() =>
      expect(
        screen.queryByRole("checkbox", { name: "Concluir Revisar PR" }),
      ).not.toBeInTheDocument(),
    );

    advanceTo(25);
    expect(await within(card).findByText("Sessão concluída")).toBeInTheDocument();
    expect(within(card).getByText("Revisar PR")).toBeInTheDocument();
    expect(within(card).queryByRole("button", { name: "Concluir tarefa" })).not.toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "+5 min" })).toBeInTheDocument();

    // A finished session needs no 1 s tick: coming back to the app must not restart it.
    const setIntervalSpy = vi.spyOn(globalThis, "setInterval");
    advanceTo(26);
    expect(setIntervalSpy).not.toHaveBeenCalled();
    setIntervalSpy.mockRestore();

    await user.click(within(card).getByRole("button", { name: "Fechar" }));
    expect(localStorage.getItem("foco_focus_v1")).toBeNull();
  });
});

describe("Task detail focus", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts a focus session from the task and then adjusts it", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Revisar PR" });
    renderRoute(`/tarefas/${task.id}`);

    await user.click(await screen.findByRole("button", { name: "Focar" }));
    expect(screen.getByRole("slider", { name: "Duração do foco" })).toHaveAttribute(
      "aria-valuenow",
      "25",
    );
    await user.click(screen.getByRole("button", { name: "Começar foco" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(readFocusSession()).toMatchObject({ title: "Revisar PR", taskId: task.id });

    await user.click(screen.getByRole("button", { name: "Ajustar foco" }));
    expect(screen.getByRole("button", { name: "Atualizar" })).toBeInTheDocument();
    expect(screen.queryByText(/Substituir a sessão/)).not.toBeInTheDocument();
  });

  it("adjusts with the current duration", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Revisar PR" });
    focusActions.start({ title: "Revisar PR", taskId: task.id, durationMinutes: 40 });
    renderRoute(`/tarefas/${task.id}`);

    await user.click(await screen.findByRole("button", { name: "Ajustar foco" }));
    expect(screen.getByRole("slider", { name: "Duração do foco" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );
  });

  it("warns before replacing the session of another item", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Revisar PR" });
    focusActions.start({ title: "Ler artigo", durationMinutes: 25 });
    renderRoute(`/tarefas/${task.id}`);

    await user.click(await screen.findByRole("button", { name: "Focar" }));
    expect(screen.getByText("Substituir a sessão de Ler artigo?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Substituir foco" }));
    expect(readFocusSession()).toMatchObject({ title: "Revisar PR", taskId: task.id });
  });

  it("closes the sheet when leaving the screen", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Revisar PR" });
    const router = renderRoute(`/tarefas/${task.id}`);

    await user.click(await screen.findByRole("button", { name: "Focar" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await act(() => router.navigate("/notas"));
    expect(await screen.findByRole("heading", { name: "Notas" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the adjust sheet when the session ends elsewhere and keeps it closed", async () => {
    const user = userEvent.setup();
    focusActions.start({ title: "Revisar PR", durationMinutes: 25 });
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Ajustar foco: Revisar PR" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    act(() => focusActions.stop());
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    act(() => focusActions.start({ title: "Ler artigo", durationMinutes: 25 }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("switches to replacing when another session starts while the sheet is open", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Revisar PR" });
    renderRoute(`/tarefas/${task.id}`);

    await user.click(await screen.findByRole("button", { name: "Focar" }));
    act(() => focusActions.start({ title: "Ler artigo", durationMinutes: 25 }));
    expect(screen.getByRole("button", { name: "Substituir foco" })).toBeInTheDocument();
    expect(screen.getByText("Substituir a sessão de Ler artigo?")).toBeInTheDocument();
  });

  it("starts a new session when the adjusted one finishes before confirming", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Revisar PR" });
    focusActions.start({ title: "Revisar PR", taskId: task.id, durationMinutes: 25 });
    const firstId = readFocusSession()?.id;
    renderRoute(`/tarefas/${task.id}`);

    await user.click(await screen.findByRole("button", { name: "Ajustar foco" }));
    vi.setSystemTime(new Date("2026-12-14T11:00:00-03:00"));
    await user.click(screen.getByRole("button", { name: "Atualizar" }));
    const session = readFocusSession();
    expect(session?.id).not.toBe(firstId);
    expect(session).toMatchObject({ taskId: task.id, pausedMs: 0 });
  });

  it("hides the focus button on a done task", async () => {
    const task = await createTask({ title: "Revisar PR" });
    await setTaskDone(task.id, true);
    renderRoute(`/tarefas/${task.id}`);

    expect(await screen.findByDisplayValue("Revisar PR")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Focar" })).not.toBeInTheDocument();
  });
});

describe("Focus pill", () => {
  const start = new Date("2026-12-14T10:30:00-03:00").getTime();
  const pillName = (rest: string) => new RegExp(`^Foco ${rest}`);

  beforeEach(() => {
    localStorage.clear();
  });

  it("follows the session outside Hoje and leads back to it", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Revisar PR" });
    focusActions.start({ title: "Revisar PR", taskId: task.id, durationMinutes: 25 });
    renderRoute(`/tarefas/${task.id}`);

    const pill = await screen.findByRole("link", {
      name: "Foco em andamento: Revisar PR, 25 minutos restantes. Abrir Hoje",
    });
    expect(pill).toHaveTextContent("25:00");

    vi.setSystemTime(new Date(start + 60_000));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(pill).toHaveTextContent("24:00"));

    await user.click(pill);
    expect(await screen.findByRole("region", { name: "Foco" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: pillName("em andamento") })).not.toBeInTheDocument();
  });

  it("shows a paused session on a tab screen", async () => {
    focusActions.start({ title: "Ler artigo", durationMinutes: 25 });
    focusActions.pause();
    renderRoute("/notas");

    const pill = await screen.findByRole("link", { name: pillName("pausado") });
    expect(pill).toHaveTextContent("Pausado · 25:00 · Ler artigo");
  });

  it("makes room for the pill below the content on screens without tabs", async () => {
    const task = await createTask({ title: "Revisar PR" });
    focusActions.start({ title: "Revisar PR", taskId: task.id, durationMinutes: 25 });
    renderRoute(`/tarefas/${task.id}`);

    await screen.findByRole("link", { name: pillName("em andamento") });
    expect(screen.getByRole("main").className).toContain("var(--spacing-fab)");
  });

  it("turns Ajustar foco back into Focar when the session finishes", async () => {
    const task = await createTask({ title: "Revisar PR" });
    focusActions.start({ title: "Revisar PR", taskId: task.id, durationMinutes: 25 });
    renderRoute(`/tarefas/${task.id}`);

    expect(await screen.findByRole("button", { name: "Ajustar foco" })).toBeInTheDocument();
    // No visibility change: the button must notice the finish on its own clock.
    vi.setSystemTime(new Date(start + 26 * 60_000));
    expect(
      await screen.findByRole("button", { name: "Focar" }, { timeout: 2500 }),
    ).toBeInTheDocument();
  });

  it("is absent without a session", async () => {
    renderRoute("/notas");
    expect(await screen.findByRole("heading", { name: "Notas" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Foco / })).not.toBeInTheDocument();
  });
});

describe("Hoje quick block", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("creates an event from Novo evento on Hoje, moving the start with − and +", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Novo evento" }));
    const sheet = screen.getByRole("dialog", { name: "Novo bloco" });
    expect(within(sheet).getByText("10:45–11:15 · 30 min")).toBeInTheDocument();
    expect(within(sheet).getByLabelText("Início")).toHaveValue("10:45");
    expect(within(sheet).getByLabelText("Fim")).toHaveValue("11:15");
    expect(within(sheet).getByRole("button", { name: "Adicionar à agenda" })).toBeDisabled();

    const suggestion = within(sheet).getAllByRole("button", { name: /^Usar / })[0]!;
    const title = suggestion.textContent ?? "";
    await user.click(suggestion);
    expect(within(sheet).getByLabelText("Título do bloco")).toHaveValue(title);

    const later = within(sheet).getByRole("button", { name: "Início 15 minutos depois" });
    await user.click(later);
    await user.click(later);
    expect(within(sheet).getByText("11:15–11:45 · 30 min")).toBeInTheDocument();
    expect(within(sheet).getByLabelText("Fim")).toHaveValue("11:45");

    await user.click(within(sheet).getByRole("button", { name: "Fim 15 minutos depois" }));
    expect(within(sheet).getByText("11:15–12:00 · 45 min")).toBeInTheDocument();

    await user.click(within(sheet).getByRole("button", { name: "Adicionar à agenda" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await screen.findByRole("link", { name: `${title}, 11:15–12:00` })).toBeInTheDocument();
  });

  it("creates an all-day event and an event without an end from Novo evento on Hoje", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Novo evento" }));
    let sheet = screen.getByRole("dialog", { name: "Novo bloco" });
    expect(within(sheet).getByRole("radio", { name: "Com fim" })).toBeChecked();
    await user.click(within(sheet).getByRole("radio", { name: "Dia todo" }));
    expect(within(sheet).queryByLabelText("Início")).not.toBeInTheDocument();
    expect(within(sheet).queryByLabelText("Fim")).not.toBeInTheDocument();
    expect(within(sheet).queryByText("Livre")).not.toBeInTheDocument();
    await user.type(within(sheet).getByLabelText("Título do bloco"), "Plantão");
    await user.click(within(sheet).getByRole("button", { name: "Adicionar à agenda" }));
    expect(await screen.findByRole("link", { name: /^Plantão, Dia todo/ })).toBeInTheDocument();
    const allDay = (await db.events.toArray()).find((event) => event.title === "Plantão");
    expect(allDay).toMatchObject({ allDay: true });
    expect(allDay?.end).toBeUndefined();

    await user.click(screen.getByRole("button", { name: "Novo evento" }));
    sheet = screen.getByRole("dialog", { name: "Novo bloco" });
    await user.click(within(sheet).getByRole("radio", { name: "Sem fim" }));
    expect(within(sheet).getByLabelText("Início")).toHaveValue("10:45");
    expect(within(sheet).queryByLabelText("Fim")).not.toBeInTheDocument();
    expect(within(sheet).getByText("10:45 · sem fim")).toBeInTheDocument();
    await user.type(within(sheet).getByLabelText("Título do bloco"), "Ligar para a clínica");
    await user.click(within(sheet).getByRole("button", { name: "Adicionar à agenda" }));
    expect(
      await screen.findByRole("link", { name: /^Ligar para a clínica, 10:45/ }),
    ).toBeInTheDocument();
    const open = (await db.events.toArray()).find((e) => e.title === "Ligar para a clínica");
    expect(open?.end).toBeUndefined();
    expect(open?.allDay).toBeUndefined();
  });

  it("says Livre, or which event the block overlaps after typing a time", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Novo evento" }));
    const sheet = screen.getByRole("dialog", { name: "Novo bloco" });
    expect(within(sheet).getByText("Livre")).toBeInTheDocument();

    fireEvent.change(within(sheet).getByLabelText("Início"), { target: { value: "13:00" } });
    expect(within(sheet).getByText("13:00–13:30 · 30 min")).toBeInTheDocument();
    expect(within(sheet).getByText("Bate com Aula de Compiladores")).toBeInTheDocument();
    expect(within(sheet).queryByText("Livre")).not.toBeInTheDocument();
  });
});

describe("Hoje focus and quick block failures", () => {
  const start = new Date("2026-12-14T10:30:00-03:00").getTime();
  const advanceTo = (minutes: number) => {
    vi.setSystemTime(new Date(start + minutes * 60_000));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
  };

  beforeEach(async () => {
    localStorage.clear();
    await db.events.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps the quick block open with its title when saving fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(db.events, "add").mockRejectedValueOnce(new Error("disk full"));
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Novo evento" }));
    const sheet = screen.getByRole("dialog", { name: "Novo bloco" });
    await user.type(within(sheet).getByLabelText("Título do bloco"), "Ler artigo");
    await user.click(within(sheet).getByRole("button", { name: "Adicionar à agenda" }));

    expect(await screen.findByText("Não foi possível criar o evento.")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Novo bloco" })).toBeInTheDocument();
    expect(screen.getByLabelText("Título do bloco")).toHaveValue("Ler artigo");
  });

  it("creates the block only once on a double submit", async () => {
    const user = userEvent.setup();
    let release: () => void = () => {};
    const realAdd = db.events.add.bind(db.events);
    const add = vi.spyOn(db.events, "add").mockImplementation(
      (event) =>
        new Promise((resolve) => {
          release = () => resolve(realAdd(event));
        }) as ReturnType<typeof realAdd>,
    );
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Novo evento" }));
    const sheet = screen.getByRole("dialog", { name: "Novo bloco" });
    await user.type(within(sheet).getByLabelText("Título do bloco"), "Ler artigo");
    const submit = within(sheet).getByRole("button", { name: "Adicionar à agenda" });
    fireEvent.click(submit);
    fireEvent.click(submit);
    act(() => release());

    expect(
      await screen.findByRole("link", { name: "Ler artigo, 10:45–11:15" }),
    ).toBeInTheDocument();
    expect(add).toHaveBeenCalledTimes(1);
  });

  it("highlights the first block of an empty day", async () => {
    const user = userEvent.setup();
    await db.delete();
    await db.open();
    markWelcomeSeen();
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Novo evento" }));
    const sheet = screen.getByRole("dialog", { name: "Novo bloco" });
    await user.type(within(sheet).getByLabelText("Título do bloco"), "Ler artigo");
    await user.click(within(sheet).getByRole("button", { name: "Adicionar à agenda" }));

    const link = await screen.findByRole("link", { name: "Ler artigo, 10:45–11:15" });
    expect(link.closest(".animate-row-in")).not.toBeNull();
  });

  it("keeps the finished session and warns when completing the task fails", async () => {
    const user = userEvent.setup();
    await createTask({
      title: "Revisar PR",
      dueDate: MOCK_TODAY,
      dueTime: "10:25",
    });
    renderRoute("/");

    const card = await screen.findByRole("region", { name: "Foco" });
    await user.click(within(card).getByRole("button", { name: "Focar" }));
    await user.click(screen.getByRole("button", { name: "Começar foco" }));
    advanceTo(25);
    expect(within(card).getByText("Sessão concluída")).toBeInTheDocument();

    vi.spyOn(db.tasks, "update").mockRejectedValueOnce(new Error("disk full"));
    await user.click(within(card).getByRole("button", { name: "Concluir tarefa" }));
    expect(await screen.findByText("Não foi possível concluir a tarefa.")).toBeInTheDocument();
    expect(within(card).getByText("Sessão concluída")).toBeInTheDocument();
  });

  it("keeps the focus sheet open when the day becomes empty", async () => {
    const user = userEvent.setup();
    await db.delete();
    await db.open();
    markWelcomeSeen();
    const task = await createTask({ title: "Única tarefa", dueDate: MOCK_TODAY });
    renderRoute("/");

    const card = await screen.findByRole("region", { name: "Foco" });
    await user.click(within(card).getByRole("button", { name: "Focar" }));
    await user.click(screen.getByRole("button", { name: "Começar foco" }));
    await user.click(screen.getByRole("button", { name: "Ajustar foco: Única tarefa" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await deleteTask(task.id);
    expect(
      await screen.findByText("Nada para hoje. Aproveite ou planeje o amanhã."),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
