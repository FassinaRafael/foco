import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { addAttachment } from "../../data/repositories/attachmentsRepo";
import { createTask } from "../../data/repositories/tasksRepo";
import { loadSeed } from "../../data/seed";

let downloaded: Blob | null = null;

function renderSettings() {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/ajustes"] })} />);
}

async function anexosSection() {
  const heading = await screen.findByRole("heading", { name: "Anexos" });
  return heading.closest("section") as HTMLElement;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-18T10:30:00-03:00"));
  localStorage.clear();
  downloaded = null;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    downloaded = blob;
    return "blob:anexos";
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  await db.delete();
  await db.open();
  await loadSeed("2026-12-18");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function twoAttachments() {
  const task = await createTask({ title: "Relatório" });
  await addAttachment(
    { taskId: task.id },
    {
      name: "a.pdf",
      type: "application/pdf",
      data: new ArrayBuffer(1024),
    },
  );
  await addAttachment(
    { taskId: task.id },
    {
      name: "b.pdf",
      type: "application/pdf",
      data: new ArrayBuffer(1024),
    },
  );
  return task;
}

describe("Ajustes → Anexos", () => {
  it("shows the space used and how many files are attached", async () => {
    await twoAttachments();
    renderSettings();
    const section = await anexosSection();
    expect(await within(section).findByText("2 KB")).toBeInTheDocument();
    expect(within(section).getByText(/2 arquivos em 1 tarefa/)).toBeInTheDocument();
    expect(
      screen.getByText(
        "O backup JSON não leva os arquivos. Exporte os anexos à parte para guardar uma cópia.",
      ),
    ).toBeInTheDocument();
  });

  it("exports the files as a .zip that imports back after they are gone", async () => {
    const user = userEvent.setup();
    await twoAttachments();
    renderSettings();

    await user.click(
      await within(await anexosSection()).findByRole("button", { name: "Exportar anexos (.zip)" }),
    );
    expect(await screen.findByText("Anexos exportados: 2 arquivos.")).toBeInTheDocument();
    const zip = downloaded as Blob | null;
    expect(zip?.type).toBe("application/zip");

    await db.attachments.clear();
    await db.attachmentFiles.clear();
    const file = new File([await (zip as Blob).arrayBuffer()], "foco-anexos-2026-12-18.zip", {
      type: "application/zip",
    });
    await user.upload(screen.getByLabelText("Arquivo de anexos"), file);
    expect(await screen.findByText("Anexos importados: 2 arquivos.")).toBeInTheDocument();
    expect(await db.attachmentFiles.count()).toBe(2);
  });

  it("refuses a .zip that is not a foco attachments backup", async () => {
    const user = userEvent.setup();
    renderSettings();
    await anexosSection();
    await user.upload(
      screen.getByLabelText("Arquivo de anexos"),
      new File(["oi"], "outro.zip", { type: "application/zip" }),
    );
    expect(
      await screen.findByText("Este arquivo não é um backup de anexos do foco."),
    ).toHaveAttribute("role", "alert");
  });

  it("erases attachments with all the data, and Desfazer brings them back", async () => {
    const user = userEvent.setup();
    await twoAttachments();
    renderSettings();

    await user.click(await screen.findByRole("button", { name: "Apagar todos os dados" }));
    await user.click(screen.getByRole("button", { name: "Apagar tudo" }));
    expect(await screen.findByText("Todos os dados foram apagados.")).toBeInTheDocument();
    expect(await db.attachments.count()).toBe(0);

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect(await db.attachmentFiles.count()).toBe(2));
  });
});
