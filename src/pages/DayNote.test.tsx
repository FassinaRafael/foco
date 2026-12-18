import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../app/routes";
import { db } from "../data/db";
import { createHabit, setHabitDone } from "../data/repositories/habitsRepo";
import { createNote } from "../data/repositories/notesRepo";
import { createTask, setTaskDone } from "../data/repositories/tasksRepo";
import { markWelcomeSeen } from "../lib/welcome";

// Wednesday, 16 December 2026 (tests run in America/Sao_Paulo).
const TODAY = "2026-12-16";

function renderRoute(path: string, state?: unknown) {
  const [pathname = path, search = ""] = path.split("?");
  const router = createMemoryRouter(routes, {
    initialEntries: [{ pathname, search: search ? `?${search}` : "", state }],
  });
  render(<RouterProvider router={router} />);
  return router;
}

function at(time: string) {
  vi.setSystemTime(new Date(`${TODAY}T${time}:00-03:00`));
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  at("14:00");
  await db.delete();
  await db.open();
  markWelcomeSeen();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Nota do dia on Hoje", () => {
  it("shows the quiet row during the day, pointing to a new day note", async () => {
    await createTask({ title: "Estudar autômatos", dueDate: TODAY });
    renderRoute("/");

    const row = await screen.findByRole("link", { name: /Anote algo do dia, se quiser/ });
    expect(row).toHaveAttribute("href", `/notas/nova?dia=${TODAY}`);
    expect(screen.queryByText("Dia fechado. Quer anotar como foi?")).not.toBeInTheDocument();
  });

  it("invites in the place of A seguir once the day is closed", async () => {
    const task = await createTask({ title: "Estudar autômatos", dueDate: TODAY });
    await setTaskDone(task.id, true);
    renderRoute("/");

    expect(await screen.findByText("Dia fechado. Quer anotar como foi?")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Escrever a nota do dia" })).toHaveAttribute(
      "href",
      `/notas/nova?dia=${TODAY}`,
    );
  });

  it("invites from 20h even with the day still open, keeping A seguir", async () => {
    at("20:30");
    await createTask({ title: "Lista de testes", dueDate: TODAY });
    renderRoute("/");

    expect(await screen.findByText("Quer anotar como foi o dia?")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Escrever a nota do dia" })).toBeInTheDocument();
    expect(screen.getAllByText("Lista de testes").length).toBeGreaterThan(0);
  });

  it("shows the written note's time and text, with no invitation", async () => {
    at("21:14");
    const task = await createTask({ title: "Estudar autômatos", dueDate: TODAY });
    await setTaskDone(task.id, true);
    const note = await createNote({
      title: "Quarta, 16 de dezembro",
      content: "<p>Dia bom. Fechei a parte de autômatos.</p>",
      format: "html",
      day: TODAY,
    });
    renderRoute("/");

    const link = await screen.findByRole("link", { name: /Nota do dia, editada às 21:14/ });
    expect(link).toHaveAttribute("href", `/notas/${note.id}`);
    expect(link).toHaveTextContent("Dia bom. Fechei a parte de autômatos.");
    expect(screen.queryByText("Dia fechado. Quer anotar como foi?")).not.toBeInTheDocument();
  });
});

describe("Nota do dia in the editor", () => {
  it("writes the day note from Hoje with the date, the summary and no project", async () => {
    at("21:00");
    const user = userEvent.setup();
    const task = await createTask({ title: "Estudar autômatos", dueDate: TODAY });
    await setTaskDone(task.id, true);
    const habit = await createHabit({ name: "Ler 20 páginas", schedule: { type: "daily" } });
    await setHabitDone(habit.id, TODAY, true);
    const router = renderRoute("/");

    await user.click(await screen.findByRole("link", { name: "Escrever a nota do dia" }));

    expect(
      await screen.findByRole("heading", { name: "Quarta, 16 de dezembro" }, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(screen.getByText("Nota do dia")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Vincular projeto" })).not.toBeInTheDocument();
    const summary = await screen.findByRole("region", { name: "Resumo do dia" });
    expect(summary).toHaveTextContent("2 de 2 feitos");
    expect(summary).toHaveTextContent("1 tarefa · 1 hábito");
    expect(within(summary).getByText("Estudar autômatos")).toBeInTheDocument();
    expect(within(summary).getByText("Ler 20 páginas")).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "Conteúdo da nota" }), "Dia bom");
    await waitFor(async () => {
      const [saved] = await db.notes.toArray();
      expect(saved).toMatchObject({ day: TODAY, title: "Quarta, 16 de dezembro" });
      expect(saved?.content).toContain("Dia bom");
    });

    await user.click(screen.getByRole("button", { name: "Voltar para Hoje" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(
      await screen.findByRole("link", { name: /Nota do dia, editada às 21:00: Dia bom/ }),
    ).toBeInTheDocument();
  });

  it("does not keep a day note left without text", async () => {
    const user = userEvent.setup();
    const router = renderRoute(`/notas/nova?dia=${TODAY}`, { returnTo: "/" });

    await user.click(await screen.findByRole("button", { name: "Fixar nota" }, { timeout: 3000 }));
    expect(screen.getByText("Escreva algo para salvar a nota do dia.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Voltar para Hoje" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(await db.notes.count()).toBe(0);
  });

  it("opens the day's note when the day already has one", async () => {
    const note = await createNote({
      title: "Quarta, 16 de dezembro",
      content: "<p>Já escrita</p>",
      format: "html",
      day: TODAY,
    });
    const router = renderRoute(`/notas/nova?dia=${TODAY}`);

    await waitFor(() => expect(router.state.location.pathname).toBe(`/notas/${note.id}`));
    expect(
      await screen.findByRole("heading", { name: "Quarta, 16 de dezembro" }, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(await db.notes.count()).toBe(1);
  });
});

describe("Nota do dia in Notas", () => {
  it("filters day notes under Do dia, apart from Sem projeto", async () => {
    const user = userEvent.setup();
    await createNote({
      title: "Terça, 15 de dezembro",
      content: "Rendeu pouco",
      day: "2026-12-15",
    });
    await createNote({ title: "Ideias soltas", content: "Algo" });
    renderRoute("/notas");

    const filters = await screen.findByRole("group", { name: "Filtrar notas por área" });
    expect(within(filters).getByRole("button", { name: /Sem projeto/ })).toHaveTextContent("1");
    await user.click(within(filters).getByRole("button", { name: /Do dia/ }));

    const card = screen.getByRole("link", { name: /Terça, 15 de dezembro/ });
    expect(card).toHaveTextContent("Nota do dia");
    expect(screen.queryByRole("link", { name: /Ideias soltas/ })).not.toBeInTheDocument();
  });
});
