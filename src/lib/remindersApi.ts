import type { ReminderPlanItem } from "../domain/reminders";
import type { TaskReminderItem } from "../domain/taskReminders";
import { newId } from "./ids";

/** Body of PUT /api/reminders. Validated on the server by api/_lib/contract.ts. */
export interface ReminderSyncRequest {
  deviceId: string;
  timezone: string;
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  reminders: ReminderPlanItem[];
  tasks: TaskReminderItem[];
}

const DEVICE_ID_KEY = "foco_device_id_v1";
const ENDPOINT = "/api/reminders";

/** Random id that groups this device's schedules on the server. Not tied to any person. */
export function getDeviceId(): string {
  const stored = localStorage.getItem(DEVICE_ID_KEY);
  if (stored) return stored;
  const id = newId();
  localStorage.setItem(DEVICE_ID_KEY, id);
  return id;
}

export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** Null when the subscription is missing its keys (should not happen in supported browsers). */
export function buildSyncRequest(
  deviceId: string,
  timezone: string,
  subscription: PushSubscriptionJSON,
  reminders: ReminderPlanItem[],
  tasks: TaskReminderItem[] = [],
): ReminderSyncRequest | null {
  const { endpoint, keys } = subscription;
  if (!endpoint || !keys?.p256dh || !keys.auth) return null;
  return {
    deviceId,
    timezone,
    subscription: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } },
    reminders,
    tasks,
  };
}

export async function fetchPushPublicKey(): Promise<string> {
  const response = await fetch(ENDPOINT, { headers: { accept: "application/json" } });
  const body: unknown = await response.json().catch(() => null);
  if (
    !response.ok ||
    typeof body !== "object" ||
    body === null ||
    !("publicKey" in body) ||
    typeof body.publicKey !== "string"
  ) {
    throw new Error("Notificações indisponíveis no servidor.");
  }
  return body.publicKey;
}

export async function putReminders(request: ReminderSyncRequest): Promise<void> {
  await send("PUT", request);
}

export async function deleteReminders(deviceId: string): Promise<void> {
  await send("DELETE", { deviceId });
}

async function send(method: "PUT" | "DELETE", body: unknown): Promise<void> {
  const response = await fetch(ENDPOINT, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Falha ao sincronizar lembretes (${response.status}).`);
}
