import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import type { Project, Task } from "../../data/types";
import { markWelcomeSeen } from "../../lib/welcome";

const TODAY = "2026-12-16";

function project(id: string, dueDate: string): Project {
  return {
    id,
    name: `Projeto ${id}`,
    area: "pessoal",
    dueDate,
    status: "active",
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
  };
}

function task(id: string, projectId: string, done: boolean): Task {
  return {
    id,
    title: `Tarefa ${id}`,
    projectId,
    priority: "medium",
    done,
    doneAt: done ? "2026-12-15T12:00:00.000Z" : undefined,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
  };
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T10:30:00-03:00`));
  await db.delete();
  await db.open();
  markWelcomeSeen();
  await db.projects.bulkAdd([
    project("futuro", "2026-12-20"),
    project("entregue", "2026-12-10"),
    project("atrasado", "2026-12-12"),
  ]);
  await db.tasks.bulkAdd([
    task("f1", "futuro", false),
    task("e1", "entregue", true),
    task("e2", "entregue", true),
    task("a1", "atrasado", false),
  ]);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Projetos deadlines in the palette", () => {
  it("shows upcoming in milestone, delivered in positive and late in urgent", async () => {
    render(
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/projetos"] })} />,
    );

    expect(await screen.findByText("em 4 dias")).toHaveClass("bg-milestone-tint");
    expect(screen.getByText("Entregue")).toHaveClass("bg-positive-tint");
    expect(screen.getByText("atrasado")).toHaveClass("bg-urgent-bg");

    const delivered = screen.getByRole("progressbar", { name: "Progresso de Projeto entregue" });
    expect(delivered.querySelectorAll(".bg-positive")).toHaveLength(2);
    const open = screen.getByRole("progressbar", { name: "Progresso de Projeto futuro" });
    expect(open.querySelector(".bg-positive")).toBeNull();
    expect(open.querySelector(".bg-track-striped")).toBeNull();
    expect(open.querySelector(".bg-track")).not.toBeNull();
  });

  it("marks a delivered project in its detail", async () => {
    render(
      <RouterProvider
        router={createMemoryRouter(routes, { initialEntries: ["/projetos/entregue"] })}
      />,
    );
    expect(await screen.findByText("Entregue · prazo 10 dez")).toHaveClass("bg-positive-tint");
    const ring = screen.getByRole("img", { name: "Progresso de Projeto entregue: 100%" });
    expect(ring.querySelectorAll(".stroke-positive")).toHaveLength(2);
  });
});
