import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import type { Habit } from "../../data/types";
import { markWelcomeSeen } from "../../lib/welcome";

const TODAY = "2026-12-16";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const water: Habit = {
  id: "w",
  name: "Água",
  schedule: { type: "daily" },
  goal: { amount: 3, unit: "copos" },
  archived: false,
  createdAt: "2026-11-01T08:00:00-03:00",
};

async function todayState() {
  const count = await db.habitCounts.where("[habitId+date]").equals(["w", TODAY]).first();
  const done = (await db.habitLogs.where("[habitId+date]").equals(["w", TODAY]).count()) > 0;
  return { count: count?.count ?? 0, done };
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T10:30:00-03:00`));
  markWelcomeSeen();
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("habits with a daily goal", () => {
  it("creates a habit with a goal from the form", async () => {
    const user = userEvent.setup();
    renderRoute("/habitos/novo");
    await user.type(await screen.findByLabelText("Nome do hábito"), "Água");
    await user.click(screen.getByRole("switch", { name: "Contar quantidade" }));
    await user.click(screen.getByRole("button", { name: "Diminuir meta diária" }));
    await user.type(screen.getByLabelText("Unidade (opcional)"), "copos");
    await user.click(screen.getByRole("button", { name: "Salvar hábito" }));

    await waitFor(async () => {
      const [habit] = await db.habits.toArray();
      expect(habit?.goal).toEqual({ amount: 7, unit: "copos" });
    });
  });

  it("counts up from the list until the goal, then undoes one", async () => {
    const user = userEvent.setup();
    await db.habits.add(water);
    renderRoute("/habitos");

    await user.click(
      await screen.findByRole("button", { name: "Adicionar 1 em Água (0 de 3 copos)" }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Adicionar 1 em Água (1 de 3 copos)" }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Adicionar 1 em Água (2 de 3 copos)" }),
    );
    await waitFor(async () => expect(await todayState()).toEqual({ count: 3, done: true }));
    expect(await screen.findByText("3 de 3 copos · 1 dia")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Desfazer 1 em Água (3 de 3 copos)" }));
    await waitFor(async () => expect(await todayState()).toEqual({ count: 2, done: false }));
  });

  it("uses a − / + counter in the detail that can go past the goal", async () => {
    const user = userEvent.setup();
    await db.habits.add(water);
    await db.habitCounts.add({ id: "c", habitId: "w", date: TODAY, count: 3 });
    await db.habitLogs.add({ id: "l", habitId: "w", date: TODAY });
    renderRoute("/habitos/w");

    expect(await screen.findByText("Meta do dia batida")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Feito hoje" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Aumentar contagem de hoje" }));
    await waitFor(async () => expect(await todayState()).toEqual({ count: 4, done: true }));

    await user.click(screen.getByRole("button", { name: "Diminuir contagem de hoje" }));
    await user.click(await screen.findByRole("button", { name: "Diminuir contagem de hoje" }));
    await waitFor(async () => expect(await todayState()).toEqual({ count: 2, done: false }));
    expect(await screen.findByText("Falta 1")).toBeInTheDocument();
  });

  it("fills the goal when a day is marked from the calendar", async () => {
    const user = userEvent.setup();
    await db.habits.add(water);
    renderRoute("/habitos/w");

    await user.click(await screen.findByRole("button", { name: "15 de dezembro: não feito" }));
    await waitFor(async () => {
      const count = await db.habitCounts
        .where("[habitId+date]")
        .equals(["w", "2026-12-15"])
        .first();
      expect(count?.count).toBe(3);
    });
  });
});
