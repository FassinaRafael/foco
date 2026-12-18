import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../app/routes";
import { db } from "../data/db";
import { addAttachment } from "../data/repositories/attachmentsRepo";
import { createNote } from "../data/repositories/notesRepo";
import { createProject, setProjectStatus } from "../data/repositories/projectsRepo";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-18T10:30:00-03:00"));
  localStorage.clear();
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.useRealTimers();
  window.history.replaceState(null, "");
});

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function pdf(name: string, bytes: number): File {
  return new File([new Uint8Array(bytes)], name, { type: "application/pdf" });
}

/** The row becomes a link once the file's URL is ready, so look again until it settles. */
async function expectFile(name: string) {
  await waitFor(() =>
    expect(
      within(screen.getByRole("region", { name: "Anexos" })).getByText(name),
    ).toBeInTheDocument(),
  );
}

async function anexos() {
  const heading = await screen.findByRole("heading", { name: "Anexos" });
  return heading.closest("section") as HTMLElement;
}

describe("Anexos on a project", () => {
  it("attaches from Anexar in the footer, then shows the block", async () => {
    const user = userEvent.setup();
    const project = await createProject({ name: "Reforma", area: "pessoal" });
    renderAt(`/projetos/${project.id}`);

    expect(await screen.findByText("Sem hábitos, notas nem anexos.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Anexos" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Anexar" }));
    const sheet = screen.getByRole("dialog", { name: "Anexar" });
    await user.upload(within(sheet).getByLabelText("Arquivos"), pdf("Orçamento.pdf", 10));

    await anexos();
    await expectFile("Orçamento.pdf");
    expect(await screen.findByText("Sem hábitos nem notas.")).toBeInTheDocument();
    expect(await db.attachments.where("projectId").equals(project.id).count()).toBe(1);
  });

  it("shows an archived project's files without Anexar or Excluir", async () => {
    const project = await createProject({ name: "Mudança", area: "pessoal" });
    await addAttachment(
      { projectId: project.id },
      { name: "Contrato.pdf", type: "application/pdf", data: new Uint8Array(4).buffer },
    );
    await setProjectStatus(project.id, "archived");
    renderAt(`/projetos/${project.id}`);

    const block = await anexos();
    expect(within(block).getByText("Contrato.pdf")).toBeInTheDocument();
    expect(within(block).queryByRole("button", { name: "Anexar arquivo" })).not.toBeInTheDocument();
    expect(
      within(block).queryByRole("button", { name: "Excluir Contrato.pdf" }),
    ).not.toBeInTheDocument();
  });
});

describe("Anexos on a note", () => {
  it("attaches from the options sheet and counts the file on the card", async () => {
    const user = userEvent.setup();
    const note = await createNote({ title: "Reunião", content: "Pauta", format: "html" });
    renderAt(`/notas/${note.id}`);

    await user.click(await screen.findByRole("button", { name: "Mais opções" }, { timeout: 3000 }));
    await user.click(screen.getByRole("button", { name: "Anexar arquivo" }));
    const sheet = screen.getByRole("dialog", { name: "Anexar" });
    await user.upload(within(sheet).getByLabelText("Arquivos"), pdf("Ata.pdf", 10));

    await anexos();
    await expectFile("Ata.pdf");
    expect(await db.attachments.where("noteId").equals(note.id).count()).toBe(1);

    await user.click(screen.getByRole("button", { name: "Voltar para Notas" }));
    const card = await screen.findByRole("link", { name: /Reunião/ });
    expect(within(card).getByText("1")).toBeInTheDocument();
    expect(within(card).getByText("anexo", { exact: false })).toBeInTheDocument();
  });

  it("keeps a note without text when it has files", async () => {
    const user = userEvent.setup();
    const note = await createNote({ title: "", content: "", format: "html" });
    await addAttachment(
      { noteId: note.id },
      { name: "Foto.pdf", type: "application/pdf", data: new Uint8Array(4).buffer },
    );
    renderAt(`/notas/${note.id}`);

    await anexos();
    await expectFile("Foto.pdf");
    await user.click(screen.getByRole("button", { name: "Voltar para Notas" }));
    // Back on Notas, the note is still there, with its file counted.
    const card = await screen.findByRole("link", { name: /Sem título/ });
    expect(within(card).getByText("anexo", { exact: false })).toBeInTheDocument();
    expect(screen.queryByText("Nota vazia removida.")).not.toBeInTheDocument();
    expect(await db.notes.get(note.id)).toBeDefined();
  });
});
