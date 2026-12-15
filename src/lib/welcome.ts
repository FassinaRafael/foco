// Device-local flag (not data, not in the backup): the welcome screen was dismissed here.
const WELCOME_KEY = "foco_welcome_seen_v1";

export function hasSeenWelcome(): boolean {
  try {
    return localStorage.getItem(WELCOME_KEY) === "1";
  } catch {
    return true; // No storage: do not trap the user on the welcome screen.
  }
}

export function markWelcomeSeen(): void {
  try {
    localStorage.setItem(WELCOME_KEY, "1");
  } catch {
    // Private mode: the screen shows again next time, which is harmless.
  }
}
