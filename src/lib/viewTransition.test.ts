import { describe, expect, it, vi } from "vitest";
import { runViewTransition } from "./viewTransition";

describe("runViewTransition", () => {
  it("runs the update right away without the View Transitions API", () => {
    expect("startViewTransition" in document).toBe(false);
    const update = vi.fn();
    runViewTransition(update);
    expect(update).toHaveBeenCalledTimes(1);
  });
});
