import { describe, expect, it } from "vitest";
import { angleFromCenter, dialMinutes } from "./dragMath";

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
