import { describe, expect, it } from "vitest";
import { backupReminder, backupReminderMessage, backupSnoozeEnd } from "./backupReminder";

const NOW = new Date("2026-12-16T10:00:00-03:00");

describe("backupReminder", () => {
  it("asks when there was never a backup here", () => {
    expect(backupReminder(null, null, NOW)).toEqual({ kind: "never" });
    expect(backupReminder("not a date", null, NOW)).toEqual({ kind: "never" });
  });

  it("asks only after more than 7 days", () => {
    expect(backupReminder("2026-12-09T23:00:00-03:00", null, NOW)).toBeNull();
    expect(backupReminder("2026-12-08T09:00:00-03:00", null, NOW)).toEqual({
      kind: "old",
      days: 8,
    });
  });

  it("stays quiet while snoozed", () => {
    const until = backupSnoozeEnd(NOW);
    expect(backupReminder(null, until, NOW)).toBeNull();
    expect(backupReminder(null, until, new Date("2026-12-19T09:59:00-03:00"))).toBeNull();
    expect(backupReminder(null, until, new Date("2026-12-19T10:00:00-03:00"))).toEqual({
      kind: "never",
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
