import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DurationDial } from "./DurationDial";

function setup(minutes = 25) {
  const onChange = vi.fn();
  render(<DurationDial minutes={minutes} onChange={onChange} />);
  return { onChange, slider: screen.getByRole("slider") };
}

describe("DurationDial", () => {
  it("describes the value for screen readers", () => {
    const { slider } = setup();
    expect(slider).toHaveAttribute("aria-valuetext", "25 minutos");
    expect(slider).toHaveAttribute("aria-valuenow", "25");
    expect(slider).toHaveAttribute("aria-valuemin", "5");
    expect(slider).toHaveAttribute("aria-valuemax", "120");
  });

  it("steps by 5 with the arrows", () => {
    const { onChange, slider } = setup();
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith(30);
  });

  it("steps by 15 with page keys", () => {
    const { onChange, slider } = setup();
    fireEvent.keyDown(slider, { key: "PageDown" });
    expect(onChange).toHaveBeenCalledWith(10);
  });

  it("jumps to the ends with Home and End", () => {
    const { onChange, slider } = setup();
    fireEvent.keyDown(slider, { key: "End" });
    expect(onChange).toHaveBeenCalledWith(120);
    fireEvent.keyDown(slider, { key: "Home" });
    expect(onChange).toHaveBeenCalledWith(5);
  });

  it("follows a drag around the ring", () => {
    const { onChange, slider } = setup();
    vi.spyOn(slider, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 200));
    fireEvent.pointerDown(slider, { clientX: 100, clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(slider, { clientX: 200, clientY: 100, pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith(15);
  });
});
