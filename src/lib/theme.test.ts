import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  THEME_COLOR_DARK,
  THEME_COLOR_LIGHT,
  THEME_STORAGE_KEY,
  applyTheme,
  initTheme,
  readThemePreference,
  resolveTheme,
  setThemePreference,
} from "./theme";

describe("theme", () => {
  let metaThemeColor: HTMLMetaElement;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
    metaThemeColor = document.createElement("meta");
    metaThemeColor.name = "theme-color";
    metaThemeColor.content = THEME_COLOR_LIGHT;
    document.head.append(metaThemeColor);
  });

  afterEach(() => {
    metaThemeColor.remove();
    document.documentElement.classList.remove("dark");
    vi.restoreAllMocks();
  });

  it("resolves system, light and dark preferences", () => {
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("reads stored preference and falls back to system on invalid values", () => {
    expect(readThemePreference()).toBe("system");

    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(readThemePreference()).toBe("dark");

    localStorage.setItem(THEME_STORAGE_KEY, "invalid");
    expect(readThemePreference()).toBe("system");
  });

  it("applies dark class and theme-color meta tag on setThemePreference", () => {
    expect(setThemePreference("dark")).toBe("dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_COLOR_DARK);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    expect(setThemePreference("light")).toBe("light");
    expect(document.documentElement).not.toHaveClass("dark");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_COLOR_LIGHT);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("reacts to system color scheme changes when preference is system", () => {
    let matches = false;
    let changeHandler: ((event: MediaQueryListEvent) => void) | undefined;

    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation(() => ({
        get matches() {
          return matches;
        },
        media: "(prefers-color-scheme: dark)",
        addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
          changeHandler = cb;
        },
        removeEventListener: vi.fn(),
      })),
    );

    const cleanup = initTheme();
    expect(document.documentElement).not.toHaveClass("dark");

    matches = true;
    changeHandler?.({ matches: true } as MediaQueryListEvent);
    expect(document.documentElement).toHaveClass("dark");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_COLOR_DARK);

    applyTheme("light", true);
    expect(document.documentElement).not.toHaveClass("dark");

    cleanup();
  });
});
