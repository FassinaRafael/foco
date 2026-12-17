import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { markWelcomeSeen } from "../../lib/welcome";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function sharePath(params: Record<string, string>): string {
  return `/compartilhar?${new URLSearchParams(params).toString()}`;
}

beforeEach(async () => {
  localStorage.clear();
  markWelcomeSeen();
  await db.delete();
  await db.open();
});

describe("SharePage", () => {
  it("saves a shared link as a task without a date and opens it", async () => {
    const user = userEvent.setup();
    const router = renderRoute(sharePath({ text: "Vídeo bom https://youtu.be/abc", title: "" }));
    const title = await screen.findByRole("textbox", { name: "Título" });
    expect(title).toHaveValue("Vídeo bom");
    expect(screen.getByRole("link", { name: "https://youtu.be/abc" })).toHaveAttribute(
      "href",
      "https://youtu.be/abc",
    );

    await user.clear(title);
    await user.type(title, "Assistir vídeo");
    await user.click(screen.getByRole("button", { name: "Salvar como tarefa" }));

    const tasks = await db.tasks.toArray();
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({
      title: "Assistir vídeo",
      notes: "Vídeo bom\n\nhttps://youtu.be/abc",
    });
    expect(tasks[0]?.dueDate).toBeUndefined();
    expect(router.state.location.pathname).toBe(`/tarefas/${tasks[0]?.id}`);
  });

  it("saves as a note with the text and the link", async () => {
    const user = userEvent.setup();
    const router = renderRoute(
      sharePath({ title: "Receita", text: "Bolo de milho", url: "https://receitas.com/bolo" }),
    );
    await user.click(await screen.findByRole("button", { name: "Salvar como nota" }));

    const notes = await db.notes.toArray();
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ title: "Receita", format: "html" });
    expect(notes[0]?.content).toContain("<p>Bolo de milho</p>");
    expect(notes[0]?.content).toContain('href="https://receitas.com/bolo"');
    // The note editor is loaded on demand, so the navigation finishes a moment later.
    await waitFor(() => expect(router.state.location.pathname).toBe(`/notas/${notes[0]?.id}`));
  });

  it("says when nothing was shared", async () => {
    renderRoute("/compartilhar");
    expect(await screen.findByText("Nada foi compartilhado.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Salvar como tarefa" })).not.toBeInTheDocument();
  });
});
