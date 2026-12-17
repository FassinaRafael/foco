import { beforeEach, describe, expect, it } from "vitest";
import { syncRequestSchema } from "../../api/_lib/contract";
import { buildReminderPlan } from "../domain/reminders";
import { mockHabits } from "../mocks/data";
import { buildSyncRequest, getDeviceId } from "./remindersApi";

const SUBSCRIPTION: PushSubscriptionJSON = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc",
  keys: { p256dh: "BPk1x_-y", auth: "k3y_-z" },
};

beforeEach(() => localStorage.clear());

describe("buildSyncRequest", () => {
  it("produces what the server contract accepts, from the example habits", () => {
    const plan = buildReminderPlan(mockHabits, [], "2026-12-14");
    expect(plan.length).toBeGreaterThan(0);
    const request = buildSyncRequest(getDeviceId(), "America/Sao_Paulo", SUBSCRIPTION, plan);
    expect(syncRequestSchema.safeParse(request).success).toBe(true);
  });

  it("carries task reminders in a shape the server accepts", () => {
    const request = buildSyncRequest(
      "6f1c2f5e-8f0a-4d7e-9a43-2b1c0d9e8f7a",
      "UTC",
      SUBSCRIPTION,
      [],
      [{ taskId: "t1", at: "2026-12-18T14:50" }],
    );
    expect(request?.tasks).toEqual([{ taskId: "t1", at: "2026-12-18T14:50" }]);
    expect(syncRequestSchema.safeParse(request).success).toBe(true);
  });

  it("returns null when the subscription has no keys", () => {
    expect(buildSyncRequest("id", "UTC", { endpoint: SUBSCRIPTION.endpoint }, [])).toBeNull();
  });
});

describe("getDeviceId", () => {
  it("is created once and then reused", () => {
    const first = getDeviceId();
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(getDeviceId()).toBe(first);
  });
});
