import { handleCallback } from "@vercel/queue";
import { Schedules, type ScheduleQueueMessage } from "@vercel/schedules";
import { sendNotification, WebPushError } from "web-push";
import { reminderPayloadSchema, type ReminderPushMessage } from "./_lib/contract.js";
import { decideDelivery, isExpiredSubscription } from "./_lib/delivery.js";
import { deleteDeviceSchedules } from "./_lib/reconcile.js";

/*
 * Consumer of the "habit-reminders" queue topic (see vercel.json). Each reminder schedule
 * publishes here at its time; this sends the Web Push. Throwing makes the queue retry, and
 * decideDelivery drops retries that arrive too late to still be useful.
 */

export const POST = handleCallback<ScheduleQueueMessage>(async (message) => {
  const payload = reminderPayloadSchema.safeParse(message.payload);
  if (!payload.success) {
    console.error("reminder without a valid payload", message.namespace, message.name);
    return; // retrying cannot fix it
  }

  const decision = decideDelivery(payload.data, new Date(message.scheduledAt), new Date());
  if (!decision.deliver) return;

  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
    throw new Error("VAPID keys are not configured");
  }

  const push: ReminderPushMessage = { type: "habit-reminder", habitId: payload.data.habitId };
  try {
    await sendNotification(payload.data.subscription, JSON.stringify(push), {
      TTL: 60 * 60,
      urgency: "high",
      vapidDetails: {
        subject: VAPID_SUBJECT,
        publicKey: VAPID_PUBLIC_KEY,
        privateKey: VAPID_PRIVATE_KEY,
      },
    });
  } catch (error) {
    if (error instanceof WebPushError && isExpiredSubscription(error.statusCode)) {
      // The browser dropped the subscription: stop scheduling for this device.
      const deviceId = message.namespace.replace(/^device-/, "");
      await deleteDeviceSchedules(Schedules, deviceId);
      return;
    }
    throw error;
  }
});
