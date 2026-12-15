import { z } from "zod";

/*
 * Contract between the app and /api/reminders. Files under api/_lib are not deployed as
 * functions (Vercel skips paths that start with "_").
 */

export const MAX_REMINDERS_PER_DEVICE = 30;
export const REMINDER_TOPIC = "habit-reminders";

/** Push services the browsers we care about use. Anything else is rejected. */
const PUSH_HOSTS = [
  "fcm.googleapis.com",
  "web.push.apple.com",
  ".push.services.mozilla.com",
  ".notify.windows.com",
];

function isKnownPushHost(host: string): boolean {
  return PUSH_HOSTS.some((allowed) =>
    allowed.startsWith(".") ? host.endsWith(allowed) : host === allowed,
  );
}

function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const base64Url = z
  .string()
  .regex(/^[A-Za-z0-9_-]+=*$/, "Formato inválido.")
  .max(256);

export const subscriptionSchema = z.object({
  endpoint: z
    .string()
    .max(1024)
    .refine((value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" && isKnownPushHost(url.hostname);
      } catch {
        return false;
      }
    }, "Serviço de push não reconhecido."),
  keys: z.object({ p256dh: base64Url, auth: base64Url }),
});

export const deviceIdSchema = z.uuid();

/** Five numeric cron fields, as produced by domain/reminders.ts. */
const cronSchema = z
  .string()
  .regex(/^[0-9*,/-]+( [0-9*,/-]+){4}$/, "Cron inválido.")
  .max(64);

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const habitIdSchema = z.string().regex(/^[0-9A-Za-z_-]{1,64}$/);

export const syncRequestSchema = z.object({
  deviceId: deviceIdSchema,
  timezone: z.string().max(64).refine(isTimeZone, "Fuso horário inválido."),
  subscription: subscriptionSchema,
  reminders: z
    .array(
      z.object({ habitId: habitIdSchema, cron: cronSchema, skipUntil: dateKeySchema.optional() }),
    )
    .max(MAX_REMINDERS_PER_DEVICE),
});
export type SyncRequest = z.infer<typeof syncRequestSchema>;

export const deleteRequestSchema = z.object({ deviceId: deviceIdSchema });

/** What each schedule carries to the delivery function. Version it if the shape changes. */
export const reminderPayloadSchema = z.object({
  v: z.literal(1),
  habitId: habitIdSchema,
  timezone: z.string(),
  skipUntil: dateKeySchema.optional(),
  subscription: subscriptionSchema,
});
export type ReminderPayload = z.infer<typeof reminderPayloadSchema>;

/** Message the service worker receives. */
export interface ReminderPushMessage {
  type: "habit-reminder";
  habitId: string;
}

export function namespaceFor(deviceId: string): string {
  return `device-${deviceId}`;
}

export function scheduleNameFor(habitId: string): string {
  return `habit-${habitId}`;
}
