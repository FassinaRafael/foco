import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createTask } from "../../data/repositories/tasksRepo";
import { markDayPlanned } from "../../lib/dayPlanStore";
import { markWeekReviewed } from "../../lib/weekReviewStore";
import { markWelcomeSeen } from "../../lib/welcome";

const TODAY = "2026-12-17";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T10:00:00-03:00`));
  localStorage.clear();
  markDayPlanned(TODAY);
  markWeekReviewed(TODAY);
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("app icon shortcuts on Hoje", () => {
  it("Nova tarefa opens the quick capture, even on a first open, and leaves the address", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/?novo=tarefa");
    const sheet = await screen.findByRole("dialog", { name: "Captura rápida" });
    expect(sheet).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Tarefa" })).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(router.state.location.search).toBe(""));
    expect(screen.queryByRole("dialog", { name: "Captura rápida" })).not.toBeInTheDocument();
  });

  it("Focar opens the focus sheet for the suggested task", async () => {
    markWelcomeSeen();
    await createTask({ title: "Estudar cálculo", dueDate: TODAY });
    const router = renderRoute("/?focar=1");
    expect(
      await screen.findByRole("dialog", { name: "Foco: Estudar cálculo" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.search).toBe(""));
  });

  it("Focar starts a free session when nothing is suggested", async () => {
    markWelcomeSeen();
    renderRoute("/?focar=1");
    expect(await screen.findByRole("dialog", { name: "Foco: Foco" })).toBeInTheDocument();
  });
});
