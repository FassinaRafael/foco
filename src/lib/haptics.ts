/** Short vibration when a habit or task is checked; silent where the API is missing (iOS, desktop). */
export function tapFeedback(): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(10);
  } catch {
    // Some browsers throw when vibration is blocked by permissions policy: ignore.
  }
}
