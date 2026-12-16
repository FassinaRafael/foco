import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { loadSeed } from "../../data/seed";
import { MOCK_TODAY } from "../../mocks/data";

function renderRoute(...entries: string[]) {
  const router = createMemoryRouter(routes, {
    initialEntries: entries,
    initialIndex: entries.length - 1,
  });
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
  vi.restoreAllMocks();
});

describe("Agenda improvements", () => {
  it("moves between views with the arrows on the view switcher, keeping the date", async () => {
    const user = userEvent.setup();
    const router = renderRoute("/agenda?data=2026-12-16&vista=dia");

    const dayTab = await screen.findByRole("tab", { name: "Dia" });
    dayTab.focus();
    await user.keyboard("{ArrowRight}");

    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Semana" })).toHaveAttribute("aria-selected", "true"),
    );
    expect(router.state.location.search).toBe("?data=2026-12-16&vista=semana");
  });
});
