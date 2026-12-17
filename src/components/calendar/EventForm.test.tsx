import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EventForm } from "./EventForm";

const formatRepeat = (rule: { type: string }) => `regra ${rule.type}`;

describe("EventForm repeat", () => {
  it("repeats weekly on the event's weekday and sends the end of the repetition", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <EventForm
        title="Novo evento"
        onClose={vi.fn()}
        closeLabel="Fechar"
        submitLabel="Criar evento"
        initialValues={{ title: "Aula", date: "2026-12-14", startTime: "09:00" }}
        onSubmit={onSubmit}
        formatRepeat={formatRepeat}
      />,
    );

    expect(screen.getByRole("button", { name: /Repetir.*Não repete/ })).toBeInTheDocument();
    expect(screen.queryByLabelText("Termina em (opcional)")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Repetir/ }));
    await user.click(screen.getByRole("button", { name: "Semanal" }));
    expect(screen.getByRole("button", { name: "Segunda" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Aplicar" }));

    expect(screen.getByRole("button", { name: /Repetir.*regra weekly/ })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Termina em (opcional)"), "2027-01-31");
    await user.click(screen.getByRole("button", { name: "Criar evento" }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        repeat: { type: "weekly", interval: 1, days: [1] },
        repeatUntil: "2027-01-31",
      }),
    );
  });

  it("shows the notice while the event repeats", () => {
    render(
      <EventForm
        title="Editar evento"
        onClose={vi.fn()}
        closeLabel="Cancelar edição"
        submitLabel="Salvar alterações"
        initialValues={{
          title: "Aula",
          date: "2026-12-14",
          startTime: "09:00",
          repeat: { type: "daily", interval: 1 },
        }}
        onSubmit={vi.fn()}
        formatRepeat={formatRepeat}
        repeatNotice="Vale para todos os dias."
      />,
    );
    expect(screen.getByText("Vale para todos os dias.")).toBeInTheDocument();
    expect(screen.getByLabelText("Termina em (opcional)")).toBeInTheDocument();
  });
});

describe("EventForm habit", () => {
  const habits = [
    { id: "gym", name: "Academia", repeat: { type: "weekly" as const, interval: 1, days: [1, 3] } },
    { id: "read", name: "Ler" },
  ];

  it("names the block after the picked habit, offers its days and sends its id", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <EventForm
        title="Novo evento"
        onClose={vi.fn()}
        closeLabel="Fechar"
        submitLabel="Criar evento"
        initialValues={{ title: "", date: "2026-12-14", startTime: "18:00" }}
        onSubmit={onSubmit}
        formatRepeat={formatRepeat}
        habits={habits}
      />,
    );

    const group = screen.getByRole("group", { name: "Hábito" });
    await user.click(within(group).getByRole("button", { name: "Academia" }));
    expect(screen.getByLabelText("Nome do evento")).toHaveValue("Academia");
    expect(screen.getByRole("button", { name: /Repetir.*regra weekly/ })).toBeInTheDocument();

    // Switching keeps the repetition already set; the name follows the habit.
    await user.click(within(group).getByRole("button", { name: "Ler" }));
    expect(screen.getByLabelText("Nome do evento")).toHaveValue("Ler");
    await user.click(screen.getByRole("button", { name: "Criar evento" }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Ler",
        habitId: "read",
        repeat: { type: "weekly", interval: 1, days: [1, 3] },
      }),
    );
  });

  it("keeps a name the user typed and drops the habit with Nenhum", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <EventForm
        title="Editar evento"
        onClose={vi.fn()}
        closeLabel="Cancelar edição"
        submitLabel="Salvar alterações"
        initialValues={{ title: "Treino de perna", date: "2026-12-14", startTime: "18:00" }}
        onSubmit={onSubmit}
        habits={habits}
      />,
    );

    const group = screen.getByRole("group", { name: "Hábito" });
    await user.click(within(group).getByRole("button", { name: "Academia" }));
    expect(screen.getByLabelText("Nome do evento")).toHaveValue("Treino de perna");
    await user.click(within(group).getByRole("button", { name: "Nenhum" }));
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty("habitId");
  });

  it("hides the field without habits", () => {
    render(
      <EventForm
        title="Novo evento"
        onClose={vi.fn()}
        closeLabel="Fechar"
        submitLabel="Criar evento"
        initialValues={{ title: "", date: "2026-12-14", startTime: "18:00" }}
        onSubmit={vi.fn()}
      />,
    );
    expect(screen.queryByRole("group", { name: "Hábito" })).toBeNull();
  });
});
