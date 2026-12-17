/// <reference lib="webworker" />
import { clientsClaim } from "workbox-core";
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { db } from "../data/db";
import { setHabitDone } from "../data/repositories/habitsRepo";
import { setTaskDone } from "../data/repositories/tasksRepo";
import { toDateKey } from "../lib/dates";
import {
  buildReminderNotification,
  buildTaskReminderNotification,
  parseReminderPush,
  resolveNotificationTap,
} from "./reminderNotification";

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
  if (message.kind === "task") {
    const task = await db.tasks.get(message.taskId);
    const notification = buildTaskReminderNotification(task, new Date());
    if (notification)
      await self.registration.showNotification(notification.title, notification.options);
    return;
  }
  const today = toDateKey(new Date());
  const [habit, doneCount] = await Promise.all([
    db.habits.get(message.habitId),
    db.habitLogs.where("[habitId+date]").equals([message.habitId, today]).count(),
  ]);
  const notification = buildReminderNotification(habit, doneCount > 0, today);
  if (notification)
    await self.registration.showNotification(notification.title, notification.options);
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const tap = resolveNotificationTap(event.action, event.notification.data);
  if (tap.kind === "markDone") {
    // Same write as the app; an open app updates through its live queries.
    // The server learns about it on the next reminder sync (when the app opens).
    event.waitUntil(markDone(tap.habitId, tap.date));
    return;
  }
  if (tap.kind === "completeTask") {
    // Same write as the app: a repeating task gets its next occurrence (and its reminder).
    event.waitUntil(setTaskDone(tap.taskId, true).then(() => undefined));
    return;
  }
  event.waitUntil(openApp(new URL(tap.url, self.location.origin).href));
});

/** Skips habits deleted or archived since the notification was shown (no orphan logs). */
async function markDone(habitId: string, date: string): Promise<void> {
  const habit = await db.habits.get(habitId);
  if (!habit || habit.archived) return;
  await setHabitDone(habitId, date, true);
}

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
