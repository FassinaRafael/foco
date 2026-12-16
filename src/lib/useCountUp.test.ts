import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCountUp } from "./useCountUp";

function stubMotion(reduced: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({ matches: reduced && query.includes("reduce"), media: query })),
  );
}

describe("useCountUp", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("shows the value at once without matchMedia", () => {
    const { result } = renderHook(() => useCountUp(72));
    expect(result.current).toBe(72);
  });

  it("shows the value at once with reduced motion", () => {
    stubMotion(true);
    const { result } = renderHook(() => useCountUp(72));
    expect(result.current).toBe(72);
  });

  it("counts from 0 up to the value", () => {
    stubMotion(false);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const { result } = renderHook(() => useCountUp(72, { duration: 500, delay: 0 }));
    expect(result.current).toBe(0);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(result.current).toBeGreaterThan(0);
    expect(result.current).toBeLessThan(72);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(result.current).toBe(72);
  });

  it("jumps to a later value once it has counted", () => {
    const { result, rerender } = renderHook(({ value }) => useCountUp(value), {
      initialProps: { value: 40 },
    });
    rerender({ value: 55 });
    expect(result.current).toBe(55);
  });
});
