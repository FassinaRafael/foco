import { describe, expect, it } from "vitest";
import { computeProgress } from "./progress";

describe("computeProgress", () => {
  it("returns zero for an empty list", () => {
    expect(computeProgress([])).toEqual({ done: 0, total: 0, percent: 0 });
  });

  it("counts done items and rounds the percentage", () => {
    const items = [{ done: true }, { done: false }, { done: false }];
    expect(computeProgress(items)).toEqual({ done: 1, total: 3, percent: 33 });
  });

  it("returns 100 when everything is done", () => {
    expect(computeProgress([{ done: true }, { done: true }]).percent).toBe(100);
  });
});
