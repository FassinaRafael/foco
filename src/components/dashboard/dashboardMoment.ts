import { createContext, useContext } from "react";

const STORAGE_KEY = "foco_dashboard_moment_v1";

/**
 * The Painel's full entrance (cards one after another, bars growing, numbers counting) plays on
 * its first open of the day only; later opens just fade in, with the final numbers (DESIGN.md §5).
 */
export function dashboardMomentDue(today: string): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== today;
  } catch {
    return true;
  }
}

export function markDashboardMomentShown(today: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, today);
  } catch {
    // Private mode or full storage: the entrance plays again next time, which is harmless.
  }
}

/** True while the Painel plays its once-a-day entrance; cards read it to animate or not. */
export const DashboardMomentContext = createContext(true);

export function useDashboardMoment(): boolean {
  return useContext(DashboardMomentContext);
}
