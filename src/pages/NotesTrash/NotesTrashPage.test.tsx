import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { moveNoteToTrash } from "../../data/repositories/notesRepo";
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

describe("Notes trash", () => {
  it("shows the trash row on Notas only when the trash has notes", async () => {
    const { unmount } = render(
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/notas"] })} />,
    );
    expect(await screen.findByText("Gramática da linguagem")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Lixeira/ })).not.toBeInTheDocument();
    unmount();

    await moveNoteToTrash("note-gramatica");
    const user = userEvent.setup();
    const router = renderRoute("/notas");
    await user.click(await screen.findByRole("link", { name: "Lixeira, 1 nota" }));
    expect(router.state.location.pathname).toBe("/notas/lixeira");
  });

  it("restores a note to where it was", async () => {
    await moveNoteToTrash("note-gramatica");
    const user = userEvent.setup();
    renderRoute("/notas/lixeira");

    const list = await screen.findByRole("list", { name: "Notas na lixeira" });
    expect(within(list).getByText("Apaga em 30 dias")).toBeInTheDocument();
    await user.click(within(list).getByRole("button", { name: /Gramática da linguagem/ }));

    const sheet = await screen.findByRole("dialog", { name: "Gramática da linguagem" });
    expect(
      within(sheet).getByText("Na lixeira desde hoje · apaga em 30 dias"),
    ).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "Restaurar" }));

    await waitFor(async () => {
      expect((await db.notes.get("note-gramatica"))?.deletedAt).toBeUndefined();
    });
    expect((await db.notes.get("note-gramatica"))?.projectId).toBe("proj-compiladores");
    expect(await screen.findByText("Nota restaurada.")).toBeInTheDocument();
    expect(await screen.findByText("A lixeira está vazia.")).toBeInTheDocument();
  });

  it("erases one note for good after confirming", async () => {
    await moveNoteToTrash("note-gramatica");
    const user = userEvent.setup();
    renderRoute("/notas/lixeira");

    await user.click(await screen.findByRole("button", { name: /Gramática da linguagem/ }));
    await user.click(await screen.findByRole("button", { name: "Apagar de vez" }));
    const confirm = await screen.findByRole("dialog", { name: "Apagar esta nota de vez?" });
    await user.click(within(confirm).getByRole("button", { name: "Apagar de vez" }));

    await waitFor(async () => expect(await db.notes.get("note-gramatica")).toBeUndefined());
    expect(await screen.findByText("Nota apagada de vez.")).toBeInTheDocument();
  });

  it("empties the trash after confirming and keeps the other notes", async () => {
    const before = await db.notes.count();
    await moveNoteToTrash("note-gramatica");
    const user = userEvent.setup();
    renderRoute("/notas/lixeira");

    await user.click(await screen.findByRole("button", { name: "Esvaziar lixeira" }));
    const confirm = await screen.findByRole("dialog", { name: "Esvaziar a lixeira?" });
    expect(within(confirm).getByRole("button", { name: "Cancelar" })).toHaveFocus();
    await user.click(within(confirm).getByRole("button", { name: "Esvaziar lixeira" }));

    await waitFor(async () => expect(await db.notes.count()).toBe(before - 1));
    expect(await screen.findByText("1 nota apagada de vez.")).toBeInTheDocument();
  });

  it("erases notes past their 30 days when the trash opens", async () => {
    vi.setSystemTime(new Date("2026-11-10T10:00:00-03:00"));
    await moveNoteToTrash("note-gramatica");
    vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
    renderRoute("/notas/lixeira");

    expect(await screen.findByText("A lixeira está vazia.")).toBeInTheDocument();
    await waitFor(async () => expect(await db.notes.get("note-gramatica")).toBeUndefined());
  });

  it("does not open a trashed note in the editor", async () => {
    await moveNoteToTrash("note-gramatica");
    renderRoute("/notas/note-gramatica");
    expect(
      await screen.findByText("Esta nota está na lixeira.", undefined, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Abrir a lixeira" })).toBeInTheDocument();
  });
});
