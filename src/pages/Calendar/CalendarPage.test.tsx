import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createEvent } from "../../data/repositories/eventsRepo";
import { loadSeed } from "../../data/seed";
import { readFocusSession } from "../../lib/focusStore";
import { MOCK_TODAY } from "../../mocks/data";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

/** The hour grid in the Week view is for wide screens; phones get the day as a list. */
function stubDesktop() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(min-width: 1024px)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
  await db.delete();
  await db.open();
  await loadSeed(MOCK_TODAY);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("CalendarPage (/agenda)", () => {
  it("opens Day view on today with the agora line and navigates days + URL", async () => {
    stubDesktop();
    const user = userEvent.setup();
    const router = renderRoute("/agenda?data=2026-12-14&vista=dia");

    expect(await screen.findByText("Seg, 14 de dezembro")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Dia" })).toHaveAttribute("aria-selected", "true");

    const hojeButton = screen.getByRole("button", { name: "Hoje" });
    expect(hojeButton).toBeDisabled();

    // The "agora" line is accent-text, as text without a pill (10:30 inside the grid)
    const nowLabel = screen.getByText("10:30");
    expect(nowLabel).toHaveClass("text-accent-text");
    expect(nowLabel).not.toHaveClass("rounded-pill");

    await user.click(screen.getByRole("button", { name: "Próximo período" }));
    expect(await screen.findByText("Ter, 15 de dezembro")).toBeInTheDocument();
    expect(router.state.location.search).toBe("?data=2026-12-15&vista=dia");
    expect(screen.getByRole("button", { name: "Hoje" })).toBeEnabled();
    expect(screen.queryByText("10:30")).not.toBeInTheDocument();

    // Keyboard shortcut 't' returns to today
    fireEvent.keyDown(document, { key: "t" });
    expect(await screen.findByText("Seg, 14 de dezembro")).toBeInTheDocument();
    expect(router.state.location.search).toBe("?data=2026-12-14&vista=dia");
  });

  it("switches to Week and Month views, lays out overlapping blocks, and navigates to clicked day", async () => {
    stubDesktop();
    await createEvent({
      title: "Alinhamento paralelo",
      start: "2026-12-14T09:30:00-03:00",
      end: "2026-12-14T10:15:00-03:00",
    });

    const user = userEvent.setup();
    const router = renderRoute("/agenda");
    await screen.findByText("Seg, 14 de dezembro");

    await user.click(screen.getByRole("tab", { name: "Semana" }));
    expect(router.state.location.search).toBe("?data=2026-12-14&vista=semana");

    // Overlapping events, and the seed's 09:30 task, split the column in three lanes
    const dailyBtn = await screen.findByRole("button", { name: /^Daily do time,/ });
    const parallelBtn = screen.getByRole("button", { name: /^Alinhamento paralelo,/ });
    const dailyTask = screen.getByRole("button", { name: /^Tarefa: Daily do time,/ });
    for (const block of [dailyBtn, parallelBtn, dailyTask]) {
      expect(block.parentElement).toHaveStyle({ width: `${(1 / 3) * 100}%` });
    }

    // Tapping a day header in Week view switches to Day view for that date
    await user.click(screen.getByRole("button", { name: "Quarta, 16 de dezembro" }));
    expect(await screen.findByText("Qua, 16 de dezembro")).toBeInTheDocument();
    expect(router.state.location.search).toBe("?data=2026-12-16&vista=dia");

    // Month view renders the grid and day event summary
    await user.click(screen.getByRole("tab", { name: "Mês" }));
    expect(await screen.findByRole("grid", { name: "Calendário do mês" })).toBeInTheDocument();
    expect(router.state.location.search).toBe("?data=2026-12-16&vista=mes");
  });

  it("opens EventDetails with Focar, Editar, and Excluir with Desfazer", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/agenda");

    const dailyBlock = await screen.findByRole("button", { name: /^Daily do time,/ });
    await user.click(dailyBlock);
    const pastDialog = await screen.findByRole("dialog", { name: "Daily do time" });
    expect(within(pastDialog).getByText("Concluído")).toHaveClass(
      "bg-surface-tint",
      "text-secondary",
    );
    await user.keyboard("{Escape}");

    const aulaBlock = await screen.findByRole("button", { name: /^Aula de Compiladores,/ });
    await user.click(aulaBlock);

    const dialog = await screen.findByRole("dialog", { name: "Aula de Compiladores" });
    expect(within(dialog).getByText("Seg, 14 dez 2026")).toBeInTheDocument();
    expect(within(dialog).getByText("13:00–14:40")).toBeInTheDocument();
    expect(within(dialog).getByText("1 h 40")).toBeInTheDocument();
    expect(within(dialog).getByText("em 2 h 30")).toBeInTheDocument();

    // Focar opens the focus launcher sheet and starts focus on confirm
    await user.click(within(dialog).getByRole("button", { name: "Focar" }));
    const confirmFocus = await screen.findByRole("button", { name: "Começar foco" });
    await user.click(confirmFocus);
    expect(readFocusSession()?.eventId).toBe("event-aula-compiladores");

    // Open details again and delete with undo
    await user.click(await screen.findByRole("button", { name: /^Aula de Compiladores,/ }));
    const reopened = await screen.findByRole("dialog", { name: "Aula de Compiladores" });
    await user.click(within(reopened).getByRole("button", { name: "Excluir evento" }));

    expect(await screen.findByText("Evento excluído.")).toBeInTheDocument();
    expect(await db.events.get("event-aula-compiladores")).toBeUndefined();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect(await db.events.get("event-aula-compiladores")).toBeDefined());

    // Editar navigates to /agenda/:eventId
    await user.click(await screen.findByRole("button", { name: /^Aula de Compiladores,/ }));
    const editDialog = await screen.findByRole("dialog", { name: "Aula de Compiladores" });
    await user.click(within(editDialog).getByRole("button", { name: "Editar" }));
    expect(router.state.location.pathname).toBe("/agenda/event-aula-compiladores");
  });

  it("removes one day of a repeating event with undo, and edits the whole series", async () => {
    stubDesktop();
    const user = userEvent.setup();
    const series = await createEvent({
      title: "Academia",
      start: "2026-12-13T07:00:00-03:00",
      end: "2026-12-13T08:00:00-03:00",
      repeat: { type: "daily", interval: 1 },
    });
    const router = renderRoute("/agenda?data=2026-12-15&vista=dia");

    await user.click(await screen.findByRole("button", { name: /^Academia,/ }));
    const dialog = await screen.findByRole("dialog", { name: "Academia" });
    expect(within(dialog).getByText("Repete: Todo dia")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Excluir evento" })).toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Excluir só neste dia" }));

    expect(await screen.findByText(/^Evento excluído de/)).toBeInTheDocument();
    expect((await db.events.get(series.id))?.skipDates).toEqual(["2026-12-15"]);
    expect(screen.queryByRole("button", { name: /^Academia,/ })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () =>
      expect(await db.events.get(series.id)).not.toHaveProperty("skipDates"),
    );

    await user.click(await screen.findByRole("button", { name: /^Academia,/ }));
    const editDialog = await screen.findByRole("dialog", { name: "Academia" });
    await user.click(within(editDialog).getByRole("button", { name: "Editar" }));
    expect(router.state.location.pathname).toBe(`/agenda/${series.id}`);
    expect(await screen.findByText(/valem para todos os dias/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Excluir todos os dias" })).toBeInTheDocument();
  });

  it("creates an event by clicking an empty time slot in the grid", async () => {
    stubDesktop();
    const user = userEvent.setup();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 320, 1440),
    );

    renderRoute("/agenda?data=2026-12-16&vista=dia");
    const dayColumn = await screen.findByRole("region", { name: /^Quarta, 16 de dezembro/ });
    // Click at y=600px on a 1440px tall column -> 10:00
    fireEvent.click(dayColumn, { clientX: 50, clientY: 600 });

    const sheet = await screen.findByRole("dialog", { name: "Novo bloco" });
    expect(within(sheet).getByText("Qua, 16 dez")).toBeInTheDocument();
    expect(within(sheet).getByText("10:00–10:30 · 30 min")).toBeInTheDocument();

    await user.type(within(sheet).getByLabelText("Título do bloco"), "Estudar grafos");
    await user.click(within(sheet).getByRole("button", { name: "Adicionar à agenda" }));

    await waitFor(async () =>
      expect(await db.events.filter((e) => e.title === "Estudar grafos").count()).toBe(1),
    );
    expect(await screen.findByRole("button", { name: /^Estudar grafos,/ })).toBeInTheDocument();
  });

  it("navigates from Hoje via the Agenda header link", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/");

    await user.click(await screen.findByRole("link", { name: "Agenda" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/agenda"));
    expect(await screen.findByText("Seg, 14 de dezembro")).toBeInTheDocument();
  });
});
