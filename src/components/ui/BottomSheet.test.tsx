import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BottomSheet } from "./BottomSheet";

function setup() {
  const onClose = vi.fn();
  render(
    <BottomSheet open onClose={onClose} title="Teste">
      <p>Conteúdo</p>
    </BottomSheet>,
  );
  const handle = screen.getByRole("dialog").querySelector("[data-sheet-handle]");
  if (!handle) throw new Error("handle not found");
  return { onClose, handle };
}

function drag(handle: Element, dy: number) {
  fireEvent.pointerDown(handle, { clientX: 100, clientY: 100, pointerId: 1 });
  fireEvent.pointerMove(handle, { clientX: 100, clientY: 100 + dy, pointerId: 1 });
  fireEvent.pointerUp(handle, { clientX: 100, clientY: 100 + dy, pointerId: 1 });
}

describe("BottomSheet drag to close", () => {
  it("closes when dragged down far enough", () => {
    const { onClose, handle } = setup();
    drag(handle, 120);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stays open after a short drag", () => {
    const { onClose, handle } = setup();
    drag(handle, 40);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("ignores dragging up", () => {
    const { onClose, handle } = setup();
    drag(handle, -80);
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("BottomSheet focus return", () => {
  it("falls back to the main region when the opener is gone", () => {
    function Harness({ open, withOpener }: { open: boolean; withOpener: boolean }) {
      return (
        <main tabIndex={-1}>
          {withOpener && <button type="button">Abrir</button>}
          <BottomSheet open={open} onClose={() => {}} title="Teste">
            <p>Conteúdo</p>
          </BottomSheet>
        </main>
      );
    }
    const { rerender } = render(<Harness open={false} withOpener />);
    screen.getByRole("button", { name: "Abrir" }).focus();
    rerender(<Harness open withOpener />);
    rerender(<Harness open withOpener={false} />);
    rerender(<Harness open={false} withOpener={false} />);
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });
});
