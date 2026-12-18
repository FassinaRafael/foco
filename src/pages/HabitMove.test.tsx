import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../app/routes";
import { db } from "../data/db";
import { createEvent } from "../data/repositories/eventsRepo";
import { createHabit } from "../data/repositories/habitsRepo";
import { moveHabitDay } from "../data/repositories/habitMovesRepo";
import { localDateTime } from "../domain/events";
import { markWelcomeSeen } from "../lib/welcome";

// Friday, 18 December 2026 (tests run in America/Sao_Paulo). Academia: Mon, Tue, Thu, Fri.
const FRI = "2026-12-18";
const SAT = "2026-12-19";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${FRI}T10:00:00-03:00`));
  await db.delete();
  await db.open();
  markWelcomeSeen();
});

afterEach(() => {
  vi.useRealTimers();
});

async function academia() {
  return createHabit({
    name: "Academia",
    schedule: { type: "weekdays", days: [1, 2, 4, 5] },
    reminderTime: "17:30",
  });
}

describe("Mudar o dia desta vez", () => {
  it("moves today's habit and its event to Saturday from the habit page", async () => {
    const user = userEvent.setup();
    const habit = await academia();
    const event = await createEvent({
      title: "Academia",
      start: localDateTime(FRI, "18:00"),
      end: localDateTime(FRI, "19:00"),
      habitId: habit.id,
    });
    renderRoute(`/habitos/${habit.id}`);

    await user.click(await screen.findByRole("button", { name: "Mudar o dia desta vez" }));
    const sheet = await screen.findByRole("dialog");
    expect(within(sheet).getByRole("button", { name: /segunda, dia 21, já tem/ })).toBeDisabled();
    expect(within(sheet).getByText("O lembrete das 17:30 vai junto.", { exact: false })).toBeVisible();

    await user.click(within(sheet).getByRole("button", { name: "sábado, dia 19" }));
    await user.click(within(sheet).getByRole("button", { name: "Aumentar início" }));
    await user.click(within(sheet).getByRole("button", { name: "Mover para amanhã" }));

    await waitFor(async () =>
      expect((await db.habits.get(habit.id))?.moves).toEqual([{ from: FRI, to: SAT }]),
    );
    expect((await db.events.get(event.id))?.start).toBe(localDateTime(SAT, "18:15"));
    expect(await screen.findByText("Academia foi para amanhã.")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Voltar para sexta" })).toBeInTheDocument();
    expect(screen.getByText("Hoje foi para amanhã.")).toBeInTheDocument();
  });

  it("shows the moved habit apart on Hoje, not counted", async () => {
    const habit = await academia();
    await moveHabitDay(habit.id, FRI, SAT);
    renderRoute("/");

    const row = await screen.findByRole("link", { name: /Academia\s*Movida para amanhã/ });
    expect(row).toHaveAttribute("href", `/habitos/${habit.id}`);
  });

  it("takes the habit along when the event's date is edited", async () => {
    const user = userEvent.setup();
    const habit = await academia();
    const event = await createEvent({
      title: "Academia",
      start: localDateTime(FRI, "18:00"),
      habitId: habit.id,
    });
    renderRoute(`/agenda/${event.id}`);

    const date = await screen.findByLabelText("Data");
    await user.clear(date);
    await user.type(date, "2026-12-21");
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(
      await screen.findByText("Academia já está em segunda. Escolha outro dia."),
    ).toBeInTheDocument();

    await user.clear(date);
    await user.type(date, SAT);
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(async () =>
      expect((await db.habits.get(habit.id))?.moves).toEqual([{ from: FRI, to: SAT }]),
    );
    expect((await db.events.get(event.id))?.habitMove).toEqual({ from: FRI });
  });
});
