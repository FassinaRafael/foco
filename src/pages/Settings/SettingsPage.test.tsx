import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { readAllData, setLastBackupAt } from "../../data/repositories/backupRepo";
import { createTask } from "../../data/repositories/tasksRepo";
import { loadSeed } from "../../data/seed";
import { buildBackup, parseBackup, serializeBackup } from "../../lib/backup";
import { THEME_STORAGE_KEY } from "../../lib/theme";
import { hasSeenWelcome } from "../../lib/welcome";

function renderSettings() {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/ajustes"] })} />);
}

function jsonFile(text: string, name = "foco-backup.json") {
  return new File([text], name, { type: "application/json" });
}

let downloaded: Blob | null = null;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
  localStorage.clear();
  document.documentElement.classList.remove("dark");
  downloaded = null;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    downloaded = blob;
    return "blob:backup";
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  await db.delete();
  await db.open();
  await loadSeed("2026-12-14");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Settings → backup", () => {
  it("points out a backup older than a week, and stays quiet with a recent one", async () => {
    setLastBackupAt("2026-12-05T09:00:00-03:00");
    const { unmount } = render(
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/ajustes"] })} />,
    );
    expect(
      await screen.findByText(
        "Seu último backup foi há 9 dias. Seus dados ficam só aqui, então vale exportar uma cópia.",
      ),
    ).toBeInTheDocument();
    unmount();

    setLastBackupAt("2026-12-10T09:00:00-03:00");
    renderSettings();
    expect(await screen.findByText("Último backup: 10 dez")).toBeInTheDocument();
    expect(screen.queryByText(/vale exportar uma cópia/)).not.toBeInTheDocument();
  });

  it("exports every record as a valid backup and remembers the date", async () => {
    const user = userEvent.setup();
    renderSettings();
    expect(
      await screen.findByText(
        "Você ainda não fez backup neste aparelho. Seus dados ficam só aqui, então vale exportar uma cópia.",
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Exportar backup (JSON)" }));

    expect(await screen.findByText(/Backup exportado: 6 projetos, 15 tarefas/)).toBeInTheDocument();
    expect(screen.getByText("Último backup: 14 dez")).toBeInTheDocument();
    expect(downloaded).not.toBeNull();
    const parsed = parseBackup(await downloaded!.text());
    expect(parsed.ok && parsed.backup.data).toEqual(await readAllData());
  });

  it("imports a backup after confirmation and can undo it", async () => {
    const user = userEvent.setup();
    const original = await readAllData();
    const backup = buildBackup(
      {
        ...original,
        tasks: original.tasks.slice(0, 2).map((t) => ({ ...t, parentId: undefined })),
      },
      "2026-12-10T12:00:00.000Z",
    );
    renderSettings();

    await user.upload(
      await screen.findByLabelText("Arquivo de backup"),
      jsonFile(serializeBackup(backup)),
    );
    const sheet = await screen.findByRole("dialog", { name: "Importar backup" });
    expect(within(sheet).getByText(/foco-backup\.json/)).toBeInTheDocument();
    expect(await db.tasks.count()).toBe(15); // nothing changes before confirming

    await user.click(within(sheet).getByRole("button", { name: "Substituir dados" }));
    expect(await screen.findByText(/Backup importado: 6 projetos, 2 tarefas/)).toBeInTheDocument();
    expect(await db.tasks.count()).toBe(2);

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await screen.findByText("Pronto, seus dados anteriores voltaram.")).toBeInTheDocument();
    expect(await readAllData()).toEqual(original);
  });

  it("rejects an invalid file without touching the data", async () => {
    const user = userEvent.setup();
    await createTask({ title: "Só minha" });
    const before = await readAllData();
    renderSettings();

    await user.upload(
      await screen.findByLabelText("Arquivo de backup"),
      jsonFile('{"app":"outro"}'),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Este arquivo não é um backup do Foco.",
    );
    expect(screen.getByRole("alert")).toHaveClass("text-danger");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await readAllData()).toEqual(before);
  });

  it("clears everything after confirmation, marks welcome seen, and keeps undo across navigation", async () => {
    const user = userEvent.setup();
    const original = await readAllData();
    renderSettings();

    await user.click(await screen.findByRole("button", { name: "Apagar todos os dados" }));
    const sheet = screen.getByRole("dialog", { name: "Apagar todos os dados" });
    // The safe action has focus: Enter right after opening cancels instead of deleting.
    expect(within(sheet).getByRole("button", { name: "Cancelar" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await db.tasks.count()).toBe(15);

    await user.click(screen.getByRole("button", { name: "Apagar todos os dados" }));
    await user.click(screen.getByRole("button", { name: "Apagar tudo" }));
    expect(await screen.findByText("Todos os dados foram apagados.")).toBeInTheDocument();
    expect(hasSeenWelcome()).toBe(true);
    expect(await db.projects.count()).toBe(0);
    // Empty database: example data is offered again and "Apagar" disappears.
    expect(await screen.findByText("Carregar dados de exemplo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Apagar todos os dados" })).not.toBeInTheDocument();

    // Navigate to Hoje: Welcome does NOT reappear and Toast Undo survives navigation.
    await user.click(screen.getByRole("link", { name: "Voltar para Hoje" }));
    expect(await screen.findByRole("heading", { name: "Hoje" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Boas-vindas ao Foco" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(async () => expect(await readAllData()).toEqual(original));
  });
});

describe("Settings → notifications", () => {
  it("explains when the browser cannot receive notifications", async () => {
    renderSettings();
    // jsdom has no PushManager, like an unsupported browser.
    expect(await screen.findByText(/Este navegador não recebe notificações/)).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Lembretes de hábitos e tarefas" })).toBeDisabled();
  });
});

describe("Settings → areas", () => {
  it("adds, renames and deletes an area, with undo", async () => {
    const user = userEvent.setup();
    renderSettings();
    const section = await screen.findByRole("region", { name: "Áreas dos projetos" });

    await user.click(within(section).getByRole("button", { name: "Nova área" }));
    await user.type(within(section).getByLabelText("Nome da nova área"), "Freelas{Enter}");
    expect(await within(section).findByText("Freelas")).toBeInTheDocument();

    await user.click(within(section).getByRole("button", { name: "Renomear área Freelas" }));
    const field = within(section).getByLabelText("Novo nome para Freelas");
    await user.clear(field);
    await user.type(field, "Bicos{Enter}");
    expect(await within(section).findByText("Bicos")).toBeInTheDocument();

    await user.click(within(section).getByRole("button", { name: "Excluir área Bicos" }));
    await waitFor(() => expect(within(section).queryByText("Bicos")).not.toBeInTheDocument());
    await user.click(await screen.findByRole("button", { name: "Desfazer" }));
    expect(await within(section).findByText("Bicos")).toBeInTheDocument();
  });

  it("does not delete an area that has projects", async () => {
    const user = userEvent.setup();
    renderSettings();
    const section = await screen.findByRole("region", { name: "Áreas dos projetos" });
    expect(within(section).getAllByText("2 projetos")).toHaveLength(3);

    await user.click(within(section).getByRole("button", { name: "Excluir área Faculdade" }));
    expect(await screen.findByText(/"Faculdade" tem projetos/)).toBeInTheDocument();
    expect(await db.areas.get("faculdade")).toBeDefined();
  });
});

describe("Settings → appearance", () => {
  it("switches theme between Sistema, Escuro and Claro and persists preference", async () => {
    const user = userEvent.setup();
    renderSettings();

    const group = await screen.findByRole("radiogroup", { name: "Tema" });
    expect(within(group).getByRole("radio", { name: "Sistema" })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    await user.click(within(group).getByRole("radio", { name: "Escuro" }));

    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(within(group).getByRole("radio", { name: "Escuro" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(within(group).getByRole("radio", { name: "Sistema" })).toHaveAttribute(
      "aria-checked",
      "false",
    );

    await user.click(within(group).getByRole("radio", { name: "Claro" }));

    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(within(group).getByRole("radio", { name: "Claro" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(within(group).getByRole("radio", { name: "Escuro" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });
});
