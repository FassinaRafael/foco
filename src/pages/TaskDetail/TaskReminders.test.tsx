import { fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter, RouterProvider, createMemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import { createTask } from "../../data/repositories/tasksRepo";
import { useQuickCaptureActions } from "../useQuickCaptureActions";

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
  localStorage.clear();
  await db.delete();
  await db.open();
});

afterEach(() => {
  vi.useRealTimers();
});

function renderTask(id: string) {
  const router = createMemoryRouter(routes, { initialEntries: [`/tarefas/${id}`] });
  render(<RouterProvider router={router} />);
}

describe("Lembrar on the task", () => {
  it("turns on at the time with the first time set, then cycles the choices", async () => {
    const user = userEvent.setup();
    const task = await createTask({ title: "Dentista", dueDate: "2026-12-18" });
    renderTask(task.id);

    expect(await screen.findByLabelText("Horário da tarefa")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Lembrar/ })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Horário da tarefa"), { target: { value: "15:00" } });
    await waitFor(async () =>
      expect(await db.tasks.get(task.id)).toMatchObject({ dueTime: "15:00", remindBefore: 0 }),
    );
    const row = await screen.findByRole("button", { name: /Lembrar/ });
    expect(row).toHaveTextContent("Na hora");
    expect(row).toHaveTextContent("Notificações desligadas em Ajustes");

    await user.click(row);
    await waitFor(async () => expect((await db.tasks.get(task.id))?.remindBefore).toBe(10));
    // The row reads the task through a live query, which re-renders a moment after the write.
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Lembrar/ })).toHaveTextContent("10 min antes"),
    );
  });

  it("keeps a reminder that was turned off when the time changes", async () => {
    const task = await createTask({ title: "Dentista", dueDate: "2026-12-18", dueTime: "15:00" });
    renderTask(task.id);

    const row = await screen.findByRole("button", { name: /Lembrar/ });
    expect(row).toHaveTextContent("Não lembrar");
    expect(row).not.toHaveTextContent("Notificações desligadas");

    fireEvent.change(screen.getByLabelText("Horário da tarefa"), { target: { value: "16:00" } });
    await waitFor(async () => expect((await db.tasks.get(task.id))?.dueTime).toBe("16:00"));
    expect((await db.tasks.get(task.id))?.remindBefore).toBeUndefined();
  });
});

describe("quick capture", () => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter>{children}</MemoryRouter>
  );

  it("gives a task captured with a time a reminder at that time, and none without", async () => {
    const { result } = renderHook(() => useQuickCaptureActions([]), { wrapper });
    await result.current.onAddTask?.({
      title: "Dentista",
      dueDate: "2026-12-18",
      dueTime: "15:00",
      priority: "medium",
    });
    await result.current.onAddTask?.({
      title: "Mercado",
      dueDate: "2026-12-18",
      priority: "medium",
    });

    const tasks = await db.tasks.toArray();
    expect(tasks.find((task) => task.title === "Dentista")?.remindBefore).toBe(0);
    expect(tasks.find((task) => task.title === "Mercado")).not.toHaveProperty("remindBefore");
  });
});
