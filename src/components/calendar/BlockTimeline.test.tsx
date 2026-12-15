import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MinuteRange } from "../../domain/blocks";
import { BlockTimeline } from "./BlockTimeline";

const window: MinuteRange = { startMin: 840, endMin: 1080 };

function setup(block: MinuteRange) {
  const onBlockChange = vi.fn();
  render(
    <BlockTimeline
      window={window}
      block={block}
      busy={[{ id: "e1", title: "Aula", range: { startMin: 900, endMin: 960 } }]}
      nowMinute={850}
      onBlockChange={onBlockChange}
    />,
  );
  return onBlockChange;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("BlockTimeline", () => {
  it("shows the live time label and the busy events", () => {
    setup({ startMin: 990, endMin: 1035 });
    expect(screen.getByText("16:30–17:15 · 45 min")).toBeInTheDocument();
    expect(screen.getByText("Aula")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Mover bloco" })).toHaveAttribute(
      "aria-valuetext",
      "16:30–17:15",
    );
  });

  it("labels every hour but the window's end, so nothing overflows the track", () => {
    setup({ startMin: 990, endMin: 1035 });
    expect(screen.getByText("14:00")).toBeInTheDocument();
    expect(screen.getByText("17:00")).toBeInTheDocument();
    expect(screen.queryByText("18:00")).not.toBeInTheDocument();
  });

  it("keeps the resize handles in the lower band, leaving the block's top for moving", () => {
    setup({ startMin: 990, endMin: 1005 });
    for (const name of ["Início do bloco", "Fim do bloco"]) {
      const handle = screen.getByRole("slider", { name });
      expect(handle).toHaveClass("bottom-0", "h-touch");
      expect(handle).not.toHaveClass("inset-y-0");
    }
  });

  it("moves the block by 15 minutes with the arrows", () => {
    const onBlockChange = setup({ startMin: 990, endMin: 1035 });
    fireEvent.keyDown(screen.getByRole("slider", { name: "Mover bloco" }), { key: "ArrowRight" });
    expect(onBlockChange).toHaveBeenCalledWith({ startMin: 1005, endMin: 1050 });
  });

  it("shortens the end with the arrows", () => {
    const onBlockChange = setup({ startMin: 990, endMin: 1020 });
    fireEvent.keyDown(screen.getByRole("slider", { name: "Fim do bloco" }), { key: "ArrowLeft" });
    expect(onBlockChange).toHaveBeenCalledWith({ startMin: 990, endMin: 1005 });
  });

  it("never goes below 15 minutes", () => {
    const onBlockChange = setup({ startMin: 990, endMin: 1005 });
    fireEvent.keyDown(screen.getByRole("slider", { name: "Fim do bloco" }), { key: "ArrowLeft" });
    fireEvent.keyDown(screen.getByRole("slider", { name: "Início do bloco" }), {
      key: "ArrowRight",
    });
    expect(onBlockChange).not.toHaveBeenCalled();
  });

  it("moves the block when its body is dragged", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 400, 64),
    );
    const onBlockChange = setup({ startMin: 990, endMin: 1035 });
    const body = screen.getByRole("slider", { name: "Mover bloco" });
    fireEvent.pointerDown(body, { clientX: 100, clientY: 20, pointerId: 1 });
    fireEvent.pointerMove(body, { clientX: 150, clientY: 20, pointerId: 1 });
    expect(onBlockChange).toHaveBeenLastCalledWith({ startMin: 1020, endMin: 1065 });
  });
});
