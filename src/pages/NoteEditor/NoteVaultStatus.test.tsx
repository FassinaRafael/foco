import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { getVaultLink } from "../../data/repositories/vaultLinksRepo";
import { decodeBase64 } from "../../lib/githubVault";
import { connectVault, disconnectVault } from "../../lib/vaultStore";

const written = new Map<string, string>();

const fakeGitHub: typeof fetch = async (input, init) => {
  const path = decodeURIComponent(String(input).split("/contents/")[1] ?? "");
  if (init?.method === "PUT") {
    const body = JSON.parse(init.body as string) as { content: string };
    written.set(path, decodeBase64(body.content));
    return new Response(JSON.stringify({ content: { sha: "novo" } }), { status: 201 });
  }
  return new Response("{}", { status: 404 });
};

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-19T10:30:00-03:00"));
  localStorage.clear();
  written.clear();
  await db.delete();
  await db.open();
  vi.stubGlobal("fetch", vi.fn(fakeGitHub));
  connectVault("rafa/vault", "tok", "2026-12-19T12:00:00.000Z");
  await db.notes.put({
    id: "n1",
    title: "Ideias",
    content: "<p>Primeira</p><p>Nova ideia</p>",
    format: "html",
    pinned: false,
    createdAt: "2026-12-19T12:10:00.000Z",
    updatedAt: "2026-12-19T13:20:00.000Z",
  });
  // Sent at 13:00, then curated in Obsidian (the file left the Inbox).
  await db.vaultLinks.put({
    id: "n1",
    path: "01_Inbox/Ideias.md",
    sha: "s1",
    body: "Primeira",
    noteUpdatedAt: "2026-12-19T13:00:00.000Z",
    sentAt: "2026-12-19T13:00:05.000Z",
    state: "detached",
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  disconnectVault();
});

describe("note → Obsidian status", () => {
  it("sends the changes of a curated note as an update", async () => {
    const user = userEvent.setup();
    render(
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/notas/n1"] })} />,
    );

    expect(await screen.findByText("No Obsidian, curada")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Enviar atualização" }));

    expect(await screen.findByText("Atualização na Inbox")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enviar atualização" })).not.toBeInTheDocument();
    expect(written.get("01_Inbox/Atualização - Ideias.md")).toContain("- Novo: Nova ideia");
    expect((await getVaultLink("n1"))?.update?.sha).toBe("novo");
  });
});
