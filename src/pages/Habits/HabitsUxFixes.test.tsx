import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import * as habitsRepo from "../../data/repositories/habitsRepo";
import { loadSeed } from "../../data/seed";
import { markWelcomeSeen } from "../../lib/welcome";
import { MOCK_TODAY } from "../../mocks/data";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
  markWelcomeSeen();
  await db.delete();
  await db.open();
  await loadSeed(MOCK_TODAY);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Habits UX fixes", () => {
  it("shows a clean empty state on /habitos when there are no habits [C-04]", async () => {
    await db.habits.clear();
    await db.habitLogs.clear();

    renderRoute("/habitos");
    expect(await screen.findByText("Nenhum hábito cadastrado ainda.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Criar hábito" })).toBeInTheDocument();
    expect(screen.queryByText("Maior sequência")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Progresso da semana")).not.toBeInTheDocument();
    expect(screen.queryByText("Últimas 12 semanas")).not.toBeInTheDocument();
  });

  it("shows active-empty message and hides routine widgets when all habits are archived [C-04]", async () => {
    const all = await db.habits.toArray();
    await Promise.all(all.map((habit) => db.habits.update(habit.id, { archived: true })));

    renderRoute("/habitos");
    expect(await screen.findByText("Nenhum hábito ativo no momento.")).toBeInTheDocument();
    expect(screen.queryByText("Nenhum hábito cadastrado ainda.")).not.toBeInTheDocument();
    expect(screen.queryByText("Maior sequência")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Progresso da semana")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Arquivados" })).toBeInTheDocument();
  });

  it("falls back to weekly streaks in /habitos summary when only timesPerWeek habits exist [C-06]", async () => {
    await db.habits.clear();
    await db.habitLogs.clear();
    await db.habits.add({
      id: "h-weekly",
      name: "Estudar inglês",
      schedule: { type: "timesPerWeek", count: 3 },
      archived: false,
      createdAt: "2026-11-01T08:00:00-03:00",
    });
    await db.habitLogs.bulkAdd([
      { id: "l1", habitId: "h-weekly", date: "2026-12-08" },
      { id: "l2", habitId: "h-weekly", date: "2026-12-10" },
      { id: "l3", habitId: "h-weekly", date: "2026-12-11" },
    ]);

    renderRoute("/habitos");
    expect(await screen.findByText("Maior sequência")).toBeInTheDocument();
    expect(screen.getByText("1 semana")).toBeInTheDocument();
    // The summary names the habit (the row's title sits in its strike span).
    expect(
      screen.getByText("Estudar inglês", { selector: "span:not(.moment-strike)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("0 de 3 na semana · 1 semana")).toBeInTheDocument();
    expect(screen.queryByText("0 dias")).not.toBeInTheDocument();
  });

  it("includes streak unit in HabitDetail record badge and aligns Total card [C-06][C-07]", async () => {
    await db.habitLogs.where("habitId").equals("habit-ingles").delete();
    // Week of 2026-11-30 hit target (3), week of 2026-12-07 missed (1), so currentStreak=0 & bestStreak=1
    await db.habitLogs.bulkAdd([
      { id: "w1-1", habitId: "habit-ingles", date: "2026-11-30" },
      { id: "w1-2", habitId: "habit-ingles", date: "2026-12-02" },
      { id: "w1-3", habitId: "habit-ingles", date: "2026-12-04" },
      { id: "w2-1", habitId: "habit-ingles", date: "2026-12-08" },
    ]);

    renderRoute("/habitos/habit-ingles");
    expect(await screen.findByText("Recorde: 1 semana")).toBeInTheDocument();
    const statsSection = screen.getByLabelText("Estatísticas do hábito");
    expect(within(statsSection).getByText("Total (dias)")).toBeInTheDocument();
    expect(within(statsSection).getByText("4")).toBeInTheDocument();
  });

  it("uses role='img' on WeekStrip circles and sr-only labels in MonthCalendar [C-05]", async () => {
    renderRoute("/habitos");
    const weekRegion = await screen.findByLabelText("Progresso da semana");
    expect(
      within(weekRegion).getByRole("img", { name: /^Segunda: \d+ de \d+ hábitos?$/ }),
    ).toBeInTheDocument();

    renderRoute("/habitos/habit-leitura");
    expect(
      await screen.findByRole("button", { name: /^14 de dezembro \(hoje\)/ }),
    ).toBeInTheDocument();
  });

  it("supports keyboard tablist navigation, aligned labels and validation hints in HabitForm [C-02][C-08][C-11][C-12]", async () => {
    const user = userEvent.setup();
    renderRoute("/habitos/habit-leitura/editar");

    const allDaysTab = await screen.findByRole("tab", { name: "Todos os dias" });
    const weekdaysTab = screen.getByRole("tab", { name: "Dias específicos" });
    const weeklyTab = screen.getByRole("tab", { name: "Vezes por semana" });

    allDaysTab.focus();
    await user.keyboard("{ArrowRight}");
    expect(weekdaysTab).toHaveFocus();
    expect(weekdaysTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toBeInTheDocument();

    await user.keyboard("{End}");
    expect(weeklyTab).toHaveFocus();
    expect(screen.getByText("Meta semanal")).toBeInTheDocument();

    await user.keyboard("{Home}");
    expect(allDaysTab).toHaveFocus();

    // Unchecking all days in weekdays mode shows validation hint
    await user.click(weekdaysTab);
    for (const dayName of ["Segunda", "Quarta", "Sexta"]) {
      await user.click(screen.getByRole("button", { name: dayName }));
    }
    expect(screen.getByText("Escolha pelo menos um dia da semana.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();

    // Re-enable a day, then clear reminder time to verify hint and touch target
    await user.click(screen.getByRole("button", { name: "Segunda" }));
    const timeInput = screen.getByLabelText("Horário do lembrete");
    expect(timeInput).toHaveClass("min-h-touch");
    expect(timeInput).not.toHaveClass("focus:outline-none");
    fireEvent.change(timeInput, { target: { value: "" } });
    expect(screen.getByText("Informe o horário do lembrete.")).toBeInTheDocument();
  });

  it("prevents double-trigger on archive and delete in HabitEditPage [C-11]", async () => {
    const user = userEvent.setup();
    let resolveArchive!: () => void;
    const updateSpy = vi.spyOn(habitsRepo, "updateHabit").mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveArchive = resolve;
        }),
    );

    renderRoute("/habitos/habit-leitura/editar");
    const archiveBtn = await screen.findByRole("button", { name: "Arquivar hábito" });
    const deleteBtn = screen.getByRole("button", { name: "Excluir hábito" });

    await user.click(archiveBtn);
    expect(archiveBtn).toBeDisabled();
    expect(deleteBtn).toBeDisabled();
    expect(updateSpy).toHaveBeenCalledTimes(1);

    resolveArchive();
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
  });

  it("expands HabitRow link area without breaking checkbox toggle and contains long project chips [C-01][C-03]", async () => {
    const user = userEvent.setup();
    renderRoute("/habitos");

    const link = await screen.findByRole("link", { name: "Ler 20 minutos" });
    expect(link).toHaveClass("after:absolute", "after:inset-0", "break-words");

    const checkbox = screen.getByRole("checkbox", { name: "Concluir Ler 20 minutos" });
    expect(checkbox).toHaveClass("relative", "z-10");
    await user.click(checkbox);
    await waitFor(async () => {
      expect(
        await db.habitLogs.where("[habitId+date]").equals(["habit-leitura", MOCK_TODAY]).count(),
      ).toBe(1);
    });

    renderRoute("/habitos/novo");
    const projectChip = await screen.findByRole("button", { name: "Trabalho de Compiladores" });
    expect(projectChip).toHaveClass("max-w-full");
  });
});
