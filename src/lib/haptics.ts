function vibrate(pattern: number | number[]): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers throw when vibration is blocked by permissions policy: ignore.
  }
}

/** Short vibration when a habit or task is checked; silent where the API is missing (iOS, desktop). */
export function tapFeedback(): void {
  vibrate(10);
}

/** Lighter tick when switching tabs. */
export function navFeedback(): void {
  vibrate(6);
}

/** Double pulse for the big moments: the day closed, a habit's goal reached. */
export function celebrateFeedback(): void {
  vibrate([12, 40, 20]);
}
