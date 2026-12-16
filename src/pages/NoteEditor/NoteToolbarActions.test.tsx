import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { loadSeed } from "../../data/seed";
import { MOCK_TODAY } from "../../mocks/data";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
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
});

describe("note toolbar", () => {
  it("undoes and redoes typing", async () => {
    const user = userEvent.setup();
    renderRoute("/notas/nova");

    const undo = await screen.findByRole("button", { name: "Desfazer" });
    const redo = screen.getByRole("button", { name: "Refazer" });
    expect(undo).toBeDisabled();
    expect(redo).toBeDisabled();

    const body = screen.getByRole("textbox", { name: "Conteúdo da nota" });
    await user.click(body);
    await user.type(body, "rascunho");
    expect(body).toHaveTextContent("rascunho");

    await user.click(undo);
    await waitFor(() => expect(body).not.toHaveTextContent("rascunho"));
    expect(redo).toBeEnabled();

    await user.click(redo);
    await waitFor(() => expect(body).toHaveTextContent("rascunho"));
  });

  it("links the selected text and offers to open it", async () => {
    const user = userEvent.setup();
    renderRoute("/notas/nova");

    const body = await screen.findByRole("textbox", { name: "Conteúdo da nota" });
    await user.click(body);
    await user.type(body, "site");
    await user.keyboard("{Control>}a{/Control}");

    await user.click(screen.getByRole("button", { name: "Link" }));
    const field = screen.getByLabelText("Endereço");
    await user.type(field, "javascript:alert(1)");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Endereço inválido.");

    await user.clear(field);
    await user.type(field, "exemplo.com");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(body.querySelector("a")).toHaveAttribute("href", "https://exemplo.com");
    const open = await screen.findByRole("link", { name: /Abrir/ });
    expect(open).toHaveAttribute("href", "https://exemplo.com");
    expect(open).toHaveAttribute("target", "_blank");
    expect(open).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("inserts the address as a link when nothing is selected, without linking what comes next", async () => {
    const user = userEvent.setup();
    renderRoute("/notas/nova");

    const body = await screen.findByRole("textbox", { name: "Conteúdo da nota" });
    await user.click(body);
    await user.type(body, "veja ");
    await user.click(screen.getByRole("button", { name: "Link" }));
    await user.type(screen.getByLabelText("Endereço"), "exemplo.com");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    const link = await waitFor(() => {
      const found = body.querySelector("a");
      expect(found).not.toBeNull();
      return found;
    });
    expect(link).toHaveAttribute("href", "https://exemplo.com");
    expect(link).toHaveTextContent("https://exemplo.com");

    await user.type(body, " depois", { skipClick: true });
    expect(body).toHaveTextContent("veja https://exemplo.com depois");
    expect(body.querySelector("a")).toHaveTextContent(/^https:\/\/exemplo\.com$/);
  });
});
