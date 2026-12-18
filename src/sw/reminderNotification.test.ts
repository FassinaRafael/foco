import { describe, expect, it } from "vitest";
import type { Habit, Task } from "../data/types";
import {
  COMPLETE_TASK_ACTION,
  DONE_ACTION,
  NOTIFICATION_BADGE,
  NOTIFICATION_ICON,
  buildReminderNotification,
  buildTaskReminderNotification,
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

  it("stays silent on a day moved away and rings on the day moved in", () => {
    // 2026-12-18 is a Friday, 2026-12-19 a Saturday.
    const moved: Habit = {
      ...habit,
      schedule: { type: "weekdays", days: [1, 2, 4, 5] },
      moves: [{ from: "2026-12-18", to: "2026-12-19" }],
    };
    expect(buildReminderNotification(moved, false, "2026-12-18")).toBeNull();
    expect(buildReminderNotification(moved, false, "2026-12-19")?.title).toBe("Academia");
    expect(buildReminderNotification(moved, false, "2026-12-26")).toBeNull();
  });
});

describe("parseReminderPush", () => {
  it("reads the reminder message", () => {
    expect(parseReminderPush('{"type":"habit-reminder","habitId":"h1"}')).toEqual({
      kind: "habit",
      habitId: "h1",
    });
    expect(parseReminderPush('{"type":"task-reminder","taskId":"t1"}')).toEqual({
      kind: "task",
      taskId: "t1",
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
      '{"type":"task-reminder","habitId":"h1"}',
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

describe("task reminders", () => {
  const task: Task = {
    id: "t1",
    title: "Dentista",
    priority: "medium",
    done: false,
    dueDate: "2026-12-18",
    dueTime: "15:00",
    remindBefore: 10,
    createdAt: "2026-12-17T12:00:00.000Z",
    updatedAt: "2026-12-17T12:00:00.000Z",
  };
  const atReminder = new Date(2026, 11, 18, 14, 52);

  it("shows the task title and time, opens it and offers Concluir", () => {
    const notification = buildTaskReminderNotification(task, atReminder);
    expect(notification?.title).toBe("Dentista");
    expect(notification?.options).toMatchObject({
      body: "Às 15:00.",
      tag: "task-t1",
      data: { url: "/tarefas/t1", taskId: "t1" },
      actions: [{ action: COMPLETE_TASK_ACTION, title: "Concluir" }],
    });
    const onTime = buildTaskReminderNotification(
      { ...task, remindBefore: 0 },
      new Date(2026, 11, 18, 15, 0),
    );
    expect(onTime?.options.body).toBe("Agora, às 15:00.");
  });

  it("stays silent for a missing, done or moved task, or one without a reminder", () => {
    expect(buildTaskReminderNotification(undefined, atReminder)).toBeNull();
    expect(buildTaskReminderNotification({ ...task, done: true }, atReminder)).toBeNull();
    expect(
      buildTaskReminderNotification({ ...task, remindBefore: undefined }, atReminder),
    ).toBeNull();
    expect(
      buildTaskReminderNotification({ ...task, dueDate: "2026-12-19" }, atReminder),
    ).toBeNull();
  });

  it("still shows when the push is late, within the delivery limit", () => {
    expect(buildTaskReminderNotification(task, new Date(2026, 11, 18, 15, 50))).not.toBeNull();
    expect(buildTaskReminderNotification(task, new Date(2026, 11, 18, 16, 10))).toBeNull();
  });

  it("completes the task on Concluir and opens it otherwise", () => {
    const data = { url: "/tarefas/t1", taskId: "t1" };
    expect(resolveNotificationTap(COMPLETE_TASK_ACTION, data)).toEqual({
      kind: "completeTask",
      taskId: "t1",
    });
    expect(resolveNotificationTap("", data)).toEqual({ kind: "open", url: "/tarefas/t1" });
  });
});

describe("notification icons", () => {
  const task: Task = {
    id: "t1",
    title: "Dentista",
    priority: "medium",
    done: false,
    dueDate: "2026-12-18",
    dueTime: "15:00",
    remindBefore: 0,
    createdAt: "2026-12-17T12:00:00.000Z",
    updatedAt: "2026-12-17T12:00:00.000Z",
  };

  it("uses the color logo as the icon and the transparent glyph as the badge", () => {
    const habitOptions = buildReminderNotification(habit, false, "2026-12-14")?.options;
    const taskOptions = buildTaskReminderNotification(task, new Date(2026, 11, 18, 15, 0))?.options;
    for (const options of [habitOptions, taskOptions]) {
      expect(options).toMatchObject({ icon: NOTIFICATION_ICON, badge: NOTIFICATION_BADGE });
    }
    expect(NOTIFICATION_BADGE).not.toBe(NOTIFICATION_ICON);
  });
});
