import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "./db";
import { createHabit } from "./repositories/habitsRepo";
import {
  areNotificationsEnabled,
  disableNotifications,
  enableNotifications,
  syncReminders,
} from "./reminderSync";

const push = vi.hoisted(() => ({
  status: "default" as "unsupported" | "denied" | "default" | "granted",
  permission: "granted" as "denied" | "granted",
  subscription: null as { toJSON: () => PushSubscriptionJSON } | null,
  unsubscribed: false,
}));

vi.mock("../lib/push", () => ({
  getPushStatus: () => push.status,
  requestPushPermission: async () => {
    push.status = push.permission;
    return push.permission;
  },
  getPushSubscription: async () => push.subscription,
  subscribeToPush: async () => {
    push.subscription = {
      toJSON: () => ({
        endpoint: "https://fcm.googleapis.com/fcm/send/abc",
        keys: { p256dh: "BPk1", auth: "k3y" },
      }),
    };
    return push.subscription;
  },
  unsubscribeFromPush: async () => {
    push.subscription = null;
    push.unsubscribed = true;
  },
}));

type Call = { method: string; body: unknown };
let calls: Call[] = [];
let failPut = false;

beforeEach(async () => {
  Object.assign(push, {
    status: "default",
    permission: "granted",
    subscription: null,
    unsubscribed: false,
  });
  localStorage.clear();
  calls = [];
  failPut = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      if (method === "GET") return Response.json({ publicKey: "BEl62i" });
      calls.push({ method, body: JSON.parse(String(init?.body)) });
      if (method === "PUT" && failPut) return new Response(null, { status: 502 });
      return Response.json({});
    }),
  );
  await db.delete();
  await db.open();
  await createHabit({ name: "Ler", schedule: { type: "daily" }, reminderTime: "21:15" });
});

afterEach(() => vi.unstubAllGlobals());

describe("enableNotifications", () => {
  it("subscribes and sends the current plan", async () => {
    expect(await enableNotifications("2026-12-14")).toBe("enabled");
    expect(areNotificationsEnabled()).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      method: "PUT",
      body: { reminders: [{ cron: "15 21 * * *" }], subscription: { keys: { auth: "k3y" } } },
    });
  });

  it("stops when the permission is denied", async () => {
    push.permission = "denied";
    expect(await enableNotifications("2026-12-14")).toBe("denied");
    expect(areNotificationsEnabled()).toBe(false);
    expect(calls).toEqual([]);
  });

  it("reports unsupported browsers without asking", async () => {
    push.status = "unsupported";
    expect(await enableNotifications("2026-12-14")).toBe("unsupported");
  });

  it("undoes the subscription when the server fails", async () => {
    failPut = true;
    await expect(enableNotifications("2026-12-14")).rejects.toThrow();
    expect(areNotificationsEnabled()).toBe(false);
    expect(push.unsubscribed).toBe(true);
  });
});

describe("syncReminders", () => {
  it("does nothing while notifications are off", async () => {
    expect(await syncReminders([])).toBe("disabled");
    expect(calls).toEqual([]);
  });

  it("sends only when the plan changed", async () => {
    await enableNotifications("2026-12-14");
    const plan = [{ habitId: "h1", cron: "0 8 * * *" }];
    expect(await syncReminders(plan)).toBe("synced");
    expect(await syncReminders(plan)).toBe("unchanged");
    expect(await syncReminders([{ ...plan[0]!, skipUntil: "2026-12-14" }])).toBe("synced");
    expect(calls.map((call) => call.method)).toEqual(["PUT", "PUT", "PUT"]);
  });

  it("sends again when only the task reminders changed", async () => {
    await enableNotifications("2026-12-14");
    const tasks = [{ taskId: "t1", at: "2026-12-18T14:50" }];
    expect(await syncReminders([], tasks)).toBe("synced");
    expect(await syncReminders([], tasks)).toBe("unchanged");
    expect(await syncReminders([], [])).toBe("synced");
    expect(calls.at(-2)?.body).toMatchObject({ tasks });
  });

  it("subscribes again when the browser dropped the subscription", async () => {
    await enableNotifications("2026-12-14");
    push.subscription = null;
    expect(await syncReminders([])).toBe("synced");
    expect(push.subscription).not.toBeNull();
  });

  it("retries after a failed sync", async () => {
    await enableNotifications("2026-12-14");
    failPut = true;
    await expect(syncReminders([])).rejects.toThrow();
    failPut = false;
    expect(await syncReminders([])).toBe("synced");
  });
});

describe("disableNotifications", () => {
  it("deletes the device's schedules and unsubscribes", async () => {
    await enableNotifications("2026-12-14");
    await disableNotifications();
    expect(calls.at(-1)).toMatchObject({
      method: "DELETE",
      body: { deviceId: expect.any(String) },
    });
    expect(areNotificationsEnabled()).toBe(false);
    expect(push.unsubscribed).toBe(true);
  });
});
