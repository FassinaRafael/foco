import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createEvent } from "../../data/repositories/eventsRepo";
import { createTask } from "../../data/repositories/tasksRepo";
import { markDayPlanned } from "../../lib/dayPlanStore";
import { markWeekReviewed } from "../../lib/weekReviewStore";
import { markWelcomeSeen } from "../../lib/welcome";

const TODAY = "2026-12-17";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T17:50:00-03:00`));
  localStorage.clear();
  markDayPlanned(TODAY);
  markWeekReviewed(TODAY);
  markWelcomeSeen();
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Focar shows what to do now", () => {
  it("opens on the task fitted for now, with the free time and what comes after", async () => {
    const user = userEvent.setup();
    await createTask({ title: "Lista de autômatos", dueDate: TODAY, dueTime: "17:50" });
    await createTask({ title: "Ler capítulo de testes", dueDate: TODAY, dueTime: "19:40" });
    await createEvent({
      title: "Academia",
      start: `${TODAY}T18:30:00-03:00`,
      end: `${TODAY}T19:30:00-03:00`,
    });
    renderRoute("/");

    const card = await screen.findByRole("region", { name: "Foco" });
    await user.click(within(card).getByRole("button", { name: "Focar" }));
    const sheet = screen.getByRole("dialog", { name: "Foco: Lista de autômatos" });
    expect(within(sheet).getByText("Para agora · 17:50 às 18:20")).toBeInTheDocument();
    expect(within(sheet).getByText("40 min livres até Academia, às 18:30")).toBeInTheDocument();
    expect(within(sheet).getByText("Depois: Academia, 18:30")).toBeInTheDocument();
    expect(within(sheet).getByRole("slider", { name: "Duração do foco" })).toHaveAttribute(
      "aria-valuenow",
      "30",
    );
  });

  it("Já concluí marks the task done and pulls the next one, with a way back", async () => {
    const user = userEvent.setup();
    const first = await createTask({
      title: "Lista de autômatos",
      dueDate: TODAY,
      priority: "high",
    });
    await createTask({ title: "Responder o e-mail", dueDate: TODAY });
    renderRoute("/?focar=1");

    await screen.findByRole("dialog", { name: "Foco: Lista de autômatos" });
    await user.click(screen.getByRole("button", { name: "Já concluí" }));
    expect(
      await screen.findByRole("dialog", { name: "Foco: Responder o e-mail" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Lista de autômatos concluída")).toBeInTheDocument();
    expect((await db.tasks.get(first.id))?.done).toBe(true);

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(
      await screen.findByRole("dialog", { name: "Foco: Lista de autômatos" }),
    ).toBeInTheDocument();
    expect((await db.tasks.get(first.id))?.done).toBe(false);
  });

  it("Agora não passes over the suggestion without changing the day", async () => {
    const user = userEvent.setup();
    const first = await createTask({
      title: "Lista de autômatos",
      dueDate: TODAY,
      priority: "high",
    });
    renderRoute("/?focar=1");

    await screen.findByRole("dialog", { name: "Foco: Lista de autômatos" });
    await user.click(screen.getByRole("button", { name: "Agora não" }));
    expect(await screen.findByRole("dialog", { name: "Foco: Foco" })).toBeInTheDocument();
    expect(screen.getByText("Nada mais para agora")).toBeInTheDocument();
    const stored = await db.tasks.get(first.id);
    expect(stored).toMatchObject({ done: false, dueDate: TODAY });
    expect(stored?.dueTime).toBeUndefined();
  });

  it("offers a free session and Planejar o dia when nothing is left for now", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/?focar=1");

    await screen.findByRole("dialog", { name: "Foco: Foco" });
    expect(screen.getByText("Nada para agora")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Já concluí" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Planejar o dia" }));
    expect(router.state.location.pathname).toBe("/planejar");
  });
});
