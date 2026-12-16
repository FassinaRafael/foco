import { describe, expect, it } from "vitest";
import { DEFAULT_PROJECT_ICON, PROJECT_ICONS, isProjectIcon } from "./projectIcons";

describe("isProjectIcon", () => {
  it("accepts every key of the set and the default", () => {
    for (const icon of PROJECT_ICONS) expect(isProjectIcon(icon)).toBe(true);
    expect(isProjectIcon(DEFAULT_PROJECT_ICON)).toBe(true);
  });

  it("rejects unknown keys and other values", () => {
    expect(isProjectIcon("rocket")).toBe(false);
    expect(isProjectIcon("")).toBe(false);
    expect(isProjectIcon(undefined)).toBe(false);
    expect(isProjectIcon(3)).toBe(false);
  });
});
