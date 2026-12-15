import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { markWelcomeSeen } from "../lib/welcome";
import { routes } from "./routes";

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
}

beforeEach(() => {
  // Empty database here: skip the first-open welcome screen.
  markWelcomeSeen();
});

describe("app routes", () => {
  it("renders Hoje by default with its tab active", async () => {
    renderAt("/");
    expect(await screen.findByRole("heading", { name: "Hoje" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hoje" })).toHaveAttribute("aria-current", "page");
  });

  it("navigates between tabs", async () => {
    renderAt("/");
    await userEvent.click(screen.getByRole("link", { name: "Hábitos" }));
    expect(await screen.findByRole("heading", { name: "Hábitos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hoje" })).not.toHaveAttribute("aria-current");

    await userEvent.click(screen.getByRole("link", { name: "Ajustes" }));
    expect(await screen.findByRole("heading", { name: "Ajustes" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ajustes" })).toHaveAttribute("aria-current", "page");
  });
});
