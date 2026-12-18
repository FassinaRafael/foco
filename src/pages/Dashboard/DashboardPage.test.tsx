import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { loadSeed } from "../../data/seed";
import { markWelcomeSeen } from "../../lib/welcome";
import { MOCK_TODAY } from "../../mocks/data";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
  localStorage.clear();
  markWelcomeSeen();
  await db.delete();
  await db.open();
  await loadSeed(MOCK_TODAY);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("DashboardPage (/painel)", () => {
  it("opens from ProgressCard 'Ver semana' link and goes back to Hoje", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/");

    const weekLink = await screen.findByRole("link", { name: "Ver semana" });
    expect(screen.queryByRole("link", { name: "Painel" })).not.toBeInTheDocument();
    await user.click(weekLink);
    await waitFor(() => expect(router.state.location.pathname).toBe("/painel"));
    expect(await screen.findByRole("heading", { name: "Painel" })).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Voltar para Hoje" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("shows DailyFocus matching Hoje's ProgressCard and launches focus from Focar", async () => {
    const user = userEvent.setup();
    renderRoute("/painel");

    const focusCard = await screen.findByRole("region", { name: "Foco do dia" });
    expect(within(focusCard).getByText("Você tem 10 itens hoje")).toBeInTheDocument();
    expect(within(focusCard).getByText("3 feitos · faltam 7")).toBeInTheDocument();
    expect(within(focusCard).getByText("3/10")).toBeInTheDocument();
    expect(within(focusCard).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "30");

    await user.click(within(focusCard).getByRole("button", { name: "Focar" }));
    const sheet = await screen.findByRole("dialog");
    await user.click(within(sheet).getByRole("button", { name: "Começar foco" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(focusCard).getByRole("link", { name: "Ver foco" })).toHaveAttribute("href", "/");
  });

  it("renders Semana bars, date range and accessible listitems in indigo only", async () => {
    renderRoute("/painel");

    const weekCard = await screen.findByRole("region", { name: "Semana" });
    expect(within(weekCard).getByText("14\u201320 dez")).toBeInTheDocument();
    expect(within(weekCard).getByText("Média 30% por dia")).toBeInTheDocument();
    expect(within(weekCard).getAllByRole("listitem")).toHaveLength(7);
    // One color system: today's bar in accent, past in accent-tint, no black, green or legend.
    expect(within(weekCard).queryByText("Feito")).not.toBeInTheDocument();
    expect(weekCard.querySelector(".bg-accent")).not.toBeNull();
    expect(
      weekCard.querySelector('.bg-primary, [class*="positive"], .bg-track-striped'),
    ).toBeNull();
  });

  it("shows the week's focus with bars per day and the projects with most focus", async () => {
    renderRoute("/painel");
    const empty = await screen.findByRole("region", { name: "Foco" });
    expect(within(empty).getByText(/Nenhum foco nesta semana/)).toBeInTheDocument();

    const project = (await db.projects.toArray())[0]!;
    await act(async () => {
      await db.focusSessions.bulkAdd([
        {
          id: "f1",
          title: "Escrever",
          projectId: project.id,
          startedAt: "2026-12-14T09:00:00-03:00",
          endedAt: "2026-12-14T09:50:00-03:00",
          minutes: 50,
        },
        {
          id: "f2",
          title: "Ler",
          startedAt: "2026-12-14T08:00:00-03:00",
          endedAt: "2026-12-14T08:30:00-03:00",
          minutes: 30,
        },
        {
          id: "old",
          title: "Semana passada",
          startedAt: "2026-12-10T08:00:00-03:00",
          endedAt: "2026-12-10T09:00:00-03:00",
          minutes: 60,
        },
      ]);
    });

    const card = await screen.findByRole("region", { name: "Foco" });
    expect(await within(card).findByText("1 h 20")).toBeInTheDocument();
    expect(within(card).getByRole("listitem", { name: /: 1 h 20 de foco$/ })).toBeInTheDocument();
    expect(within(card).getByText(project.name)).toBeInTheDocument();
    expect(within(card).getByText("50 min")).toBeInTheDocument();
    expect(within(card).getByText("Sem projeto")).toBeInTheDocument();
    expect(within(card).getByText("30 min")).toBeInTheDocument();
  });

  it("brings the cards in as a cascade, bars popping one after another", async () => {
    renderRoute("/painel");

    const weekCard = await screen.findByRole("region", { name: "Semana" });
    expect(weekCard.closest(".moment-cascade")).not.toBeNull();
    const bars = [...weekCard.querySelectorAll<HTMLElement>(".moment-bar-pop")];
    expect(bars.length).toBeGreaterThan(0);
    const delays = bars.map((bar) => Number.parseInt(bar.style.animationDelay, 10));
    expect(delays).toEqual([...delays].sort((a, b) => a - b));
  });

  it("plays the entrance once a day; later opens just fade in with the final numbers", async () => {
    const first = renderRoute("/painel");
    await screen.findByRole("region", { name: "Semana" });
    first.dispose();
    document.body.innerHTML = "";

    renderRoute("/painel");
    const weekCard = await screen.findByRole("region", { name: "Semana" });
    expect(weekCard.closest(".moment-cascade")).toBeNull();
    expect(weekCard.closest(".animate-fade-in")).not.toBeNull();
    expect(weekCard.querySelector(".moment-bar-pop")).toBeNull();
    const focusCard = screen.getByRole("region", { name: "Foco do dia" });
    expect(focusCard.querySelector(".moment-grow-x")).toBeNull();

    // The next day it plays again.
    vi.setSystemTime(new Date("2026-12-15T09:00:00-03:00"));
    document.body.innerHTML = "";
    renderRoute("/painel");
    const nextDay = await screen.findByRole("region", { name: "Semana" });
    expect(nextDay.closest(".moment-cascade")).not.toBeNull();
  });

  it("renders Projetos no tempo, navigates windows and shows undated projects link", async () => {
    const user = userEvent.setup();
    renderRoute("/painel");

    const timelineCard = await screen.findByRole("region", { name: "Projetos no tempo" });
    expect(within(timelineCard).getByText("5 projetos ativos")).toBeInTheDocument();
    expect(
      within(timelineCard).getByRole("link", { name: /Prova de Banco de Dados/ }),
    ).toHaveAttribute("href", "/projetos/proj-bd");
    expect(
      within(timelineCard).getByRole("link", { name: "Sem prazo: 1 projeto" }),
    ).toHaveAttribute("href", "/projetos");

    await user.click(within(timelineCard).getByRole("button", { name: "Próxima janela" }));
    expect(within(timelineCard).queryByText("11")).not.toBeInTheDocument();

    // Advance several weeks past all deadlines to verify the shifted empty band + reset button.
    await user.click(within(timelineCard).getByRole("button", { name: "Próxima janela" }));
    await user.click(within(timelineCard).getByRole("button", { name: "Próxima janela" }));
    expect(within(timelineCard).getByText("Nenhum projeto nesta janela.")).toBeInTheDocument();
    await user.click(within(timelineCard).getByRole("button", { name: "Voltar para hoje" }));
    expect(
      within(timelineCard).getByRole("link", { name: /Prova de Banco de Dados/ }),
    ).toBeInTheDocument();
  });

  it("renders Em andamento cards with progress, area tag, next task and today chip", async () => {
    renderRoute("/painel");

    const activeSection = await screen.findByRole("region", { name: "Em andamento" });
    const links = within(activeSection).getAllByRole("link");
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "/projetos/proj-bd");
    expect(within(activeSection).getByText("Prova de Banco de Dados")).toBeInTheDocument();
    expect(within(activeSection).getByText("Trabalho de Compiladores")).toBeInTheDocument();
    expect(within(activeSection).getAllByText("Faculdade").length).toBeGreaterThanOrEqual(2);
    expect(
      within(activeSection).getByText("Próxima: Revisar joins e subconsultas"),
    ).toBeInTheDocument();
    expect(within(activeSection).getAllByText("1 hoje").length).toBeGreaterThanOrEqual(2);
  });

  it("renders Mês card reusing MiniMonth, switches months and opens /agenda on day click", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/painel");

    const monthCard = await screen.findByRole("region", { name: "Mês" });
    expect(within(monthCard).getByText("Dezembro 2026")).toBeInTheDocument();
    expect(within(monthCard).queryByText("Em dia")).not.toBeInTheDocument();
    expect(within(monthCard).getByText("Prazo")).toBeInTheDocument();
    // Today is its number in accent-text, never a filled (black) pill.
    const todayNumber = within(monthCard).getByRole("gridcell", { name: /hoje/ }).firstElementChild;
    expect(todayNumber).toHaveClass("text-accent-text");
    expect(monthCard.querySelector('.bg-primary, [class*="positive"]')).toBeNull();

    await user.click(within(monthCard).getByRole("button", { name: "Próximo mês" }));
    expect(within(monthCard).getByText("Janeiro 2027")).toBeInTheDocument();
    await user.click(within(monthCard).getByRole("button", { name: "Mês anterior" }));
    expect(within(monthCard).getByText("Dezembro 2026")).toBeInTheDocument();

    await user.click(within(monthCard).getByRole("gridcell", { name: /^17 dez/ }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/agenda");
      expect(router.state.location.search).toBe("?data=2026-12-17");
    });
  });

  it("renders empty states cleanly when the database has no items", async () => {
    await Promise.all([
      db.tasks.clear(),
      db.habits.clear(),
      db.habitLogs.clear(),
      db.projects.clear(),
      db.events.clear(),
    ]);
    renderRoute("/painel");

    const focusCard = await screen.findByRole("region", { name: "Foco do dia" });
    expect(within(focusCard).getByText("Dia livre por enquanto")).toBeInTheDocument();
    expect(within(focusCard).queryByRole("button", { name: "Focar" })).not.toBeInTheDocument();

    expect(await screen.findByText("Nenhum projeto com prazo.")).toBeInTheDocument();
    expect(await screen.findByText("Nenhum projeto ativo.")).toBeInTheDocument();
  });

  it("updates date labels when the clock crosses midnight", async () => {
    renderRoute("/painel");

    const focusCard = await screen.findByRole("region", { name: "Foco do dia" });
    expect(within(focusCard).getByText("Segunda, 14 dez")).toBeInTheDocument();

    vi.setSystemTime(new Date("2026-12-15T00:05:00-03:00"));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(await within(focusCard).findByText("Terça, 15 dez")).toBeInTheDocument();
  });
});
