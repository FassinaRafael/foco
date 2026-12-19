import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import {
  VAULT_KEY,
  connectVault,
  disconnectVault,
  getVaultSettings,
  markVaultAuthError,
} from "../../lib/vaultStore";

function renderSettings() {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/ajustes"] })} />);
}

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

beforeEach(async () => {
  localStorage.clear();
  disconnectVault();
  await db.delete();
  await db.open();
  fetchMock = vi.fn<typeof fetch>(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  disconnectVault();
});

describe("Settings → Obsidian", () => {
  it("links the vault after testing the key", async () => {
    const user = userEvent.setup();
    renderSettings();
    await user.click(await screen.findByRole("button", { name: "Ligar ao Obsidian" }));
    expect(screen.getByLabelText("Repositório do vault")).toHaveValue(
      "FassinaRafael/vaultBiblioteca",
    );
    const key = screen.getByLabelText("Chave do GitHub");
    expect(key).toHaveAttribute("type", "password");
    await user.type(key, "github_pat_x");
    await user.click(screen.getByRole("button", { name: "Testar e ligar" }));

    expect(await screen.findByText("Ligado ao vaultBiblioteca")).toBeInTheDocument();
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://api.github.com/repos/FassinaRafael/vaultBiblioteca",
    );
    expect(getVaultSettings()).toMatchObject({
      repo: "FassinaRafael/vaultBiblioteca",
      token: "github_pat_x",
    });
  });

  it("explains a refused key and keeps the link off", async () => {
    fetchMock.mockImplementation(async () => new Response("{}", { status: 401 }));
    const user = userEvent.setup();
    renderSettings();
    await user.click(await screen.findByRole("button", { name: "Ligar ao Obsidian" }));
    await user.type(screen.getByLabelText("Chave do GitHub"), "ruim");
    await user.click(screen.getByRole("button", { name: "Testar e ligar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("O GitHub recusou a chave.");
    expect(localStorage.getItem(VAULT_KEY)).toBeNull();
  });

  it("asks for a new key when GitHub refused it, and can turn the link off", async () => {
    connectVault("FassinaRafael/vaultBiblioteca", "velha", "2026-12-19T12:00:00.000Z");
    markVaultAuthError("O GitHub recusou a chave.");
    const user = userEvent.setup();
    renderSettings();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não consegui enviar: O GitHub recusou a chave.",
    );
    expect(screen.getByRole("button", { name: "Trocar chave" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Desligar" }));
    await waitFor(() => expect(getVaultSettings()).toBeNull());
    expect(await screen.findByRole("button", { name: "Ligar ao Obsidian" })).toBeInTheDocument();
  });
});
