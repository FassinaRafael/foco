import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOAST_DURATION_MS, TOAST_EXIT_MS, TOAST_UNDONE_MS, ToastProvider } from "./ToastProvider";
import { useToast, type ToastOptions } from "./toastContext";

function Trigger({ options }: { options: ToastOptions }) {
  const showToast = useToast();
  return (
    <button type="button" onClick={() => showToast(options)}>
      mostrar
    </button>
  );
}

function renderWith(options: ToastOptions) {
  render(
    <ToastProvider>
      <Trigger options={options} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "mostrar" }));
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ToastProvider", () => {
  it("announces the message in a live region and hides it after the timeout", () => {
    renderWith({ message: "Tarefa excluída." });
    expect(screen.getByRole("status")).toHaveTextContent("Tarefa excluída.");

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(screen.getByText("Tarefa excluída.")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Tarefa excluída.")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("runs the action once, says it worked, then leaves", () => {
    const onAction = vi.fn();
    renderWith({ message: "Tarefa excluída.", actionLabel: "Desfazer", onAction });
    const undo = screen.getByRole("button", { name: "Desfazer" });
    fireEvent.click(undo);
    fireEvent.click(undo);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Desfeito");
    expect(screen.queryByText("Tarefa excluída.")).not.toBeInTheDocument();
    // The buttons fade in place and leave the tab order.
    expect(screen.queryByRole("button", { name: "Desfazer" })).not.toBeInTheDocument();
    expect(undo.className).toContain("opacity-0");
    expect(undo.tabIndex).toBe(-1);

    act(() => vi.advanceTimersByTime(TOAST_UNDONE_MS));
    const card = screen.getByText("Desfeito").parentElement;
    expect(card?.className).toContain("animate-toast-out");
    act(() => vi.advanceTimersByTime(TOAST_EXIT_MS));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("uses the caller's words for the confirmation", () => {
    renderWith({
      message: "Tarefa excluída.",
      actionLabel: "Desfazer",
      onAction: vi.fn(),
      undoneMessage: "Tarefa de volta",
    });
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(screen.getByRole("status")).toHaveTextContent("Tarefa de volta");
  });

  it("refills the life line from where it was", () => {
    renderWith({ message: "Tarefa excluída.", actionLabel: "Desfazer", onAction: vi.fn() });
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS / 4));
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    const line = document.querySelector<HTMLElement>("[data-toast-life]");
    expect(line?.className).toContain("animate-toast-rewind");
    expect(line?.className).not.toContain("animate-toast-life");
    expect(line?.style.getPropertyValue("--toast-life-left")).toBe("0.75");
  });

  it("keeps a toast the action shows (an error) instead of closing it", () => {
    function Failing() {
      const showToast = useToast();
      return (
        <button
          type="button"
          onClick={() =>
            showToast({
              message: "Tarefa excluída.",
              actionLabel: "Desfazer",
              onAction: () => showToast({ message: "Não foi possível desfazer." }),
            })
          }
        >
          mostrar
        </button>
      );
    }
    render(
      <ToastProvider>
        <Failing />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "mostrar" }));
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    act(() => vi.advanceTimersByTime(TOAST_UNDONE_MS + TOAST_EXIT_MS));
    expect(screen.getByText("Não foi possível desfazer.")).toBeInTheDocument();
  });

  it("pauses while focused and restarts the timer for a new toast", () => {
    renderWith({ message: "Tarefa excluída.", actionLabel: "Desfazer", onAction: vi.fn() });
    fireEvent.focusIn(screen.getByRole("button", { name: "Desfazer" }));
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS * 2));
    expect(screen.getByText("Tarefa excluída.")).toBeInTheDocument();

    fireEvent.focusOut(screen.getByRole("button", { name: "Desfazer" }));
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1000));
    fireEvent.click(screen.getByRole("button", { name: "mostrar" }));
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(screen.getByText("Tarefa excluída.")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Tarefa excluída.")).not.toBeInTheDocument();
  });

  it("throws a clear error outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Trigger options={{ message: "x" }} />)).toThrow(
      "useToast must be used inside ToastProvider",
    );
  });
});

