import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import type { Habit } from "../../data/types";
import { markWelcomeSeen } from "../../lib/welcome";

// 2026-12-16 is a Wednesday; its week starts on Monday 14.
function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function habit(id: string, name: string, fields: Partial<Habit> = {}): Habit {
  return {
    id,
    name,
    schedule: { type: "daily" },
    archived: false,
    createdAt: "2026-11-01T08:00:00-03:00",
    ...fields,
  };
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-16T10:30:00-03:00"));
  markWelcomeSeen();
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Habits page fixes", () => {
  it("shows partial days in the week strip", async () => {
    await db.habits.bulkAdd([habit("a", "Ler"), habit("b", "Correr")]);
    await db.habitLogs.bulkAdd([
      { id: "1", habitId: "a", date: "2026-12-14" },
      { id: "2", habitId: "a", date: "2026-12-15" },
      { id: "3", habitId: "b", date: "2026-12-15" },
    ]);

    renderRoute("/habitos");
    const week = await screen.findByLabelText("Progresso da semana");
    expect(within(week).getByRole("img", { name: "Segunda: 1 de 2 hábitos" })).toBeInTheDocument();
    expect(within(week).getByRole("img", { name: "Terça: 2 de 2 hábitos" })).toHaveClass(
      "bg-accent",
    );
    expect(within(week).getByRole("img", { name: "Quarta: 0 de 2 hábitos" })).toHaveClass(
      "border-accent",
    );
  });

  it("names the habit that owns the longest streak", async () => {
    await db.habits.bulkAdd([habit("a", "Ler"), habit("b", "Correr")]);
    await db.habitLogs.bulkAdd([
      { id: "1", habitId: "b", date: "2026-12-13" },
      { id: "2", habitId: "b", date: "2026-12-14" },
      { id: "3", habitId: "b", date: "2026-12-15" },
      { id: "4", habitId: "a", date: "2026-12-15" },
    ]);

    renderRoute("/habitos");
    const card = (await screen.findByText("Maior sequência")).closest("article");
    if (!card) throw new Error("summary card not found");
    expect(within(card).getByText("3 dias")).toBeInTheDocument();
    expect(within(card).getByText("Correr")).toBeInTheDocument();
  });

  it("moves a weekly habit that met its target to Outros dias", async () => {
    await db.habits.add(habit("w", "Nadar", { schedule: { type: "timesPerWeek", count: 2 } }));
    await db.habitLogs.bulkAdd([
      { id: "1", habitId: "w", date: "2026-12-14" },
      { id: "2", habitId: "w", date: "2026-12-15" },
    ]);

    renderRoute("/habitos");
    const others = await screen.findByRole("region", { name: "Outros dias" });
    expect(within(others).getByText("Meta da semana batida (2 de 2)")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Concluir Nadar" })).not.toBeInTheDocument();
  });

  it("lists open habits first and done ones last", async () => {
    await db.habits.bulkAdd([
      habit("a", "Primeiro", { createdAt: "2026-11-01T08:00:00-03:00" }),
      habit("b", "Segundo", { createdAt: "2026-11-02T08:00:00-03:00" }),
      habit("c", "Terceiro", { createdAt: "2026-11-03T08:00:00-03:00" }),
    ]);
    await db.habitLogs.add({ id: "1", habitId: "a", date: "2026-12-16" });

    renderRoute("/habitos");
    const today = await screen.findByRole("region", { name: "Hábitos de hoje" });
    const names = within(today)
      .getAllByRole("link")
      .map((link) => link.textContent);
    expect(names).toEqual(["Segundo", "Terceiro", "Primeiro"]);
  });
});

describe("Habit detail", () => {
  it("marks a forgotten past day from the month calendar", async () => {
    const user = userEvent.setup();
    await db.habits.add(habit("a", "Ler"));

    renderRoute("/habitos/a");
    await user.click(await screen.findByRole("button", { name: "15 de dezembro: não feito" }));
    await waitFor(async () =>
      expect(await db.habitLogs.where("[habitId+date]").equals(["a", "2026-12-15"]).count()).toBe(
        1,
      ),
    );
    expect(
      await screen.findByRole("button", { name: "15 de dezembro: feito" }),
    ).toBeInTheDocument();
  });

  it("walks back through months down to the habit's first month", async () => {
    const user = userEvent.setup();
    await db.habits.add(habit("a", "Ler")); // created in November

    renderRoute("/habitos/a");
    expect(await screen.findByRole("heading", { name: /dezembro/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próximo mês" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Mês anterior" }));
    expect(await screen.findByRole("heading", { name: /novembro/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mês anterior" })).toBeDisabled();
  });

  it("says when today is not on the habit's schedule", async () => {
    // Wednesday is day 3; this habit runs on Mondays only.
    await db.habits.add(habit("a", "Ler", { schedule: { type: "weekdays", days: [1] } }));

    renderRoute("/habitos/a");
    expect(await screen.findByText("Hoje não está na agenda deste hábito.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Marcar como feito hoje" })).toBeInTheDocument();
  });

  it("keeps an archived habit's calendar read-only", async () => {
    await db.habits.add(habit("a", "Ler", { archived: true }));
    renderRoute("/habitos/a");
    expect(await screen.findByRole("button", { name: "Reativar hábito" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /15 de dezembro/ })).not.toBeInTheDocument();
  });
});
