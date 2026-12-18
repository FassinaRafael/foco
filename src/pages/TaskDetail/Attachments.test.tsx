import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { addAttachment } from "../../data/repositories/attachmentsRepo";
import { createTask } from "../../data/repositories/tasksRepo";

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

async function anexos() {
  const heading = await screen.findByRole("heading", { name: "Anexos" });
  return heading.closest("section") as HTMLElement;
}

describe("Anexos on a task", () => {
  it("attaches a file from the sheet and shows it with its kind and size", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Relatório de estágio" });
    renderAt(`/tarefas/${task.id}`);

    await user.click(within(await anexos()).getByRole("button", { name: "Anexar arquivo" }));
    const sheet = screen.getByRole("dialog", { name: "Anexar" });
    expect(within(sheet).getByRole("button", { name: "Tirar foto" })).toBeInTheDocument();
    expect(within(sheet).getByText(/Até 10 MB por arquivo/)).toBeInTheDocument();

    await user.upload(
      within(sheet).getByLabelText("Arquivos"),
      pdf("Modelo do relatório.pdf", 2048),
    );

    expect(await within(await anexos()).findByText("Modelo do relatório.pdf")).toBeInTheDocument();
    expect(within(await anexos()).getByText("PDF · 2 KB")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Anexar" })).not.toBeInTheDocument();
    expect(await db.attachments.where("taskId").equals(task.id).count()).toBe(1);
  });

  it("refuses a file over 10 MB with a line under the block and keeps the others", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Aula" });
    renderAt(`/tarefas/${task.id}`);

    await user.click(within(await anexos()).getByRole("button", { name: "Anexar arquivo" }));
    const sheet = screen.getByRole("dialog", { name: "Anexar" });
    await user.upload(within(sheet).getByLabelText("Arquivos"), [
      new File([new Uint8Array(11 * 1024 * 1024)], "Aula gravada.mp4", { type: "video/mp4" }),
      pdf("Slides.pdf", 10),
    ]);

    const alert = await within(await anexos()).findByRole("alert");
    expect(alert).toHaveTextContent(
      "Aula gravada.mp4 tem 11 MB e não foi anexado. O limite é 10 MB por arquivo.",
    );
    expect(alert).toHaveTextContent("O outro arquivo foi anexado.");
    expect(within(await anexos()).getByText("Slides.pdf")).toBeInTheDocument();
  });

  it("deletes a file from its row and brings it back with Desfazer", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Relatório" });
    await addAttachment(
      { taskId: task.id },
      {
        name: "Modelo.pdf",
        type: "application/pdf",
        data: new ArrayBuffer(4),
      },
    );
    renderAt(`/tarefas/${task.id}`);

    await user.click(
      await within(await anexos()).findByRole("button", { name: "Excluir Modelo.pdf" }),
    );
    await waitFor(() =>
      expect(
        within(
          screen.getByRole("heading", { name: "Anexos" }).closest("section") as HTMLElement,
        ).queryByText("Modelo.pdf"),
      ).not.toBeInTheDocument(),
    );
    expect(await screen.findByText("Anexo excluído.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(screen.getByText("Modelo.pdf")).toBeInTheDocument());
    expect(await db.attachmentFiles.count()).toBe(1);
  });

  it("opens a photo full screen and deletes it there", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Aula de cálculo" });
    await addAttachment(
      { taskId: task.id },
      {
        name: "Quadro da aula.jpg",
        type: "image/jpeg",
        data: new ArrayBuffer(8),
      },
    );
    renderAt(`/tarefas/${task.id}`);

    await user.click(
      await within(await anexos()).findByRole("button", { name: "Abrir Quadro da aula.jpg" }),
    );
    const viewer = screen.getByRole("dialog", { name: "Quadro da aula.jpg" });
    expect(within(viewer).getByText("Foto · 8 B")).toBeInTheDocument();
    await user.click(within(viewer).getByRole("button", { name: "Excluir" }));

    expect(screen.queryByRole("dialog", { name: "Quadro da aula.jpg" })).not.toBeInTheDocument();
    await waitFor(async () => expect(await db.attachments.count()).toBe(0));
  });

  it("has its own Anexos on a subtask, and the paperclip shows on the subtask row", async () => {
    const task = await createTask({ title: "Seminário" });
    const subtask = await createTask({ title: "Montar os slides", parentId: task.id });
    await addAttachment(
      { taskId: subtask.id },
      {
        name: "Roteiro.pdf",
        type: "application/pdf",
        data: new ArrayBuffer(4),
      },
    );

    renderAt(`/tarefas/${task.id}`);
    const subtasks = (await screen.findByRole("heading", { name: "Subtarefas" })).closest(
      "section",
    ) as HTMLElement;
    await waitFor(() => expect(subtasks).toHaveTextContent("Montar os slides1 anexo"));
  });
});