describe("Toast close button and life line", () => {
  it("closes with the X without running the action", () => {
    const onAction = vi.fn();
    renderWith({ message: "Tarefa excluída.", actionLabel: "Desfazer", onAction });
    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    expect(onAction).not.toHaveBeenCalled();
    expect(screen.queryByText("Tarefa excluída.")).not.toBeInTheDocument();
  });

  it("shows a life line that lasts the toast's duration and pauses while held", () => {
    renderWith({ message: "Tarefa excluída.", actionLabel: "Desfazer", onAction: vi.fn() });
    const line = document.querySelector<HTMLElement>("[data-toast-life]");
    expect(line).not.toBeNull();
    expect(line?.className).toContain("animate-toast-life");
    expect(line?.style.animationDuration).toBe(`${TOAST_DURATION_MS}ms`);
    expect(line?.style.animationPlayState).toBe("running");

    fireEvent.focusIn(screen.getByRole("button", { name: "Desfazer" }));
    expect(line?.style.animationPlayState).toBe("paused");
  });

  it("resumes with the time that was left, like the line", () => {
    renderWith({ message: "Tarefa excluída.", actionLabel: "Desfazer", onAction: vi.fn() });
    act(() => vi.advanceTimersByTime(4000));
    fireEvent.focusIn(screen.getByRole("button", { name: "Desfazer" }));
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS * 2));
    fireEvent.focusOut(screen.getByRole("button", { name: "Desfazer" }));

    act(() => vi.advanceTimersByTime(1999));
    expect(screen.getByText("Tarefa excluída.")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Tarefa excluída.")).not.toBeInTheDocument();
  });
});

function renderAt(placement: "above-tabbar-fab" | "bottom", withDialog = false) {
  render(
    <ToastProvider placement={placement}>
      <Trigger
        options={{ message: "Tarefa excluída", actionLabel: "Desfazer", onAction: () => {} }}
      />
      {withDialog && <section role="dialog" aria-modal="true" aria-label="Folha" />}
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "mostrar" }));
}

describe("Toast position", () => {
  it("shows at the bottom, above the tab bar and the FAB row, as an app card", () => {
    renderAt("above-tabbar-fab");
    const region = screen.getByRole("status");
    expect(region.className).toContain(
      "bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing-gutter)+var(--spacing-fab)",
    );
    expect(region.className).not.toContain("top-");
    // Above bottom sheets (z-40).
    expect(region.className).toContain("z-50");
    const card = screen.getByText("Tarefa excluída").parentElement;
    expect(card?.className).toContain("bg-surface");
    expect(card?.className).toContain("animate-toast-in");
  });

  it("goes to the top while a sheet or dialog is open, so it never covers its buttons", () => {
    renderAt("above-tabbar-fab", true);
    const region = screen.getByRole("status");
    expect(region.className).toContain("top-[calc(env(safe-area-inset-top)");
    expect(region.className).not.toContain("bottom-");
    const card = screen.getByText("Tarefa excluída").parentElement;
    expect(card?.className).toContain("animate-toast-down");
  });

  it("moves up when a sheet opens over a toast already on screen", async () => {
    function SheetToggle() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            abrir folha
          </button>
          {open && <section role="dialog" aria-modal="true" aria-label="Folha" />}
        </>
      );
    }
    render(
      <ToastProvider placement="above-tabbar">
        <Trigger options={{ message: "Tarefa excluída" }} />
        <SheetToggle />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "mostrar" }));
    expect(screen.getByRole("status").className).toContain("bottom-");

    fireEvent.click(screen.getByRole("button", { name: "abrir folha" }));
    // The observer reports the new dialog in a microtask.
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByRole("status").className).toContain("top-");
  });
});
