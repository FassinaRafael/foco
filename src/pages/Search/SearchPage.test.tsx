import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createEvent } from "../../data/repositories/eventsRepo";
import { createHabit } from "../../data/repositories/habitsRepo";
import { createNote } from "../../data/repositories/notesRepo";
import { createProject } from "../../data/repositories/projectsRepo";
import { createTask } from "../../data/repositories/tasksRepo";
import { markDayPlanned } from "../../lib/dayPlanStore";
import { markWelcomeSeen } from "../../lib/welcome";
import { markWeekReviewed } from "../../lib/weekReviewStore";

const TODAY = "2026-12-17";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T10:00:00-03:00`));
  localStorage.clear();
  markWelcomeSeen();
  markDayPlanned(TODAY);
  markWeekReviewed(TODAY);
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.useRealTimers();
});

async function seed() {
  const project = await createProject({ name: "Reunião de pais", area: "pessoal" });
  await createTask({ title: "Preparar reunião", dueDate: "2026-12-18", projectId: project.id });
  const done = await createTask({ title: "Ata da reunião" });
  await db.tasks.update(done.id, { done: true });
  await createTask({ title: "Comprar pão", notes: "antes da reuniao" });
  await createNote({ title: "Pauta", content: "<p>Itens da reunião de sexta</p>", format: "html" });
  await createEvent({
    title: "Reunião semanal",
    start: "2026-12-18T14:00:00-03:00",
    end: "2026-12-18T15:00:00-03:00",
    repeat: { type: "weekly", interval: 1, days: [5] },
  });
  await createHabit({ name: "Meditar", schedule: { type: "daily" } });
}

describe("SearchPage", () => {
  it("opens from Hoje with the cursor in the field", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/");
    await user.click(await screen.findByRole("link", { name: "Buscar" }));
    expect(router.state.location.pathname).toBe("/busca");
    expect(await screen.findByRole("searchbox", { name: "Buscar em tudo" })).toHaveFocus();
    expect(
      screen.getByText("Busque por tarefas, notas, projetos, eventos e hábitos."),
    ).toBeInTheDocument();
  });

  it("finds every kind, ignoring accents, in groups with links", async () => {
    await seed();
    renderRoute("/busca?q=reuniao");

    const tasks = await screen.findByRole("region", { name: "Tarefas" });
    const taskLinks = within(tasks).getAllByRole("link");
    // Open tasks with the word in the title first, then done, then a match only in the notes.
    expect(taskLinks.map((link) => link.textContent)).toEqual([
      expect.stringContaining("Preparar reunião"),
      expect.stringContaining("Ata da reunião"),
      expect.stringContaining("Comprar pão"),
    ]);
    expect(taskLinks[0]).toHaveTextContent("Reunião de pais · 18 dez");
    expect(taskLinks[1]).toHaveTextContent("Concluída");
    expect(taskLinks[2]).toHaveTextContent("antes da reuniao");
    expect(within(tasks).getAllByText(/reuni[ãa]o/i, { selector: "mark" }).length).toBeGreaterThan(
      0,
    );

    const notes = screen.getByRole("region", { name: "Notas" });
    expect(within(notes).getByRole("link")).toHaveTextContent("Itens da reunião de sexta");

    const projects = screen.getByRole("region", { name: "Projetos" });
    expect(within(projects).getByRole("link")).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/projetos\//),
    );

    const events = screen.getByRole("region", { name: "Eventos" });
    expect(within(events).getByRole("link")).toHaveTextContent("Repete");
    expect(screen.queryByRole("region", { name: "Hábitos" })).not.toBeInTheDocument();
  });

  it("keeps the query in the address and says when nothing matches", async () => {
    await seed();
    const user = userEvent.setup();
    const router = renderRoute("/busca");
    const field = await screen.findByRole("searchbox", { name: "Buscar em tudo" });
    await user.type(field, "meditar");
    await waitFor(() => expect(router.state.location.search).toBe("?q=meditar"));
    const habits = await screen.findByRole("region", { name: "Hábitos" });
    expect(within(habits).getByRole("link")).toHaveTextContent("Todos os dias");

    await user.clear(field);
    await user.type(field, "xyz");
    expect(await screen.findByText('Nada encontrado para "xyz".')).toBeInTheDocument();
  });

  it("shows five per group and the rest on Ver mais", async () => {
    for (let index = 1; index <= 7; index += 1) await createTask({ title: `Leitura ${index}` });
    const user = userEvent.setup();
    renderRoute("/busca?q=leitura");
    const tasks = await screen.findByRole("region", { name: "Tarefas" });
    expect(within(tasks).getAllByRole("link")).toHaveLength(5);
    await user.click(within(tasks).getByRole("button", { name: "Ver mais (7)" }));
    expect(within(tasks).getAllByRole("link")).toHaveLength(7);
  });
});
