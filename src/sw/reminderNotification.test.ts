import { describe, expect, it } from "vitest";
import type { Habit } from "../data/types";
import {
  DONE_ACTION,
  buildReminderNotification,
  parseReminderPush,
  resolveNotificationTap,
} from "./reminderNotification";

const habit: Habit = {
  id: "h1",
  name: "Academia",
  schedule: { type: "daily" },
  reminderTime: "07:30",
  archived: false,
  createdAt: "2026-11-01T08:00:00Z",
};

describe("buildReminderNotification", () => {
  it("shows the habit name, opens the habit and offers a Feito button", () => {
    const notification = buildReminderNotification(habit, false, "2026-12-14");
    expect(notification?.title).toBe("Academia");
    expect(notification?.options).toMatchObject({
      tag: "habit-h1",
      data: { url: "/habitos/h1", habitId: "h1", date: "2026-12-14" },
      actions: [{ action: DONE_ACTION, title: "Feito" }],
    });
  });

  it("stays silent for missing, archived or already done habits", () => {
    expect(buildReminderNotification(undefined, false, "2026-12-14")).toBeNull();
    expect(buildReminderNotification({ ...habit, archived: true }, false, "2026-12-14")).toBeNull();
    expect(buildReminderNotification(habit, true, "2026-12-14")).toBeNull();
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

describe("resolveNotificationTap", () => {
  const data = { url: "/habitos/h1", habitId: "h1", date: "2026-12-14" };

  it("marks the habit done for the reminder's day on Feito", () => {
    expect(resolveNotificationTap(DONE_ACTION, data)).toEqual({
      kind: "markDone",
      habitId: "h1",
      date: "2026-12-14",
    });
  });

  it("opens the habit on a tap on the notification body", () => {
    expect(resolveNotificationTap("", data)).toEqual({ kind: "open", url: "/habitos/h1" });
  });

  it("falls back to opening the app when the data is missing or malformed", () => {
    expect(resolveNotificationTap(DONE_ACTION, { url: "/habitos/h1" })).toEqual({
      kind: "open",
      url: "/habitos/h1",
    });
    expect(resolveNotificationTap(DONE_ACTION, { habitId: "h1", date: "ontem" })).toEqual({
      kind: "open",
      url: "/",
    });
    expect(resolveNotificationTap("", null)).toEqual({ kind: "open", url: "/" });
  });
});
