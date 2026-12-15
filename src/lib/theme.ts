import { useSyncExternalStore } from "react";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "foco_theme_v1";
export const THEME_COLOR_LIGHT = "#5E6AD2";
export const THEME_COLOR_DARK = "#111318";

const DARK_QUERY = "(prefers-color-scheme: dark)";

const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

export function readThemePreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(raw) ? raw : "system";
  } catch {
    return "system";
  }
}

export function getSystemPrefersDark(): boolean {
  try {
    return window.matchMedia?.(DARK_QUERY).matches ?? false;
  } catch {
    return false;
  }
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  return systemPrefersDark ? "dark" : "light";
}

export function applyTheme(
  preference: ThemePreference,
  systemPrefersDark = getSystemPrefersDark(),
): ResolvedTheme {
  const resolved = resolveTheme(preference, systemPrefersDark);
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", resolved === "dark" ? THEME_COLOR_DARK : THEME_COLOR_LIGHT);
    }
  }
  return resolved;
}

export function setThemePreference(preference: ThemePreference): ResolvedTheme {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Private browsing or disabled storage: apply for the current session only.
  }
  const resolved = applyTheme(preference);
  notifyListeners();
  return resolved;
}

export function initTheme(): () => void {
  applyTheme(readThemePreference());

  let mediaQuery: MediaQueryList | undefined;
  try {
    mediaQuery = window.matchMedia?.(DARK_QUERY);
  } catch {
    mediaQuery = undefined;
  }

  const handleSystemChange = (event: MediaQueryListEvent) => {
    const pref = readThemePreference();
    if (pref === "system") {
      applyTheme(pref, event.matches);
      notifyListeners();
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      applyTheme(readThemePreference());
      notifyListeners();
    }
  };

  mediaQuery?.addEventListener?.("change", handleSystemChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    mediaQuery?.removeEventListener?.("change", handleSystemChange);
    window.removeEventListener("storage", handleStorage);
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTheme(): {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setPreference: (next: ThemePreference) => ResolvedTheme;
} {
  const preference = useSyncExternalStore<ThemePreference>(
    subscribe,
    readThemePreference,
    () => "system",
  );
  const resolved = useSyncExternalStore<ResolvedTheme>(
    subscribe,
    () => resolveTheme(readThemePreference(), getSystemPrefersDark()),
    () => "light",
  );
  return {
    preference,
    resolved,
    setPreference: setThemePreference,
  };
}
