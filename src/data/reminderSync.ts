import { buildReminderPlan, type ReminderPlanItem } from "../domain/reminders";
import { buildTaskReminderPlan, type TaskReminderItem } from "../domain/taskReminders";
import {
  getPushStatus,
  getPushSubscription,
  requestPushPermission,
  subscribeToPush,
  unsubscribeFromPush,
} from "../lib/push";
import {
  buildSyncRequest,
  deleteReminders,
  deviceTimeZone,
  fetchPushPublicKey,
  getDeviceId,
  putReminders,
} from "../lib/remindersApi";
import { db } from "./db";

/*
 * Keeps the server's reminder schedules in step with this device. The server only stores
 * what it needs to send a push (see docs/specs/2026-12-14-habit-reminders.md).
 */

const ENABLED_KEY = "foco_notifications_v1";
const SYNCED_KEY = "foco_reminders_synced_v1";

export function areNotificationsEnabled(): boolean {
  return localStorage.getItem(ENABLED_KEY) === "on";
}

export type SyncResult = "synced" | "unchanged" | "disabled" | "no-subscription";

/**
 * Sends the plan (habit reminders plus one-off task reminders) when it, or the subscription,
 * changed since the last successful sync.
 */
export async function syncReminders(
  plan: ReminderPlanItem[],
  tasks: TaskReminderItem[] = [],
): Promise<SyncResult> {
  if (!areNotificationsEnabled()) return "disabled";
  const subscription = await currentOrRenewedSubscription();
  if (!subscription) return "no-subscription";

  const request = buildSyncRequest(
    getDeviceId(),
    deviceTimeZone(),
    subscription.toJSON(),
    plan,
    tasks,
  );
  if (!request) return "no-subscription";

  const signature = JSON.stringify(request);
  if (localStorage.getItem(SYNCED_KEY) === signature) return "unchanged";
  await putReminders(request);
  localStorage.setItem(SYNCED_KEY, signature);
  return "synced";
}

/**
 * The browser can drop a subscription on its own. With the permission still granted we can
 * subscribe again silently; the new endpoint changes the signature, so the server is updated.
 */
async function currentOrRenewedSubscription(): Promise<PushSubscription | null> {
  const current = await getPushSubscription();
  if (current || getPushStatus() !== "granted") return current;
  return subscribeToPush(await fetchPushPublicKey());
}

export async function currentReminderPlan(today: string): Promise<ReminderPlanItem[]> {
  const [habits, logs] = await Promise.all([db.habits.toArray(), db.habitLogs.toArray()]);
  return buildReminderPlan(habits, logs, today);
}

export async function currentTaskReminderPlan(now: Date): Promise<TaskReminderItem[]> {
  return buildTaskReminderPlan(await db.tasks.toArray(), now);
}

export type EnableResult = "enabled" | "denied" | "unsupported";

/** Asks for permission, subscribes and sends the first plan. Undoes everything on failure. */
export async function enableNotifications(today: string): Promise<EnableResult> {
  if (getPushStatus() === "unsupported") return "unsupported";
  const permission = await requestPushPermission();
  if (permission !== "granted") return permission === "unsupported" ? "unsupported" : "denied";

  try {
    await subscribeToPush(await fetchPushPublicKey());
    localStorage.setItem(ENABLED_KEY, "on");
    localStorage.removeItem(SYNCED_KEY);
    await syncReminders(
      await currentReminderPlan(today),
      await currentTaskReminderPlan(new Date()),
    );
    return "enabled";
  } catch (error) {
    localStorage.removeItem(ENABLED_KEY);
    localStorage.removeItem(SYNCED_KEY);
    await unsubscribeFromPush().catch(() => undefined);
    throw error;
  }
}

/** Removes this device's schedules on the server, then the local subscription. */
export async function disableNotifications(): Promise<void> {
  await deleteReminders(getDeviceId());
  localStorage.removeItem(ENABLED_KEY);
  localStorage.removeItem(SYNCED_KEY);
  await unsubscribeFromPush();
}
