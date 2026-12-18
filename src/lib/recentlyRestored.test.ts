import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { markRestored, wasJustRestored } from "./recentlyRestored";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("recentlyRestored", () => {
  it("remembers what an undo brought back for a moment", () => {
    markRestored(["a", "b"]);
    expect(wasJustRestored("a")).toBe(true);
    expect(wasJustRestored("b")).toBe(true);
    expect(wasJustRestored("c")).toBe(false);

    vi.advanceTimersByTime(1501);
    expect(wasJustRestored("a")).toBe(false);
  });
});
