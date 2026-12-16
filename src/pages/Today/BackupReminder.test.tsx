import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import {
  getBackupSnoozedUntil,
  getLastBackupAt,
  setLastBackupAt,
} from "../../data/repositories/backupRepo";
import { createTask } from "../../data/repositories/tasksRepo";
import { markDayPlanned } from "../../lib/dayPlanStore";
import { markWelcomeSeen } from "../../lib/welcome";

function renderHoje() {
  const router = createMemoryRouter(routes, { initialEntries: ["/"] });
  render(<RouterProvider router={router} />);
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-16T10:00:00-03:00"));
  localStorage.clear();
  markWelcomeSeen();
  markDayPlanned("2026-12-16");
  URL.createObjectURL = vi.fn(() => "blob:foco");
  URL.revokeObjectURL = vi.fn();
  await db.delete();
  await db.open();
  await createTask({ title: "Ler capítulo", dueDate: "2026-12-16" });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Backup reminder on Hoje", () => {
  it("makes a backup in one tap when there was never one here", async () => {
    const user = userEvent.setup();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    renderHoje();

    expect(await screen.findByText(/Você ainda não fez backup neste aparelho/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Fazer backup" }));

    await waitFor(() => expect(click).toHaveBeenCalledTimes(1));
    expect(getLastBackupAt()).toBe(new Date("2026-12-16T10:00:00-03:00").toISOString());
    expect(await screen.findByText(/Backup salvo/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Fazer backup" })).not.toBeInTheDocument();
  });

  it("hides for 3 days on Depois", async () => {
    setLastBackupAt("2026-12-01T10:00:00-03:00");
    const user = userEvent.setup();
    renderHoje();

    expect(await screen.findByText(/Seu último backup foi há 15 dias/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Depois" }));
    expect(screen.queryByRole("button", { name: "Fazer backup" })).not.toBeInTheDocument();
    expect(getBackupSnoozedUntil()).toBe(new Date("2026-12-19T10:00:00-03:00").toISOString());
  });

  it("stays out of the way with a recent backup", async () => {
    setLastBackupAt("2026-12-12T10:00:00-03:00");
    renderHoje();
    await screen.findAllByText("Ler capítulo");
    expect(screen.queryByRole("button", { name: "Fazer backup" })).not.toBeInTheDocument();
  });
});
