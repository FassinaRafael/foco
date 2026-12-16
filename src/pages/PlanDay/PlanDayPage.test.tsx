import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createEvent } from "../../data/repositories/eventsRepo";
import { createTask } from "../../data/repositories/tasksRepo";
import { localDateTime } from "../../domain/events";
import { getDayPlannedOn, markDayPlanned } from "../../lib/dayPlanStore";
import { markWelcomeSeen } from "../../lib/welcome";

const TODAY = "2026-12-16";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T10:05:00-03:00`));
  localStorage.clear();
  markWelcomeSeen();
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.useRealTimers();
});

async function seed() {
  const late = await createTask({ title: "Pagar boleto", dueDate: "2026-12-14" });
  const next = await createTask({ title: "Revisar slides", dueDate: "2026-12-18" });
  const loose = await createTask({ title: "Trocar lâmpada" });
  await createTask({ title: "Ler artigo", dueDate: TODAY, dueTime: "13:00" });
  await createEvent({
    title: "Aula",
    start: localDateTime(TODAY, "11:00"),
    end: localDateTime(TODAY, "12:00"),
  });
  return { late, next, loose };
}

describe("Planejar o dia", () => {
  it("offers the plan on Hoje once a day", async () => {
    await seed();
    const user = userEvent.setup();
    renderRoute("/");

    expect(await screen.findByText("1 atrasada · 1 sem data · 1 nos próximos dias")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Agora não" }));
    expect(screen.queryByText("Planejar o dia", { selector: "h2" })).not.toBeInTheDocument();
    expect(getDayPlannedOn()).toBe(TODAY);
  });

  it("does not offer it again on a day already planned", async () => {
    await seed();
    markDayPlanned(TODAY);
    renderRoute("/");
    await screen.findByText("Pagar boleto");
    expect(screen.queryByRole("button", { name: "Agora não" })).not.toBeInTheDocument();
  });

  it("brings checked tasks into today with a free time, and undoes it", async () => {
    const { late, next, loose } = await seed();
    const user = userEvent.setup();
    const router = renderRoute("/planejar");

    // Free from 10:15, around the class and the 13:00 task.
    expect(await screen.findByText("10:15–11:00 · 12:00–13:00 · 13:30–22:00")).toBeVisible();
    // Overdue starts checked.
    expect(screen.getByRole("checkbox", { name: "Pagar boleto entra hoje" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Trocar lâmpada entra hoje" })).not.toBeChecked();

    await user.click(screen.getByRole("checkbox", { name: "Revisar slides entra hoje" }));
    const lateTimes = screen.getByLabelText("Horário de Pagar boleto");
    await user.click(within(lateTimes).getByRole("button", { name: "10:15" }));
    // A time picked for one task is no longer offered to the others.
    const nextTimes = screen.getByLabelText("Horário de Revisar slides");
    expect(within(nextTimes).queryByRole("button", { name: "10:15" })).not.toBeInTheDocument();
    expect(within(nextTimes).getByRole("button", { name: "12:00" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Planejar · 2 tarefas" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(await screen.findByText("2 tarefas no seu dia")).toBeVisible();

    expect(await db.tasks.get(late.id)).toMatchObject({ dueDate: TODAY, dueTime: "10:15" });
    expect((await db.tasks.get(next.id))?.dueDate).toBe(TODAY);
    expect((await db.tasks.get(loose.id))?.dueDate).toBeUndefined();
    expect(getDayPlannedOn()).toBe(TODAY);

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await db.tasks.get(late.id))?.dueDate).toBe("2026-12-14"));
    expect((await db.tasks.get(late.id))?.dueTime).toBeUndefined();
    expect((await db.tasks.get(next.id))?.dueDate).toBe("2026-12-18");
  });

  it("closes with Pronto when nothing is checked", async () => {
    await createTask({ title: "Solta" });
    const user = userEvent.setup();
    const router = renderRoute("/planejar");
    await user.click(await screen.findByRole("button", { name: "Pronto" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(getDayPlannedOn()).toBe(TODAY);
  });
});
