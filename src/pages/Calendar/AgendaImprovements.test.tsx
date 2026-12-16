import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { loadSeed } from "../../data/seed";
import { createEvent } from "../../data/repositories/eventsRepo";
import { allDayEventTimes, localDateTime } from "../../domain/events";
import { MOCK_TODAY } from "../../mocks/data";

function renderRoute(...entries: string[]) {
  const router = createMemoryRouter(routes, {
    initialEntries: entries,
    initialIndex: entries.length - 1,
  });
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
  vi.restoreAllMocks();
});

describe("Agenda improvements", () => {
  it("moves between views with the arrows on the view switcher, keeping the date", async () => {
    stubDesktop();
    const user = userEvent.setup();
    const router = renderRoute("/agenda?data=2026-12-16&vista=dia");

    const dayTab = await screen.findByRole("tab", { name: "Dia" });
    dayTab.focus();
    await user.keyboard("{ArrowRight}");

    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Semana" })).toHaveAttribute("aria-selected", "true"),
    );
    expect(router.state.location.search).toBe("?data=2026-12-16&vista=semana");
  });

  it("moves a block from a grid tap to another day inside Novo bloco", async () => {
    stubDesktop();
    const user = userEvent.setup();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 320, 1440),
    );
    renderRoute("/agenda?data=2026-12-16&vista=dia");
    const dayColumn = await screen.findByRole("region", { name: /^Quarta, 16 de dezembro/ });
    fireEvent.click(dayColumn, { clientX: 50, clientY: 600 });

    const sheet = await screen.findByRole("dialog", { name: "Novo bloco" });
    expect(within(sheet).getByLabelText("Dia")).toHaveValue("2026-12-16");
    await user.click(within(sheet).getByRole("button", { name: "Dia anterior" }));
    expect(within(sheet).getByText("Ter, 15 dez")).toBeInTheDocument();
    expect(within(sheet).getByText("10:00–10:30 · 30 min")).toBeInTheDocument();
    await user.type(within(sheet).getByLabelText("Título do bloco"), "Estudar grafos");
    await user.click(within(sheet).getByRole("button", { name: "Adicionar à agenda" }));

    await waitFor(async () => {
      const [created] = await db.events.filter((e) => e.title === "Estudar grafos").toArray();
      expect(created?.start).toBe(localDateTime("2026-12-15", "10:00"));
    });
  });

  it("labels month cells with the weekday, date and event count", async () => {
    renderRoute("/agenda?data=2026-12-16&vista=mes");
    const cell = await screen.findByRole("button", {
      name: /^Quarta, 16 de dezembro, (nenhum evento|1 evento|\d+ eventos)$/,
    });
    expect(cell).toHaveAttribute("aria-pressed", "true");
  });

  it("has one page heading, Agenda, with the period as a subheading", async () => {
    renderRoute("/agenda?data=2026-12-16&vista=dia");
    expect(await screen.findByRole("heading", { level: 1, name: "Agenda" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2, name: /16 de dezembro/ })).toBeInTheDocument();
  });

  it("opens Novo evento on another day at 09:00, not at the time now", async () => {
    const user = userEvent.setup();
    renderRoute("/agenda?data=2026-12-18&vista=dia");
    const [newEvent] = await screen.findAllByRole("button", { name: "Novo evento" });
    await user.click(newEvent!);

    const sheet = await screen.findByRole("dialog", { name: "Novo bloco" });
    expect(within(sheet).getByText("09:00–09:30 · 30 min")).toBeInTheDocument();
  });

  it("changes period and view in place, so Back leaves the Agenda", async () => {
    stubDesktop();
    const user = userEvent.setup();
    const router = renderRoute("/", "/agenda?data=2026-12-16&vista=dia");

    await user.click(await screen.findByRole("button", { name: "Próximo período" }));
    await user.click(screen.getByRole("tab", { name: "Semana" }));
    await waitFor(() => expect(router.state.location.search).toBe("?data=2026-12-17&vista=semana"));
    expect(router.state.historyAction).toBe("REPLACE");

    await router.navigate(-1);
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("fills the screen on the Agenda so only the hour grid scrolls", async () => {
    renderRoute("/agenda?data=2026-12-16&vista=dia");
    await screen.findByRole("heading", { level: 1, name: "Agenda" });
    const frame = screen.getByRole("main").parentElement;
    expect(frame).toHaveClass("h-dvh");
    expect(frame).not.toHaveClass("min-h-dvh");
    expect(screen.getByRole("main")).toHaveClass("min-h-0");
  });

  it("keeps the usual growing page elsewhere", async () => {
    renderRoute("/habitos");
    const main = await screen.findByRole("main");
    expect(main.parentElement).toHaveClass("min-h-dvh");
    expect(main.parentElement).not.toHaveClass("h-dvh");
  });

  it("marks a timed task done from the Day view, with Desfazer", async () => {
    const user = userEvent.setup();
    renderRoute("/agenda?data=2026-12-14&vista=dia");

    expect(
      await screen.findByRole("button", {
        name: "Tarefa: Ajustar gráfico de retenção, Segunda, 14 de dezembro, 15:00",
      }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("checkbox", { name: "Concluir Ajustar gráfico de retenção" }),
    );

    expect(await screen.findByText("Ajustar gráfico de retenção concluída.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Novo bloco" })).not.toBeInTheDocument();
    await waitFor(async () => expect((await db.tasks.get("task-grafico"))?.done).toBe(true));

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect((await db.tasks.get("task-grafico"))?.done).toBe(false));
    // The grid re-renders from the database after the write, so wait for it.
    expect(
      await screen.findByRole("checkbox", { name: "Concluir Ajustar gráfico de retenção" }),
    ).toHaveAttribute("aria-checked", "false");
  });

  it("lists deadlines and tasks without a time under Dia todo, and opens them", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/agenda?data=2026-12-14&vista=dia");

    const allDay = await screen.findByRole("list", { name: "Dia todo, Segunda, 14 de dezembro" });
    expect(
      within(allDay).getByRole("checkbox", { name: "Concluir Terminar analisador sintático" }),
    ).toBeInTheDocument();
    // Subtasks stay inside their task.
    expect(within(allDay).queryByText("Escrever testes da gramática")).not.toBeInTheDocument();

    await user.click(
      within(allDay).getByRole("button", { name: /^Tarefa: Comprar frutas e café,/ }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe("/tarefas/task-mercado"));
  });

  it("shows two Dia todo items per day in the Week view, and +N opens the day", async () => {
    stubDesktop();
    const user = userEvent.setup();
    const router = renderRoute("/agenda?data=2026-12-14&vista=semana");

    const monday = await screen.findByRole("list", { name: "Dia todo, Segunda, 14 de dezembro" });
    expect(within(monday).getAllByRole("button", { name: /^Tarefa: / })).toHaveLength(2);
    await user.click(
      within(monday).getByRole("button", { name: "Mais 1 no dia todo de Segunda, 14 de dezembro" }),
    );
    await waitFor(() => expect(router.state.location.search).toBe("?data=2026-12-14&vista=dia"));

    await user.click(screen.getByRole("tab", { name: "Semana" }));
    await user.click(
      await screen.findByRole("button", {
        name: "Prazo do projeto Prova de Banco de Dados, Quinta, 17 de dezembro",
      }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos/proj-bd"));
  });

  it("shows the Week view on a phone as the focused day's list, MedFlow style", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/agenda?data=2026-12-14&vista=semana");

    const agenda = await screen.findByRole("region", { name: "Agenda de Segunda, 14 de dezembro" });
    // Tasks without a time first, then the day by period with titles in full.
    const allDay = within(agenda).getByRole("list", { name: "Dia todo, Segunda, 14 de dezembro" });
    expect(
      within(allDay).getByRole("button", {
        name: "Tarefa: Terminar analisador sintático, Segunda, 14 de dezembro, dia todo",
      }),
    ).toBeInTheDocument();
    const morning = within(agenda).getByRole("list", { name: "Manhã, Segunda, 14 de dezembro" });
    expect(within(morning).getByRole("button", { name: /^Daily do time,/ })).toHaveTextContent(
      "Daily do time",
    );
    expect(within(agenda).getByText("Agora, 10:30")).toBeInTheDocument();
    // No hour grid on a phone in this view.
    expect(document.querySelector('[data-kind="task"]')).toBeNull();

    // A free gap opens a new block at its start.
    await user.click(
      within(agenda).getAllByRole("button", { name: /^Criar evento no horário livre/ })[0]!,
    );
    expect(await screen.findByRole("dialog", { name: "Novo bloco" })).toBeInTheDocument();
    await user.keyboard("{Escape}");

    // The week strip moves to another day and stays in the Week view.
    await user.click(screen.getByRole("button", { name: "Quarta, 16 de dezembro" }));
    await waitFor(() => expect(router.state.location.search).toBe("?data=2026-12-16&vista=semana"));
    expect(
      await screen.findByRole("region", { name: "Agenda de Quarta, 16 de dezembro" }),
    ).toBeInTheDocument();
  });

  it("has no Day view on a phone: the Agenda opens on the Week list, and a Day link too", async () => {
    renderRoute("/agenda?data=2026-12-14&vista=dia");

    expect(
      await screen.findByRole("region", { name: "Agenda de Segunda, 14 de dezembro" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Dia" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Semana" })).toHaveAttribute("aria-selected", "true");
  });

  it("lists the Week's tasks on a phone as a compact checklist, finished ones folded away", async () => {
    const user = userEvent.setup();
    renderRoute("/agenda?data=2026-12-14&vista=semana");

    const agenda = await screen.findByRole("region", { name: "Agenda de Segunda, 14 de dezembro" });
    const allDay = within(agenda).getByRole("list", { name: "Dia todo, Segunda, 14 de dezembro" });
    // The project shows on the line, and "Dia todo" is not repeated under each title.
    const parser = within(allDay)
      .getByRole("button", { name: /^Tarefa: Terminar analisador sintático,/ })
      .closest("li")!;
    expect(parser).toHaveTextContent("Compiladores");
    expect(within(allDay).queryByText("Dia todo")).not.toBeInTheDocument();

    // The finished 09:30 task is not in the morning; it waits in the folded list at the end.
    const morning = within(agenda).getByRole("list", { name: "Manhã, Segunda, 14 de dezembro" });
    expect(
      within(morning).queryByRole("button", { name: /^Tarefa: Daily do time,/ }),
    ).not.toBeInTheDocument();
    const fold = within(agenda).getByRole("button", { name: /concluídas?$/ });
    expect(fold).toHaveAttribute("aria-expanded", "false");
    expect(
      within(agenda).queryByRole("list", { name: "Concluídas, Segunda, 14 de dezembro" }),
    ).not.toBeInTheDocument();
    await user.click(fold);
    const done = within(agenda).getByRole("list", { name: "Concluídas, Segunda, 14 de dezembro" });
    expect(
      within(done).getByRole("checkbox", { name: "Desmarcar Daily do time" }),
    ).toBeInTheDocument();

    // Finishing a task moves it there.
    await user.click(
      within(allDay).getByRole("checkbox", { name: "Concluir Terminar analisador sintático" }),
    );
    expect(
      await within(agenda).findByRole("checkbox", {
        name: "Desmarcar Terminar analisador sintático",
      }),
    ).toBeInTheDocument();
    expect(
      within(agenda).queryByRole("checkbox", { name: "Concluir Terminar analisador sintático" }),
    ).not.toBeInTheDocument();
  });

  it("shows an all-day event under Dia todo, opens it and duplicates it as all-day", async () => {
    stubDesktop();
    await createEvent({ title: "Plantão", ...allDayEventTimes("2026-12-14") });
    const user = userEvent.setup();
    renderRoute("/agenda?data=2026-12-14&vista=dia");

    const allDay = await screen.findByRole("list", { name: "Dia todo, Segunda, 14 de dezembro" });
    await user.click(
      within(allDay).getByRole("button", { name: "Plantão, Segunda, 14 de dezembro, dia todo" }),
    );
    const details = await screen.findByRole("dialog", { name: "Plantão" });
    expect(within(details).getAllByText("Dia todo").length).toBeGreaterThan(0);
    expect(within(details).getByText("Hoje")).toBeInTheDocument();

    await user.click(within(details).getByRole("button", { name: "Duplicar para amanhã" }));
    expect(await screen.findByText("Evento duplicado para Ter, 15 dez.")).toBeInTheDocument();
    const copy = (await db.events.toArray()).find(
      (event) => event.title === "Plantão" && event.start === localDateTime("2026-12-15", "00:00"),
    );
    expect(copy).toMatchObject({ allDay: true });
    expect(copy?.end).toBeUndefined();
  });

  it("lists an all-day event first in the phone Week list, not in a period", async () => {
    await createEvent({ title: "Plantão", ...allDayEventTimes("2026-12-14") });
    renderRoute("/agenda?data=2026-12-14&vista=semana");

    const agenda = await screen.findByRole("region", { name: "Agenda de Segunda, 14 de dezembro" });
    const events = within(agenda).getByRole("list", {
      name: "Eventos do dia todo, Segunda, 14 de dezembro",
    });
    expect(
      within(events).getByRole("button", { name: "Plantão, Segunda, 14 de dezembro, dia todo" }),
    ).toBeInTheDocument();
    const morning = within(agenda).getByRole("list", { name: "Manhã, Segunda, 14 de dezembro" });
    expect(within(morning).queryByText("Plantão")).not.toBeInTheDocument();
  });

  it("duplicates an event to tomorrow, goes to the copy and can undo it", async () => {
    stubDesktop();
    const user = userEvent.setup();
    const router = renderRoute("/agenda?data=2026-12-14&vista=dia");

    await user.click(await screen.findByRole("button", { name: /^Aula de Compiladores,/ }));
    const details = await screen.findByRole("dialog", { name: "Aula de Compiladores" });
    await user.click(within(details).getByRole("button", { name: "Duplicar para amanhã" }));

    expect(await screen.findByText("Evento duplicado para Ter, 15 dez.")).toBeInTheDocument();
    expect(router.state.location.search).toBe("?data=2026-12-15&vista=dia");
    expect(
      await screen.findByRole("button", { name: /^Aula de Compiladores, Terça, 15 de dezembro,/ }),
    ).toBeInTheDocument();
    const copies = (await db.events.toArray()).filter((e) => e.title === "Aula de Compiladores");
    expect(copies).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () =>
      expect(
        (await db.events.toArray()).filter((e) => e.title === "Aula de Compiladores"),
      ).toHaveLength(1),
    );
  });

  it("lists the focused day's tasks under its events in the Month view, and opens them", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/agenda?data=2026-12-14&vista=mes");

    const tasks = await screen.findByRole("list", { name: "Tarefas: Hoje" });
    expect(
      within(tasks).getByRole("button", {
        name: "Tarefa: Terminar analisador sintático, dia todo",
      }),
    ).toBeInTheDocument();
    await user.click(
      within(tasks).getByRole("button", { name: /^Tarefa: Comprar frutas e café,/ }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe("/tarefas/task-mercado"));
  });
});
