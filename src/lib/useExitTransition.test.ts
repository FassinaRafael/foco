import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { canAnimateExit, useExitTransition, useKeptWhileOpen } from "./useExitTransition";

function allowMotion(reduce = false) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: reduce, addEventListener() {}, removeEventListener() {} })),
  );
  const proto = Element.prototype as { animate?: unknown };
  const had = "animate" in proto;
  proto.animate = vi.fn();
  return () => {
    if (!had) delete proto.animate;
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("useExitTransition", () => {
  it("closes at once where the browser cannot animate (tests, old browsers)", () => {
    expect(canAnimateExit()).toBe(false);
    const { result, rerender } = renderHook(({ open }) => useExitTransition(open, 180), {
      initialProps: { open: true },
    });
    rerender({ open: false });
    expect(result.current).toBe(false);
  });

  it("holds for the exit time, then lets go", () => {
    const restore = allowMotion();
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ open }) => useExitTransition(open, 180), {
      initialProps: { open: true },
    });
    rerender({ open: false });
    expect(result.current).toBe(true);
    act(() => vi.advanceTimersByTime(180));
    expect(result.current).toBe(false);
    restore();
  });

  it("does not hold under reduced motion", () => {
    const restore = allowMotion(true);
    const { result, rerender } = renderHook(({ open }) => useExitTransition(open, 180), {
      initialProps: { open: true },
    });
    rerender({ open: false });
    expect(result.current).toBe(false);
    restore();
  });

  it("keeps the last content seen while open", () => {
    const { result, rerender } = renderHook(({ open, value }) => useKeptWhileOpen(open, value), {
      initialProps: { open: true, value: "a" as string | null },
    });
    rerender({ open: true, value: "b" });
    rerender({ open: false, value: null });
    expect(result.current).toBe("b");
  });
});
