import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createEvent } from "../../data/repositories/eventsRepo";
import { createHabit } from "../../data/repositories/habitsRepo";
import type { Habit } from "../../data/types";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

let gym: Habit;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00")); // a Monday
  await db.delete();
  await db.open();
  gym = await createHabit({ name: "Academia", schedule: { type: "weekdays", days: [1, 3, 5] } });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("habit blocks in the agenda", () => {
  it("reserves a block from the habit's page, named after it and on its days", async () => {
    const user = userEvent.setup();
    const router = renderRoute(`/habitos/${gym.id}`);

    await user.click(await screen.findByRole("button", { name: "Reservar horário na Agenda" }));
    expect(router.state.location.pathname).toBe("/agenda/novo");

    expect(await screen.findByLabelText("Nome do evento")).toHaveValue("Academia");
    const habitGroup = screen.getByRole("group", { name: "Hábito" });
    expect(within(habitGroup).getByRole("button", { name: "Academia" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /Repetir.*Seg, Qua, Sex/ })).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Início"));
    await user.type(screen.getByLabelText("Início"), "18:00");
    await user.type(screen.getByLabelText("Fim (opcional)"), "19:00");
    await user.click(screen.getByRole("button", { name: "Criar evento" }));

    await waitFor(async () => expect(await db.events.count()).toBe(1));
    const [event] = await db.events.toArray();
    expect(event).toMatchObject({
      title: "Academia",
      habitId: gym.id,
      repeat: { type: "weekly", interval: 1, days: [1, 3, 5] },
    });
  });

  it("marks the habit done on the block's day from the event details, and undoes it", async () => {
    await createEvent({
      title: "Academia",
      start: "2026-12-14T07:00:00-03:00",
      end: "2026-12-14T08:00:00-03:00",
      habitId: gym.id,
    });
    const user = userEvent.setup();
    renderRoute("/agenda?data=2026-12-14");

    await user.click(await screen.findByRole("button", { name: /^Academia,.*, hábito$/ }));
    const dialog = await screen.findByRole("dialog", { name: "Academia" });
    await user.click(within(dialog).getByRole("button", { name: "Marcar como feito" }));

    await waitFor(async () =>
      expect(
        await db.habitLogs.where("[habitId+date]").equals([gym.id, "2026-12-14"]).count(),
      ).toBe(1),
    );
    const done = await within(dialog).findByRole("button", { name: "Feito" });
    expect(done).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /^Academia,.*, hábito feito$/ })).toBeInTheDocument();

    await user.click(done);
    await waitFor(async () => expect(await db.habitLogs.count()).toBe(0));
  });

  it("waits for the day before a future block can mark the habit", async () => {
    await createEvent({
      title: "Academia",
      start: "2026-12-16T07:00:00-03:00",
      end: "2026-12-16T08:00:00-03:00",
      habitId: gym.id,
    });
    const user = userEvent.setup();
    renderRoute("/agenda?data=2026-12-16");

    await user.click(await screen.findByRole("button", { name: /^Academia,.*, hábito$/ }));
    const dialog = await screen.findByRole("dialog", { name: "Academia" });
    expect(within(dialog).getByText("Marca no dia")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Marcar como feito" })).toBeNull();
  });

  it("reads a block whose habit was deleted as an ordinary event", async () => {
    await createEvent({
      title: "Natação",
      start: "2026-12-14T07:00:00-03:00",
      end: "2026-12-14T08:00:00-03:00",
      habitId: "deleted-habit",
    });
    const user = userEvent.setup();
    renderRoute("/agenda?data=2026-12-14");

    await user.click(await screen.findByRole("button", { name: /^Natação,.*08:00$/ }));
    const dialog = await screen.findByRole("dialog", { name: "Natação" });
    expect(within(dialog).queryByText("Hábito")).toBeNull();
  });
});
