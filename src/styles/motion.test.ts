/// <reference types="node" />
// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("./index.css", import.meta.url), "utf8");

/** Every `animation:` shorthand in a rule for one of the given classes. */
function animationsOf(className: string): string[] {
  const rule = new RegExp(`\\.${className}[^{]*\\{([^}]*)\\}`, "g");
  const found: string[] = [];
  for (const match of css.matchAll(rule)) {
    const body = match[1] ?? "";
    for (const declaration of body.matchAll(/animation:\s*([^;]+);/g)) {
      if (declaration[1] && declaration[1].trim() !== "none") found.push(declaration[1]);
    }
  }
  return found;
}

/** Durations of each animation in a shorthand list (the first time value of each item). */
function durations(shorthand: string): number[] {
  // Split on commas between animations, not inside cubic-bezier(…).
  return shorthand.split(/,(?![^(]*\))/).map((item) => {
    const time = /(\d+)ms/.exec(item);
    return time ? Number(time[1]) : NaN;
  });
}

describe("motion styles", () => {
  it.each([
    "animate-check",
    "animate-row-in",
    "animate-highlight",
    "animate-toast-down",
    "animate-scrim-out",
    "animate-sheet-up",
    "animate-sheet-down",
    "animate-dialog-in",
    "animate-dialog-out",
    "animate-page-forward",
    "animate-page-forward-alt",
    "animate-page-back",
    "animate-page-back-alt",
    "animate-slide-from-right",
    "animate-slide-from-left",
    "animate-notice-in",
    "animate-notice-out",
    "animate-time-moved",
    "animate-pill-out",
    "animate-fade-in",
  ])("%s moves for 150–250 ms", (className) => {
    const shorthands = animationsOf(className);
    expect(shorthands.length).toBeGreaterThan(0);
    for (const duration of shorthands.flatMap(durations)) {
      expect(duration).toBeGreaterThanOrEqual(150);
      expect(duration).toBeLessThanOrEqual(250);
    }
  });

  it("fades the highlight back to the card's own background", () => {
    const keyframes = /@keyframes foco-highlight\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
    expect(keyframes).toContain("from");
    expect(keyframes).not.toMatch(/\bto\s*\{/);
  });
});
