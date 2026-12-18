import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { deleteArea } from "../../data/repositories/areasRepo";
import { createNote } from "../../data/repositories/notesRepo";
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

describe("Notes UX fixes", () => {
  it("moves a note to the trash with undo toast [D-01]", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/notas/note-gramatica");

    await user.click(await screen.findByRole("button", { name: "Mais opções" }, { timeout: 3000 }));
    await user.click(screen.getByRole("button", { name: "Mover para a lixeira" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/notas"));
    expect((await db.notes.get("note-gramatica"))?.deletedAt).toBeDefined();
    expect(screen.getByText("Nota movida para a lixeira.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Gramática da linguagem/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => {
      expect((await db.notes.get("note-gramatica"))?.deletedAt).toBeUndefined();
    });
  });

  it("groups projectless notes explicitly under Sem projeto even without pessoal area and displays project names [D-04][D-11]", async () => {
    const user = userEvent.setup();
    await db.projects.delete("proj-viagem");
    await db.projects.delete("proj-portfolio");
    await deleteArea("pessoal");

    renderRoute("/notas");

    expect(await screen.findByText("Trabalho de Compiladores")).toBeInTheDocument();
    expect(screen.getByText("Prova de Banco de Dados")).toBeInTheDocument();
    const pinned = screen.getByRole("region", { name: "Fixadas" });
    expect(within(pinned).getAllByRole("link")).toHaveLength(2);
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();

    const unassignedChip = screen.getByRole("button", { name: /Sem projeto/i });
    await user.click(unassignedChip);

    expect(screen.getByText("Ideias soltas")).toBeInTheDocument();
    expect(screen.queryByText("Gramática da linguagem")).not.toBeInTheDocument();
  });

  it("picks a project via BottomSheet in NoteEditorPage and informs when no active projects exist [D-07]", async () => {
    const user = userEvent.setup();
    renderRoute("/notas/note-ideias");

    const pickerBtn = await screen.findByRole("button", { name: "Vincular projeto" });
    expect(pickerBtn).toHaveTextContent("Sem projeto");

    await user.click(pickerBtn);
    expect(screen.getByRole("dialog", { name: "Vincular projeto" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Trabalho de Compiladores" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await waitFor(async () => {
      expect((await db.notes.get("note-ideias"))?.projectId).toBe("proj-compiladores");
    });

    await db.projects.clear();
    renderRoute("/notas/nova");
    await user.click(await screen.findByRole("button", { name: "Vincular projeto" }));
    expect(screen.getByText("Nenhum projeto ativo disponível.")).toBeInTheDocument();
  });

  it("warns when leaving an empty draft with pin/project and removes cleared existing note on back [D-08]", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/notas/nova");

    await user.click(await screen.findByRole("button", { name: "Fixar nota" }));
    expect(
      screen.getByText("Digite um título ou texto para salvar esta nota."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Voltar para Notas" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/notas"));
    expect(screen.getByText("Nota vazia não foi salva.")).toBeInTheDocument();
    expect(await db.notes.count()).toBe(5);

    const blankTarget = await createNote({ title: "Temporária", content: "" });
    renderRoute(`/notas/${blankTarget.id}`);
    const titleField = await screen.findByLabelText("Título da nota");
    await user.clear(titleField);
    await user.click(screen.getByRole("button", { name: "Voltar para Notas" }));

    await waitFor(async () => {
      expect(await db.notes.get(blankTarget.id)).toBeUndefined();
    });
    expect(screen.getByText("Nota vazia removida.")).toBeInTheDocument();
  });

  it("moves focus to the rich editor body when pressing Enter in the title [D-09]", async () => {
    const user = userEvent.setup();
    renderRoute("/notas/nova");

    const titleField = await screen.findByLabelText("Título da nota");
    await user.click(titleField);
    await user.type(titleField, "Minha nota{Enter}");

    const editorBox = screen.getByRole("textbox", { name: "Conteúdo da nota" });
    expect(editorBox).toHaveFocus();
  });

  it("hides search and area chips when there are no notes [D-12]", async () => {
    await db.notes.clear();
    renderRoute("/notas");

    expect(await screen.findByText("Nenhuma nota ainda.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Criar nota" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Buscar notas")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Todas/i })).not.toBeInTheDocument();
  });

  it("hides area chips that have no notes", async () => {
    await db.notes.where("projectId").anyOf(["proj-compiladores", "proj-bd"]).delete();
    renderRoute("/notas");

    expect(await screen.findByRole("button", { name: /Todas/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Estágio/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Faculdade/i })).not.toBeInTheDocument();
  });

  it("finds notes by project name and marks the search term", async () => {
    const user = userEvent.setup();
    renderRoute("/notas");

    await user.type(await screen.findByLabelText("Buscar notas"), "viagem");
    expect(screen.getByRole("link", { name: /Roteiro da viagem/ })).toBeInTheDocument();
    const marks = [...document.querySelectorAll("mark")];
    expect(marks.some((mark) => mark.textContent?.toLowerCase() === "viagem")).toBe(true);

    await user.clear(screen.getByLabelText("Buscar notas"));
    await user.type(screen.getByLabelText("Buscar notas"), "Compiladores");
    expect(screen.getByRole("link", { name: /Gramática da linguagem/ })).toBeInTheDocument();
  });

  it("shows the task list progress on the card", async () => {
    await createNote({
      title: "Mercado",
      format: "html",
      content:
        '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>pão</p></li>' +
        '<li data-type="taskItem" data-checked="false"><p>leite</p></li></ul>',
    });
    renderRoute("/notas");

    const card = await screen.findByRole("link", { name: /Mercado/ });
    expect(card).toHaveTextContent("1 de 2 itens feitos");
  });

  it("duplicates a note from the options and opens the copy", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/notas/note-gramatica");

    expect(screen.queryByText("Mover para a lixeira")).not.toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "Mais opções" }, { timeout: 3000 }));
    await user.click(screen.getByRole("button", { name: "Duplicar" }));

    await waitFor(() => expect(router.state.location.pathname).not.toBe("/notas/note-gramatica"));
    const copyId = router.state.location.pathname.replace("/notas/", "");
    expect(await db.notes.get(copyId)).toMatchObject({
      title: "Gramática da linguagem (cópia)",
      projectId: "proj-compiladores",
      pinned: false,
    });
    expect(screen.getByText("Nota duplicada.")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("Gramática da linguagem (cópia)")).toBeInTheDocument();
  });

  it("hides the options of a note that was not saved yet", async () => {
    renderRoute("/notas/nova");
    await screen.findByLabelText("Título da nota");
    expect(screen.queryByRole("button", { name: "Mais opções" })).not.toBeInTheDocument();
  });

  it("creates a note from a project and goes back to it", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/projetos/proj-onboarding");

    expect(await screen.findByText(/^Sem (hábitos, )?notas nem anexos\.$/)).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Nova nota" }));

    const picker = await screen.findByRole("button", { name: "Vincular projeto" });
    await waitFor(() => expect(picker).not.toHaveTextContent("Sem projeto"));
    await user.type(screen.getByLabelText("Título da nota"), "Checklist do primeiro dia");
    await waitFor(() => expect(router.state.location.pathname).not.toBe("/notas/nova"));

    const created = (await db.notes.toArray()).find(
      (note) => note.title === "Checklist do primeiro dia",
    );
    expect(created?.projectId).toBe("proj-onboarding");

    await user.click(screen.getByRole("button", { name: "Voltar para o projeto" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos/proj-onboarding"));
    expect(
      await screen.findByRole("link", { name: /Checklist do primeiro dia/ }),
    ).toBeInTheDocument();
  });

  it("goes back to the project from a note opened in it", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/projetos/proj-compiladores");

    await user.click(await screen.findByRole("link", { name: /Gramática da linguagem/ }));
    await user.click(await screen.findByRole("button", { name: "Voltar para o projeto" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/projetos/proj-compiladores"));
  });
});
