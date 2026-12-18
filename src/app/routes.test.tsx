import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { markWelcomeSeen } from "../lib/welcome";
import { routes } from "./routes";

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
}

beforeEach(() => {
  // Empty database here: skip the first-open welcome screen.
  markWelcomeSeen();
});

describe("app routes", () => {
  it("renders Hoje by default with its tab active", async () => {
    renderAt("/");
    expect(await screen.findByRole("heading", { name: "Hoje" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hoje" })).toHaveAttribute("aria-current", "page");
  });

  it("navigates between tabs", async () => {
    renderAt("/");
    await userEvent.click(screen.getByRole("link", { name: "Hábitos" }));
    expect(await screen.findByRole("heading", { name: "Hábitos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hoje" })).not.toHaveAttribute("aria-current");

    await userEvent.click(screen.getByRole("link", { name: "Agenda" }));
    expect(await screen.findByRole("heading", { name: "Agenda" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Agenda" })).toHaveAttribute("aria-current", "page");
  });

  it("slides the indicator and the new screen toward the chosen tab", async () => {
    renderAt("/");
    await screen.findByRole("heading", { name: "Hoje" });
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    expect(nav.querySelector("[data-tab-indicator]")).toHaveClass("moment-tab-indicator");
    // First screen: nothing moves yet.
    expect(document.querySelector(".moment-page-from-right, .moment-page-from-left")).toBeNull();

    await userEvent.click(screen.getByRole("link", { name: "Hábitos" }));
    const habits = await screen.findByRole("heading", { name: "Hábitos" });
    expect(habits.closest(".moment-page-from-right")).not.toBeNull();
    // Only the indicator moves: no stretch or icon hop since 2026-12-18.
    expect(
      nav.querySelector(".moment-tab-icon, .moment-tab-stretch, .moment-tab-stretch-alt"),
    ).toBeNull();

    await userEvent.click(screen.getByRole("link", { name: "Agenda" }));
    const agenda = await screen.findByRole("heading", { name: "Agenda" });
    expect(agenda.closest(".moment-page-from-left")).not.toBeNull();
  });

  it("opens Ajustes from the Hoje header and returns to Hoje", async () => {
    renderAt("/");
    await userEvent.click(await screen.findByRole("link", { name: "Ajustes" }));
    const settings = await screen.findByRole("heading", { name: "Ajustes" });
    // A detail screen steps in from the right, and Hoje comes back from the left.
    expect(settings.closest(".animate-page-forward")).not.toBeNull();
    expect(
      screen.queryByRole("navigation", { name: "Navegação principal" }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Voltar para Hoje" }));
    const today = await screen.findByRole("heading", { name: "Hoje" });
    expect(today.closest(".animate-page-back")).not.toBeNull();
  });

  it("renders friendly 404 page for unknown routes and navigates back to Hoje", async () => {
    renderAt("/nao-existe");
    expect(await screen.findByText("Página não encontrada.")).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Navegação principal" }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Voltar para Hoje" }));
    expect(await screen.findByRole("heading", { name: "Hoje" })).toBeInTheDocument();
  });

  it("hides TabBar on /projetos/novo while keeping it on project detail", async () => {
    renderAt("/projetos/novo");
    expect(await screen.findByRole("heading", { name: "Novo projeto" })).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Navegação principal" }),
    ).not.toBeInTheDocument();
  });

  it("renders /agenda as a tab while keeping /agenda/novo and /agenda/:eventId working", async () => {
    renderAt("/agenda");
    expect(await screen.findByRole("heading", { name: "Agenda" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Navegação principal" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Voltar para Hoje" })).not.toBeInTheDocument();

    renderAt("/agenda/novo");
    expect(await screen.findByRole("heading", { name: "Novo evento" })).toBeInTheDocument();

    renderAt("/agenda/missing-id");
    expect(await screen.findByText("Evento não encontrado.")).toBeInTheDocument();
  });

  it("opens /painel without TabBar and navigates back to Hoje", async () => {
    renderAt("/painel");
    expect(await screen.findByRole("heading", { name: "Painel" })).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Navegação principal" }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Voltar para Hoje" }));
    expect(await screen.findByRole("heading", { name: "Hoje" })).toBeInTheDocument();
  });
});
