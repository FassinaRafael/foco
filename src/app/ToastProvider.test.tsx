import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOAST_DURATION_MS, ToastProvider } from "./ToastProvider";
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
    <ToastProvider aboveTabBar={false}>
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

  it("runs the action once and closes", () => {
    const onAction = vi.fn();
    renderWith({ message: "Tarefa excluída.", actionLabel: "Desfazer", onAction });
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Tarefa excluída.")).not.toBeInTheDocument();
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

describe("Toast position", () => {
  it("rises above the focus pill on screens without a tab bar", () => {
    render(
      <ToastProvider aboveTabBar={false} aboveFocusPill>
        <span />
      </ToastProvider>,
    );
    expect(screen.getByRole("status").className).toContain("var(--spacing-fab)");
  });

  it("stays at the bottom without the focus pill", () => {
    render(
      <ToastProvider aboveTabBar={false} aboveFocusPill={false}>
        <span />
      </ToastProvider>,
    );
    expect(screen.getByRole("status").className).not.toContain("var(--spacing-fab)");
  });
});
