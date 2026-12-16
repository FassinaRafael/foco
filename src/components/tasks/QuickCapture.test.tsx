import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { QuickCapture } from "./QuickCapture";

// Wednesday.
const TODAY = "2026-12-16";
const TOMORROW = "2026-12-17";
const PROJECTS = [
  { id: "p1", name: "Pessoal" },
  { id: "p2", name: "Faculdade" },
];

function setup() {
  const onAddTask = vi.fn();
  const onAddNote = vi.fn();
  const onClose = vi.fn();
  render(
    <QuickCapture
      open
      onClose={onClose}
      projects={PROJECTS}
      todayIso={TODAY}
      tomorrowIso={TOMORROW}
      onAddTask={onAddTask}
      onAddNote={onAddNote}
    />,
  );
  return { user: userEvent.setup(), onAddTask, onAddNote };
}

describe("QuickCapture reading the text", () => {
  it("fills date, time, project and priority from the text", async () => {
    const { user, onAddTask } = setup();
    await user.type(screen.getByLabelText("Descrição do item"), "Dentista sexta 15h #pessoal !");

    expect(screen.getByText("Entendi: sex, 18 dez · 15:00 · Pessoal · Alta")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Escolher" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(onAddTask).toHaveBeenCalledWith({
      title: "Dentista",
      dueDate: "2026-12-18",
      dueTime: "15:00",
      projectId: "p1",
      priority: "high",
    });
  });

  it("keeps the text as written after Ignorar", async () => {
    const { user, onAddTask } = setup();
    await user.type(screen.getByLabelText("Descrição do item"), "Ler amanhã");
    await user.click(screen.getByRole("button", { name: "Ignorar" }));

    expect(screen.queryByText(/Entendi/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(onAddTask).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Ler amanhã", dueDate: TODAY }),
    );
  });

  it("lets a tapped chip win over the text for that field", async () => {
    const { user, onAddTask } = setup();
    await user.type(screen.getByLabelText("Descrição do item"), "Prova sexta 9h");
    await user.click(screen.getByRole("button", { name: "Hoje" }));

    expect(screen.getByText("Entendi: 09:00")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(onAddTask).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Prova", dueDate: TODAY, dueTime: "09:00" }),
    );
  });

  it("does not read the text of a note", async () => {
    const { user, onAddNote } = setup();
    await user.click(screen.getByRole("tab", { name: "Nota" }));
    await user.type(screen.getByLabelText("Descrição do item"), "Ideia para sexta #pessoal");

    expect(screen.queryByText(/Entendi/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(onAddNote).toHaveBeenCalledWith({
      title: "Ideia para sexta #pessoal",
      projectId: undefined,
    });
  });
});
