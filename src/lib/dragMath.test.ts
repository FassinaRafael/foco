import { describe, expect, it } from "vitest";
import { angleFromCenter, dialMinutes, dialRawMinutes } from "./dragMath";
import { clampFocusMinutes } from "../domain/focus";

describe("angleFromCenter", () => {
  it("measures clockwise from the top", () => {
    expect(angleFromCenter(100, 0, 100, 100)).toBe(0);
    expect(angleFromCenter(200, 100, 100, 100)).toBe(90);
    expect(angleFromCenter(100, 200, 100, 100)).toBe(180);
    expect(angleFromCenter(0, 100, 100, 100)).toBe(270);
  });
});

describe("dialMinutes", () => {
  it("maps the angle to minutes within one turn", () => {
    expect(dialMinutes(25, 90)).toBe(15);
    expect(dialMinutes(45, 180)).toBe(30);
  });

  it("keeps going past the top instead of jumping back", () => {
    expect(dialMinutes(55, 3)).toBe(60);
    expect(dialMinutes(60, 30)).toBe(65);
    expect(dialMinutes(65, 357)).toBe(60);
  });

  it("clamps at both ends", () => {
    expect(dialMinutes(10, 357)).toBe(5);
    expect(dialMinutes(118, 30)).toBe(120);
  });
});

describe("dialRawMinutes", () => {
  // What the dial emits while the finger keeps turning: raw accumulates, the value is clamped.
  function sweep(start: number, angles: number[]): number[] {
    let raw = start;
    return angles.map((angle) => {
      raw = dialRawMinutes(raw, angle);
      return clampFocusMinutes(raw);
    });
  }

  it("stays at 5 when the finger keeps turning below the minimum", () => {
    expect(sweep(10, [0, 350, 300, 250, 210, 190, 150, 90, 30, 0])).toEqual(Array(10).fill(5));
  });

  it("stays at 120 when the finger keeps turning past the maximum", () => {
    expect(sweep(115, [0, 30, 90, 150, 175, 190, 250, 330, 0, 30])).toEqual(Array(10).fill(120));
  });

  it("follows the finger back after overshooting", () => {
    expect(sweep(10, [0, 300, 250, 300, 0, 60])).toEqual([5, 5, 5, 5, 5, 10]);
  });
});
