import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalendarCheck } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NoticeStrip } from "./NoticeStrip";

function renderStrip(onDismiss = vi.fn()) {
  render(
    <NoticeStrip
      icon={CalendarCheck}
      title="Planejar o dia"
      summary="3 tarefas sem horário"
      actionLabel="Planejar"
      onAction={vi.fn()}
      onDismiss={onDismiss}
    />,
  );
  return onDismiss;
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete (Element.prototype as { animate?: unknown }).animate;
});

describe("NoticeStrip", () => {
  it("drops in when it appears", () => {
    renderStrip();
    expect(screen.getByRole("article")).toHaveClass("animate-notice-in");
  });

  it("hides at once where there is no motion", async () => {
    const onDismiss = renderStrip();
    await userEvent.click(screen.getByRole("button", { name: "Agora não" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("lifts away first, then hides", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false })),
    );
    (Element.prototype as { animate?: unknown }).animate = vi.fn();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onDismiss = renderStrip();
    await userEvent.click(screen.getByRole("button", { name: "Agora não" }));
    expect(screen.getByRole("article")).toHaveClass("animate-notice-out");
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(200));
    expect(onDismiss).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});
