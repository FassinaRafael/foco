// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  pushMessageFor,
  reminderPayloadSchema,
  syncRequestSchema,
  type ReminderPayload,
  type SyncRequest,
} from "./contract.js";
import {
  dateKeyIn,
  decideDelivery,
  isExpiredSubscription,
  localDateTimeIn,
} from "./delivery.js";
import {
  deleteDeviceSchedules,
  desiredSchedules,
  reconcileSchedules,
  type ExistingSchedule,
  type SchedulesPort,
} from "./reconcile.js";

const DEVICE = "6f1c2f5e-8f0a-4d7e-9a43-2b1c0d9e8f7a";
const SUBSCRIPTION = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
  keys: { p256dh: "BPk1x_-y", auth: "k3y_-z" },
};

function request(overrides: Partial<SyncRequest> = {}): SyncRequest {
  return {
    deviceId: DEVICE,
    timezone: "America/Sao_Paulo",
    subscription: SUBSCRIPTION,
    reminders: [{ habitId: "h1", cron: "30 7 * * *" }],
    ...overrides,
  };
}

/** In-memory Schedules with a tiny page size, to exercise pagination. */
function fakeSchedules(initial: ExistingSchedule[] = []) {
  const store = new Map(initial.map((schedule) => [schedule.name, schedule]));
  const calls: string[] = [];
  const port: SchedulesPort = {
    async list({ cursor }) {
      const all = [...store.values()];
      const start = cursor ? Number(cursor) : 0;
      const next = start + 2;
      return { data: all.slice(start, next), cursor: next < all.length ? String(next) : null };
    },
    async create(params) {
      calls.push(`create ${params.name} in ${params.namespace} -> ${params.target.topic}`);
      store.set(params.name, params);
    },
    async update(params) {
      calls.push(`update ${params.name}`);
      store.set(params.name, params);
    },
    async delete(params) {
      calls.push(`delete ${params.name}`);
      store.delete(params.name);
    },
  };
  return { port, store, calls };
}

