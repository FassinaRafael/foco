/// <reference lib="webworker" />
import { clientsClaim } from "workbox-core";
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { db } from "../data/db";
import { toDateKey } from "../lib/dates";
import { buildReminderNotification, parseReminderPush } from "./reminderNotification";

declare const self: ServiceWorkerGlobalScope;

// Same behavior as the generated worker it replaces: offline app shell, update right away.
void self.skipWaiting();
clientsClaim();
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(
  new NavigationRoute(createHandlerBoundToURL("/index.html"), { denylist: [/^\/api\//] }),
);

self.addEventListener("push", (event) => {
  event.waitUntil(showReminder(event.data?.text()));
});

async function showReminder(text: string | undefined): Promise<void> {
  const message = parseReminderPush(text);
  if (!message) return;
  const today = toDateKey(new Date());
  const [habit, doneCount] = await Promise.all([
    db.habits.get(message.habitId),
    db.habitLogs.where("[habitId+date]").equals([message.habitId, today]).count(),
  ]);
  const notification = buildReminderNotification(habit, doneCount > 0);
  if (notification)
    await self.registration.showNotification(notification.title, notification.options);
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data: unknown = event.notification.data;
  const path =
    typeof data === "object" && data !== null && "url" in data && typeof data.url === "string"
      ? data.url
      : "/";
  event.waitUntil(openApp(new URL(path, self.location.origin).href));
});

async function openApp(url: string): Promise<void> {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of windows) {
    try {
      // navigate() only works on pages this worker controls; otherwise try the next one.
      const navigated = await client.navigate(url);
      await (navigated ?? client).focus();
      return;
    } catch {
      // fall through
    }
  }
  await self.clients.openWindow(url);
}
