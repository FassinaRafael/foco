import { describe, expect, it } from "vitest";
import { backupReminder, backupReminderMessage } from "./backupReminder";

const NOW = new Date("2026-12-16T10:00:00-03:00");

describe("backupReminder", () => {
  it("asks when there was never a backup here", () => {
    expect(backupReminder(null, NOW)).toEqual({ kind: "never" });
    expect(backupReminder("not a date", NOW)).toEqual({ kind: "never" });
  });

  it("asks only after more than 7 days", () => {
    expect(backupReminder("2026-12-09T23:00:00-03:00", NOW)).toBeNull();
    expect(backupReminder("2026-12-08T09:00:00-03:00", NOW)).toEqual({
      kind: "old",
      days: 8,
    });
  });

  it("says what is going on", () => {
    expect(backupReminderMessage({ kind: "never" })).toBe(
      "Você ainda não fez backup neste aparelho.",
    );
    expect(backupReminderMessage({ kind: "old", days: 12 })).toBe(
      "Seu último backup foi há 12 dias.",
    );
  });
});
