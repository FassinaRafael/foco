import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createEvent } from "../../data/repositories/eventsRepo";
import { createTask, planTasksForDay } from "../../data/repositories/tasksRepo";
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
    // The overdue task shows in its list and in "A seguir".
    await screen.findAllByText("Pagar boleto");
    expect(screen.queryByRole("button", { name: "Agora não" })).not.toBeInTheDocument();
  });

  it("fits checked tasks into the free time, with their duration, and undoes it", async () => {
    const { late, next, loose } = await seed();
    const user = userEvent.setup();
    const router = renderRoute("/planejar");

    // Free from 10:15, around the class and the 13:00 task.
    expect(await screen.findByText("10:15–11:00 · 12:00–13:00 · 13:30–22:00")).toBeVisible();
    // Overdue starts checked.
    expect(screen.getByRole("checkbox", { name: "Pagar boleto entra hoje" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Trocar lâmpada entra hoje" })).not.toBeChecked();

    await user.click(screen.getByRole("checkbox", { name: "Revisar slides entra hoje" }));
    await user.click(screen.getByRole("button", { name: "Aumentar duração de Revisar slides" }));
    expect(screen.getByText("2 tarefas · 1 h 15")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Encaixar no dia" }));

    // 30 min from now; 45 min don't fit before the class, so after it, with 10 min of rest.
    const slides = await screen.findByRole("button", {
      name: "Revisar slides, 12:10–12:55. Mudar horário",
    });
    expect(
      screen.getByRole("button", { name: "Pagar boleto, 10:05–10:35. Mudar horário" }),
    ).toBeVisible();
    expect(screen.getByText("Aula")).toBeVisible();

    await user.click(slides);
    const times = screen.getByRole("group", { name: "Horário de Revisar slides" });
    expect(within(times).queryByRole("button", { name: "12:10" })).not.toBeInTheDocument();
    await user.click(within(times).getByRole("button", { name: "13:40" }));
    expect(
      screen.getByRole("button", { name: "Revisar slides, 13:40–14:25. Mudar horário" }),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Confirmar · 2 tarefas" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(await screen.findByText("2 tarefas no seu dia")).toBeVisible();

    expect(await db.tasks.get(late.id)).toMatchObject({
      dueDate: TODAY,
      dueTime: "10:05",
      minutes: 30,
      fitted: TODAY,
    });
    // A time picked by hand is the person's: the foco won't move it.
    const picked = await db.tasks.get(next.id);
    expect(picked).toMatchObject({ dueDate: TODAY, dueTime: "13:40", minutes: 45 });
    expect(picked?.fitted).toBeUndefined();
    expect((await db.tasks.get(loose.id))?.dueDate).toBeUndefined();
    expect(getDayPlannedOn()).toBe(TODAY);

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await db.tasks.get(late.id))?.dueDate).toBe("2026-12-14"));
    expect((await db.tasks.get(late.id))?.dueTime).toBeUndefined();
    expect((await db.tasks.get(next.id))?.dueDate).toBe("2026-12-18");
  });

  it("offers today's loose tasks too, already checked", async () => {
    await createTask({ title: "Responder e-mail", dueDate: TODAY });
    renderRoute("/planejar");
    expect(
      await screen.findByRole("checkbox", { name: "Responder e-mail entra hoje" }),
    ).toBeChecked();
    expect(screen.getByText("Hoje, sem horário")).toBeVisible();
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

describe("Encaixar o dia: when the day runs late", () => {
  it("moves the fitted tasks from now, says so on Hoje, and undoes it", async () => {
    const a = await createTask({ title: "Estudar grafos" });
    const b = await createTask({ title: "Lavar louça" });
    await planTasksForDay(
      [
        { id: a.id, dueTime: "09:00", minutes: 30, fitted: true },
        { id: b.id, dueTime: "10:30", minutes: 30, fitted: true },
      ],
      TODAY,
    );
    markDayPlanned(TODAY);
    const user = userEvent.setup();
    renderRoute("/");

    // At 10:05, "Estudar grafos" (09:00–09:30) is still open.
    expect(await screen.findByText("Reorganizei seu dia")).toBeVisible();
    expect(
      screen.getByText("2 tarefas com novo horário · Estudar grafos agora às 10:05"),
    ).toBeVisible();
    expect((await db.tasks.get(a.id))?.dueTime).toBe("10:05");
    expect((await db.tasks.get(b.id))?.dueTime).toBe("10:45");

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await screen.findByText("Voltei os horários. Hoje não mexo mais neles.")).toBeVisible();
    await waitFor(async () => expect((await db.tasks.get(a.id))?.dueTime).toBe("09:00"));
    expect((await db.tasks.get(b.id))?.dueTime).toBe("10:30");
    expect(screen.queryByText("Reorganizei seu dia")).not.toBeInTheDocument();
  });

  it("says what didn't fit, and moves it to tomorrow", async () => {
    vi.setSystemTime(new Date(`${TODAY}T21:30:00-03:00`));
    const a = await createTask({ title: "Estudar grafos" });
    await planTasksForDay([{ id: a.id, dueTime: "20:00", minutes: 60, fitted: true }], TODAY);
    markDayPlanned(TODAY);
    const user = userEvent.setup();
    renderRoute("/");

    expect(await screen.findByText("Estudar grafos não coube hoje")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Passar para amanhã" }));
    expect(await screen.findByText("Passou para amanhã")).toBeVisible();
    const moved = await db.tasks.get(a.id);
    expect(moved?.dueDate).toBe("2026-12-17");
    expect(moved?.dueTime).toBeUndefined();
    expect(moved?.minutes).toBe(60);
  });
});
