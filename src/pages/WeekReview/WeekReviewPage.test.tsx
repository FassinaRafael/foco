import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createProject } from "../../data/repositories/projectsRepo";
import { createTask } from "../../data/repositories/tasksRepo";
import { markDayPlanned } from "../../lib/dayPlanStore";
import { markWelcomeSeen } from "../../lib/welcome";
import { getWeekReviewedOn, markWeekReviewed } from "../../lib/weekReviewStore";

// Sunday; the week runs from Monday 14 to Sunday 20.
const SUNDAY = "2026-12-20";
const MONDAY = "2026-12-14";
const NEXT_MONDAY = "2026-12-21";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function setToday(day: string) {
  vi.setSystemTime(new Date(`${day}T10:00:00-03:00`));
  markDayPlanned(day);
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  localStorage.clear();
  markWelcomeSeen();
  setToday(SUNDAY);
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.useRealTimers();
});

async function seed() {
  const finished = await createTask({ title: "Enviar currículo" });
  await db.tasks.update(finished.id, { done: true, doneAt: "2026-12-18T15:00:00.000Z" });
  const bill = await createTask({ title: "Pagar boleto", dueDate: "2026-12-15", dueTime: "08:00" });
  const bulb = await createTask({ title: "Trocar lâmpada", dueDate: "2026-12-16" });
  const chapter = await createTask({ title: "Ler capítulo", dueDate: "2026-12-17" });
  const gym = await createTask({
    title: "Treino",
    dueDate: "2026-12-18",
    repeat: { type: "daily", interval: 1 },
  });
  await createTask({ title: "Entregar relatório", dueDate: "2026-12-22", dueTime: "14:00" });
  await createProject({ name: "TCC", area: "faculdade", dueDate: "2026-12-23" });
  await db.focusSessions.add({
    id: "focus-1",
    title: "Estudar",
    startedAt: "2026-12-16T13:00:00.000Z",
    endedAt: "2026-12-16T14:30:00.000Z",
    minutes: 90,
  });
  return { bill, bulb, chapter, gym };
}

describe("Revisão da semana", () => {
  it("is offered on Hoje on Sunday, once a week", async () => {
    await seed();
    const user = userEvent.setup();
    renderRoute("/");

    const card = (await screen.findByRole("heading", { name: "Revisão da semana" })).closest(
      "article",
    );
    expect(card).not.toBeNull();
    expect(
      within(card as HTMLElement).getByText("1 feita · 4 para trás · 2 na semana que vem"),
    ).toBeVisible();
    await user.click(within(card as HTMLElement).getByRole("button", { name: "Agora não" }));
    expect(screen.queryByRole("heading", { name: "Revisão da semana" })).not.toBeInTheDocument();
    expect(getWeekReviewedOn()).toBe(MONDAY);
  });

  it("is not offered on other days, nor again in a reviewed week", async () => {
    await seed();
    markWeekReviewed(MONDAY);
    renderRoute("/");
    await screen.findByRole("heading", { name: "Atrasadas" });
    expect(screen.queryByRole("heading", { name: "Revisão da semana" })).not.toBeInTheDocument();
  });

  it("is not offered on a Thursday", async () => {
    setToday("2026-12-17");
    await seed();
    renderRoute("/");
    await screen.findByRole("heading", { name: "Atrasadas" });
    expect(screen.queryByRole("heading", { name: "Revisão da semana" })).not.toBeInTheDocument();
  });

  it("shows the week and applies the choices, with undo", async () => {
    const { bill, bulb, chapter, gym } = await seed();
    const user = userEvent.setup();
    const router = renderRoute("/semana");

    expect(await screen.findByText("14\u201320 dez")).toBeVisible();
    expect(screen.getByText("1 h 30")).toBeVisible();
    expect(screen.getByText("Enviar currículo")).toBeVisible();
    expect(screen.getByText("Feita sex, 18 dez")).toBeVisible();
    expect(screen.getByText("Entregar relatório")).toBeVisible();
    expect(screen.getByText("Prazo do projeto · Qua, 23 dez")).toBeVisible();

    // A repeating task only moves.
    const gymChoices = screen.getByRole("group", { name: "O que fazer com Treino" });
    expect(
      within(gymChoices)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Manter", "Segunda"]);

    const pick = (title: string, choice: string) =>
      user.click(
        within(screen.getByRole("group", { name: `O que fazer com ${title}` })).getByRole(
          "button",
          { name: choice },
        ),
      );
    await pick("Pagar boleto", "Segunda");
    await pick("Trocar lâmpada", "Sem data");
    await pick("Ler capítulo", "Largar");

    await user.click(screen.getByRole("button", { name: "Revisar · 3 tarefas" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(await screen.findByText("3 tarefas revisadas")).toBeVisible();

    expect(await db.tasks.get(bill.id)).toMatchObject({ dueDate: NEXT_MONDAY, dueTime: "08:00" });
    expect((await db.tasks.get(bulb.id))?.dueDate).toBeUndefined();
    expect(await db.tasks.get(chapter.id)).toBeUndefined();
    expect((await db.tasks.get(gym.id))?.dueDate).toBe("2026-12-18");
    expect(getWeekReviewedOn()).toBe(MONDAY);

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await db.tasks.get(bill.id))?.dueDate).toBe("2026-12-15"));
    expect((await db.tasks.get(bulb.id))?.dueDate).toBe("2026-12-16");
    expect(await db.tasks.get(chapter.id)).toMatchObject({ title: "Ler capítulo" });
  });

  it("closes with Concluir revisão when nothing changes", async () => {
    await seed();
    const user = userEvent.setup();
    const router = renderRoute("/semana");
    await user.click(await screen.findByRole("button", { name: "Concluir revisão" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(getWeekReviewedOn()).toBe(MONDAY);
  });

  it("says when the week is quiet", async () => {
    renderRoute("/semana");
    expect(await screen.findByText(/Semana tranquila/)).toBeVisible();
  });

  it("opens from the Painel", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/painel");
    await user.click(await screen.findByRole("link", { name: "Revisão da semana" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/semana"));
  });
});
