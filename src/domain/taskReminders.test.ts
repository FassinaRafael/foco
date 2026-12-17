import { describe, expect, it } from "vitest";
import type { Task } from "../data/types";
import {
  MAX_TASK_REMINDERS,
  buildTaskReminderPlan,
  formatRemindBefore,
  nextRemindBefore,
  taskReminderAt,
} from "./taskReminders";

function task(patch: Partial<Task> = {}): Task {
  return {
    id: "t1",
    title: "Dentista",
    priority: "medium",
    done: false,
    dueDate: "2026-12-18",
    dueTime: "15:00",
    remindBefore: 0,
    createdAt: "2026-12-17T12:00:00.000Z",
    updatedAt: "2026-12-17T12:00:00.000Z",
    ...patch,
  };
}

const now = new Date(2026, 11, 17, 12, 0);

describe("taskReminderAt", () => {
  it("is the due time minus the minutes before, across midnight too", () => {
    expect(taskReminderAt(task())).toBe("2026-12-18T15:00");
    expect(taskReminderAt(task({ remindBefore: 30 }))).toBe("2026-12-18T14:30");
    expect(taskReminderAt(task({ dueTime: "00:10", remindBefore: 60 }))).toBe(
      "2026-12-17T23:10",
    );
  });

  it("is null without a reminder, a date or a valid time", () => {
    expect(taskReminderAt(task({ remindBefore: undefined }))).toBeNull();
    expect(taskReminderAt(task({ dueDate: undefined }))).toBeNull();
    expect(taskReminderAt(task({ dueTime: undefined }))).toBeNull();
    expect(taskReminderAt(task({ dueTime: "25:00" }))).toBeNull();
  });
});

describe("buildTaskReminderPlan", () => {
  it("keeps open tasks still ahead, nearest first", () => {
    const plan = buildTaskReminderPlan(
      [
        task({ id: "late", dueTime: "18:00" }),
        task({ id: "soon", dueTime: "09:00" }),
        task({ id: "done", done: true }),
        task({ id: "past", dueDate: "2026-12-17", dueTime: "11:00" }),
        task({ id: "now", dueDate: "2026-12-17", dueTime: "12:00" }),
        task({ id: "none", remindBefore: undefined }),
      ],
      now,
    );
    expect(plan).toEqual([
      { taskId: "soon", at: "2026-12-18T09:00" },
      { taskId: "late", at: "2026-12-18T18:00" },
    ]);
  });

  it("keeps only the nearest ones when there are too many", () => {
    const many = Array.from({ length: MAX_TASK_REMINDERS + 5 }, (_, i) =>
      task({ id: `t${String(i).padStart(2, "0")}`, dueDate: `2026-12-${18 + (i % 10)}` }),
    );
    const plan = buildTaskReminderPlan(many, now);
    expect(plan).toHaveLength(MAX_TASK_REMINDERS);
    expect(plan.every((item) => item.at <= "2026-12-27T15:00")).toBe(true);
    expect(plan[0]).toEqual({ taskId: "t00", at: "2026-12-18T15:00" });
  });
});

describe("remind-before choices", () => {
  it("cycles through the options and starts over", () => {
    expect(nextRemindBefore(undefined)).toBe(0);
    expect(nextRemindBefore(0)).toBe(10);
    expect(nextRemindBefore(60)).toBeUndefined();
    expect(nextRemindBefore(45)).toBeUndefined();
  });

  it("names each option", () => {
    expect([undefined, 0, 10, 30, 60].map(formatRemindBefore)).toEqual([
      "Não lembrar",
      "Na hora",
      "10 min antes",
      "30 min antes",
      "1 h antes",
    ]);
  });
});
