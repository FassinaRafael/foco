import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { EventCard } from "../../components/calendar/EventCard";
import { EventForm } from "../../components/calendar/EventForm";
import { QuickBlockSheet } from "../../components/calendar/QuickBlockSheet";
import { FocusSheet } from "../../components/focus/FocusSheet";
import { UpNextCard } from "../../components/focus/UpNextCard";
import { TaskRow } from "../../components/tasks/TaskRow";
import { db } from "../../data/db";
import { loadSeed } from "../../data/seed";
import { MOCK_TODAY } from "../../mocks/data";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("Today UX fixes", () => {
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

  it("wraps continuous long titles and preserves 44px touch targets [A-01] [A-05]", async () => {
    renderRoute("/");

    const habitsHeading = await screen.findByRole("heading", { name: "Hábitos" });
    const habitsSection = habitsHeading.closest("section")!;
    expect(within(habitsSection).getByRole("link", { name: "Ver tudo" })).toHaveClass(
      "min-h-touch",
    );

    const longTitle = "SupercalifragilisticexpialidociousSemEspacos";
    const { container } = render(
      <RouterProvider
        router={createMemoryRouter([
          {
            path: "/",
            element: (
              <>
                <ul>
                  <TaskRow
                    id="t1"
                    title={longTitle}
                    done={false}
                    onToggle={vi.fn()}
                    to="/tarefas/t1"
                  />
                </ul>
                <EventCard timeLabel="10:00–11:00" title={longTitle} to="/agenda/e1" />
                <UpNextCard
                  state="finished"
                  title={longTitle}
                  canCompleteTask={false}
                  onCompleteTask={vi.fn()}
                  onExtend={vi.fn()}
                  onDismiss={vi.fn()}
                />
                <FocusSheet
                  open
                  onClose={vi.fn()}
                  title={longTitle}
                  minutes={25}
                  onMinutesChange={vi.fn()}
                  onConfirm={vi.fn()}
                  confirmLabel="Começar foco"
                />
              </>
            ),
          },
        ])}
      />,
    );

    const taskLink = screen.getAllByRole("link", { name: longTitle })[0]!;
    expect(taskLink).toHaveClass("min-h-touch", "min-w-0");
    // The title text sits in the strike span; its block wraps it.
    expect(within(taskLink).getByText(longTitle).parentElement).toHaveClass(
      "min-w-0",
      "break-words",
    );

    const eventLink = screen.getByRole("link", { name: `${longTitle}, 10:00–11:00` });
    expect(eventLink).toHaveClass("min-w-0");
    expect(within(eventLink).getByText(longTitle)).toHaveClass("break-words");

    const finishedTitle = container.querySelector("section[aria-label='Foco'] span.break-words");
    expect(finishedTitle).toHaveTextContent(longTitle);

    const sheetHeading = screen.getByRole("heading", { name: longTitle });
    expect(sheetHeading).toHaveClass("break-words");
  });

  it("resets QuickCapture active tab to Tarefa when closed and reopened [A-03]", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Adicionar item rápido" }));
    await user.click(screen.getByRole("tab", { name: "Nota" }));
    expect(screen.getByRole("tab", { name: "Nota" })).toHaveAttribute("aria-selected", "true");

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Adicionar item rápido" }));
    expect(screen.getByRole("tab", { name: "Tarefa" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Nota" })).toHaveAttribute("aria-selected", "false");
  });

  it("prevents duplicate items on rapid double-click in QuickCapture [A-04]", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Adicionar item rápido" }));
    await user.type(screen.getByLabelText("Descrição do item"), "Evitar duplicado");

    const submit = screen.getByRole("button", { name: "Adicionar" });
    fireEvent.click(submit);
    fireEvent.click(submit);

    await waitFor(async () => {
      expect(await db.tasks.filter((t) => t.title === "Evitar duplicado").count()).toBe(1);
    });
  });

  it("submits QuickCapture on Enter without Shift and keeps focus outline visible [A-06]", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    await user.click(await screen.findByRole("button", { name: "Adicionar item rápido" }));
    const textarea = screen.getByLabelText("Descrição do item");
    expect(textarea).not.toHaveClass("focus:outline-none");

    await user.type(textarea, "Linha 1");
    await user.keyboard("{Shift>}{Enter}{/Shift}");
    expect(screen.getByRole("dialog", { name: "Captura rápida" })).toBeInTheDocument();

    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await screen.findByText("Linha 1")).toBeInTheDocument();
  });

  it("focuses the sheet heading instead of the text input when QuickBlockSheet opens [A-07]", () => {
    render(
      <QuickBlockSheet
        open
        onClose={vi.fn()}
        now={new Date("2026-12-14T10:30:00-03:00")}
        today="2026-12-14"
        busyOn={() => []}
        describeDay={() => "Hoje"}
        suggestions={["Tarefa A"]}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Novo bloco" })).toHaveFocus();
    expect(screen.getByLabelText("Título do bloco")).not.toHaveFocus();
  });

  it("confirms before discarding unsaved changes in EventForm [A-11]", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <EventForm
        title="Novo evento"
        onClose={onClose}
        closeLabel="Fechar"
        submitLabel="Criar evento"
        initialValues={{ title: "", date: "2026-12-14", startTime: "11:00" }}
        onSubmit={vi.fn()}
      />,
    );

    // Clean form closes directly without confirmation.
    await user.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText("Nome do evento"), "Rascunho importante");
    await user.click(screen.getByRole("button", { name: "Fechar" }));

    const dialog = screen.getByRole("dialog", { name: "Descartar alterações?" });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Continuar editando" })).toHaveFocus();

    await user.click(within(dialog).getByRole("button", { name: "Continuar editando" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Fechar" }));
    await user.click(screen.getByRole("button", { name: "Descartar" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