describe("syncRequestSchema", () => {
  it("accepts a valid request", () => {
    expect(syncRequestSchema.safeParse(request()).success).toBe(true);
  });

  it("rejects unknown push services, plain http and bad time zones", () => {
    const bad = [
      request({ subscription: { ...SUBSCRIPTION, endpoint: "https://evil.example.com/push" } }),
      request({ subscription: { ...SUBSCRIPTION, endpoint: "http://fcm.googleapis.com/x" } }),
      request({
        subscription: { ...SUBSCRIPTION, endpoint: "https://fcm.googleapis.com.evil.com/x" },
      }),
      request({ timezone: "Mars/Olympus" }),
    ];
    for (const body of bad) expect(syncRequestSchema.safeParse(body).success).toBe(false);
  });

  it("accepts Firefox and Windows push hosts", () => {
    for (const endpoint of [
      "https://updates.push.services.mozilla.com/wpush/v2/x",
      "https://wns2-par02p.notify.windows.com/w/?token=x",
    ]) {
      const body = request({ subscription: { ...SUBSCRIPTION, endpoint } });
      expect(syncRequestSchema.safeParse(body).success).toBe(true);
    }
  });

  it("rejects malformed cron, habit ids and too many reminders", () => {
    const tooMany = Array.from({ length: 31 }, (_, i) => ({ habitId: `h${i}`, cron: "0 8 * * *" }));
    const bad = [
      request({ reminders: [{ habitId: "h1", cron: "0 8 * *" }] }),
      request({ reminders: [{ habitId: "h1", cron: "0 8 * * MON" }] }),
      request({ reminders: [{ habitId: "../x", cron: "0 8 * * *" }] }),
      request({ reminders: tooMany }),
      { ...request(), deviceId: "not-a-uuid" },
    ];
    for (const body of bad) expect(syncRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe("task reminders in the sync request", () => {
  it("accepts one-off reminders and requests without them", () => {
    const body = request({ tasks: [{ taskId: "t1", at: "2026-12-18T14:50" }] });
    expect(syncRequestSchema.safeParse(body).success).toBe(true);
    expect(syncRequestSchema.safeParse(request()).success).toBe(true);
  });

  it("rejects bad times, bad ids and too many task reminders", () => {
    const tooMany = Array.from({ length: 51 }, (_, i) => ({
      taskId: `t${i}`,
      at: "2026-12-18T14:50",
    }));
    const bad = [
      request({ tasks: [{ taskId: "t1", at: "2026-12-18 14:50" }] }),
      request({ tasks: [{ taskId: "t1", at: "2026-12-18T24:00" }] }),
      request({ tasks: [{ taskId: "t1", at: "2026-13-18T14:50" }] }),
      request({ tasks: [{ taskId: "../t", at: "2026-12-18T14:50" }] }),
      request({ tasks: tooMany }),
    ];
    for (const body of bad) expect(syncRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe("desiredSchedules with tasks", () => {
  // 12:00 in São Paulo on 2026-12-17.
  const now = new Date("2026-12-17T15:00:00Z");

  it("makes a one-off schedule per future task reminder, with only the task id", () => {
    const body = request({
      reminders: [],
      tasks: [
        { taskId: "t1", at: "2026-12-17T12:30" },
        { taskId: "t2", at: "2026-12-17T11:59" },
        { taskId: "t3", at: "2026-12-17T12:00" },
      ],
    });
    expect(desiredSchedules(body, now)).toEqual([
      {
        name: "task-t1",
        expression: { type: "single", at: "2026-12-17T12:30" },
        timezone: "America/Sao_Paulo",
        payload: {
          v: 1,
          kind: "task",
          taskId: "t1",
          timezone: "America/Sao_Paulo",
          subscription: SUBSCRIPTION,
        },
      },
    ]);
  });

  it("keeps habit schedules and replaces a task reminder whose time changed", async () => {
    const first = request({ tasks: [{ taskId: "t1", at: "2026-12-17T18:00" }] });
    const { port, calls, store } = fakeSchedules(desiredSchedules(first, now));
    const moved = request({ tasks: [{ taskId: "t1", at: "2026-12-17T19:00" }] });

    await reconcileSchedules(port, DEVICE, desiredSchedules(moved, now));
    expect(calls).toEqual(["update task-t1"]);
    expect(store.get("task-t1")?.expression).toEqual({ type: "single", at: "2026-12-17T19:00" });
    expect(store.has("habit-h1")).toBe(true);
  });

  it("reads the device's local time with a 24-hour clock", () => {
    expect(localDateTimeIn("America/Sao_Paulo", new Date("2026-12-17T03:05:00Z"))).toBe(
      "2026-12-17T00:05",
    );
  });
});

describe("task payloads", () => {
  it("tells task and habit payloads apart and builds the push for each", () => {
    const task = reminderPayloadSchema.parse({
      v: 1,
      kind: "task",
      taskId: "t1",
      timezone: "America/Sao_Paulo",
      subscription: SUBSCRIPTION,
    });
    const habit = reminderPayloadSchema.parse({
      v: 1,
      habitId: "h1",
      timezone: "America/Sao_Paulo",
      subscription: SUBSCRIPTION,
    });
    expect(pushMessageFor(task)).toEqual({ type: "task-reminder", taskId: "t1" });
    expect(pushMessageFor(habit)).toEqual({ type: "habit-reminder", habitId: "h1" });
  });
});

describe("reconcileSchedules", () => {
  it("creates missing schedules in the device namespace", async () => {
    const { port, calls, store } = fakeSchedules();
    const result = await reconcileSchedules(port, DEVICE, desiredSchedules(request()));

    expect(result).toEqual({ created: 1, updated: 0, deleted: 0 });
    expect(calls).toEqual([`create habit-h1 in device-${DEVICE} -> habit-reminders`]);
    expect(store.get("habit-h1")?.payload).toEqual({
      v: 1,
      habitId: "h1",
      timezone: "America/Sao_Paulo",
      subscription: SUBSCRIPTION,
    });
  });

  it("does nothing when the schedules already match, regardless of key order", async () => {
    const [desired] = desiredSchedules(request());
    const existing: ExistingSchedule = {
      ...desired!,
      payload: { subscription: SUBSCRIPTION, timezone: "America/Sao_Paulo", habitId: "h1", v: 1 },
    };
    const { port, calls } = fakeSchedules([existing]);

    const result = await reconcileSchedules(port, DEVICE, desiredSchedules(request()));
    expect(result).toEqual({ created: 0, updated: 0, deleted: 0 });
    expect(calls).toEqual([]);
  });

  it("updates changed schedules and deletes the ones no longer wanted, across pages", async () => {
    const old = desiredSchedules(
      request({
        reminders: [
          { habitId: "h1", cron: "0 8 * * *" },
          { habitId: "h2", cron: "0 9 * * *" },
          { habitId: "h3", cron: "0 10 * * *" },
        ],
      }),
    );
    const { port, calls } = fakeSchedules(old);

    const next = request({
      reminders: [{ habitId: "h1", cron: "0 8 * * *", skipUntil: "2026-12-16" }],
    });
    const result = await reconcileSchedules(port, DEVICE, desiredSchedules(next));

    expect(result).toEqual({ created: 0, updated: 1, deleted: 2 });
    expect(calls).toEqual(["update habit-h1", "delete habit-h2", "delete habit-h3"]);
  });

  it("deletes everything for a device", async () => {
    const { port, store } = fakeSchedules(desiredSchedules(request()));
    expect(await deleteDeviceSchedules(port, DEVICE)).toBe(1);
    expect(store.size).toBe(0);
  });
});

describe("decideDelivery", () => {
  const payload: ReminderPayload = {
    v: 1,
    habitId: "h1",
    timezone: "America/Sao_Paulo",
    subscription: SUBSCRIPTION,
  };
  // 07:30 in São Paulo (UTC−3) on 2026-12-16.
  const scheduledAt = new Date("2026-12-16T10:30:00Z");
  const soon = new Date("2026-12-16T10:40:00Z");

  it("delivers a fresh occurrence", () => {
    expect(decideDelivery(payload, scheduledAt, soon)).toEqual({ deliver: true });
  });

  it("drops occurrences more than an hour late", () => {
    const late = new Date("2026-12-16T11:31:00Z");
    expect(decideDelivery(payload, scheduledAt, late)).toEqual({
      deliver: false,
      reason: "too-late",
    });
  });

  it("skips up to and including skipUntil, in the device's zone", () => {
    expect(decideDelivery({ ...payload, skipUntil: "2026-12-16" }, scheduledAt, soon).deliver).toBe(
      false,
    );
    expect(decideDelivery({ ...payload, skipUntil: "2026-12-15" }, scheduledAt, soon).deliver).toBe(
      true,
    );

    // 22:30 in São Paulo is already the next day in UTC; the local date must win.
    const evening = new Date("2026-12-17T01:30:00Z");
    expect(dateKeyIn("America/Sao_Paulo", evening)).toBe("2026-12-16");
    expect(decideDelivery({ ...payload, skipUntil: "2026-12-16" }, evening, evening).deliver).toBe(
      false,
    );
  });
});

describe("isExpiredSubscription", () => {
  it("treats 404 and 410 as gone", () => {
    expect(isExpiredSubscription(404)).toBe(true);
    expect(isExpiredSubscription(410)).toBe(true);
    expect(isExpiredSubscription(429)).toBe(false);
    expect(isExpiredSubscription(undefined)).toBe(false);
  });
});
