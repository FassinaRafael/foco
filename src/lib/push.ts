/*
 * Browser push glue. Everything here touches browser APIs only; the reminder logic lives in
 * domain/reminders.ts and data/reminderSync.ts.
 */

export type PushStatus = "unsupported" | "denied" | "default" | "granted";

export function getPushStatus(): PushStatus {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestPushPermission(): Promise<PushStatus> {
  if (getPushStatus() === "unsupported") return "unsupported";
  return Notification.requestPermission();
}

export async function getPushSubscription(): Promise<PushSubscription | null> {
  if (getPushStatus() === "unsupported") return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

/** Subscribes (or reuses the current subscription) with the server's VAPID public key. */
export async function subscribeToPush(publicKey: string): Promise<PushSubscription> {
  const registration = await navigator.serviceWorker.ready;
  const current = await registration.pushManager.getSubscription();
  if (current) return current;
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: base64UrlToBytes(publicKey),
  });
}

export async function unsubscribeFromPush(): Promise<void> {
  const subscription = await getPushSubscription();
  await subscription?.unsubscribe();
}

export function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = (value + "=".repeat((4 - (value.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
