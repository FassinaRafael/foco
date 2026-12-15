import { describe, expect, it } from "vitest";
import type { Habit } from "../data/types";
import { buildReminderNotification, parseReminderPush } from "./reminderNotification";

const habit: Habit = {
  id: "h1",
  name: "Academia",
  schedule: { type: "daily" },
  reminderTime: "07:30",
  archived: false,
  createdAt: "2026-11-01T08:00:00Z",
};

describe("buildReminderNotification", () => {
  it("shows the habit name and opens the habit", () => {
    const notification = buildReminderNotification(habit, false);
    expect(notification?.title).toBe("Academia");
    expect(notification?.options).toMatchObject({ tag: "habit-h1", data: { url: "/habitos/h1" } });
  });

  it("stays silent for missing, archived or already done habits", () => {
    expect(buildReminderNotification(undefined, false)).toBeNull();
    expect(buildReminderNotification({ ...habit, archived: true }, false)).toBeNull();
    expect(buildReminderNotification(habit, true)).toBeNull();
  });
});

describe("parseReminderPush", () => {
  it("reads the reminder message", () => {
    expect(parseReminderPush('{"type":"habit-reminder","habitId":"h1"}')).toEqual({
      habitId: "h1",
    });
  });

  it("ignores anything else", () => {
    for (const text of [
      undefined,
      "",
      "oi",
      "null",
      '{"type":"other","habitId":"h1"}',
      '{"type":"habit-reminder"}',
    ]) {
      expect(parseReminderPush(text)).toBeNull();
    }
  });
});
