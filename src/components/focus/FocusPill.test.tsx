import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { FocusPill, type FocusPillProps } from "./FocusPill";

function renderPill(props: Partial<FocusPillProps>) {
  render(
    <MemoryRouter>
      <FocusPill status="running" title="Revisar PR" to="/" aboveTabBar={false} {...props} />
    </MemoryRouter>,
  );
  return screen.getByRole("link");
}

describe("FocusPill", () => {
  it("shows the running clock and links to Hoje", () => {
    const link = renderPill({ clock: "24:12", minutesLeft: 25 });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveTextContent("24:12 · Revisar PR");
    expect(link).toHaveAccessibleName(
      "Foco em andamento: Revisar PR, 25 minutos restantes. Abrir Hoje",
    );
  });

  it("uses the singular for the last minute", () => {
    const link = renderPill({ clock: "00:40", minutesLeft: 1 });
    expect(link).toHaveAccessibleName(
      "Foco em andamento: Revisar PR, 1 minuto restante. Abrir Hoje",
    );
  });

  it("shows a paused session", () => {
    const link = renderPill({ status: "paused", clock: "24:12", minutesLeft: 25 });
    expect(link).toHaveTextContent("Pausado · 24:12 · Revisar PR");
    expect(link).toHaveAccessibleName("Foco pausado: Revisar PR, 25 minutos restantes. Abrir Hoje");
  });

  it("shows a finished session", () => {
    const link = renderPill({ status: "finished" });
    expect(link).toHaveTextContent("Concluída · Revisar PR");
    expect(link).toHaveAccessibleName("Foco concluído: Revisar PR. Abrir Hoje");
  });

  it("reserves FAB clearance when hasFab is true", () => {
    const withFab = renderPill({ aboveTabBar: true, hasFab: true });
    expect(withFab.parentElement?.className).toContain("--spacing-fab");
  });

  it("uses full gutter clearance when hasFab is false", () => {
    const withoutFab = renderPill({ aboveTabBar: true, hasFab: false });
    expect(withoutFab.parentElement?.className).toContain("pr-gutter");
    expect(withoutFab.parentElement?.className).not.toContain("--spacing-fab");
  });

  it("sinks away without taking taps when it stops being shown", () => {
    const { container } = render(
      <MemoryRouter>
        <FocusPill status="running" title="Revisar PR" to="/" aboveTabBar={false} leaving />
      </MemoryRouter>,
    );
    const link = container.querySelector("a");
    expect(link).toHaveClass("animate-pill-out", "pointer-events-none");
    expect(link).toHaveAttribute("tabindex", "-1");
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});
