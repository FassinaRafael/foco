import type { ReminderPayload } from "./contract.js";

/** Occurrences delivered later than this (queue backlog, outage) are dropped. */
export const MAX_DELIVERY_DELAY_MS = 60 * 60 * 1000;

export type DeliveryDecision =
  { deliver: true } | { deliver: false; reason: "skipped-today" | "too-late" };

export function decideDelivery(
  payload: Pick<ReminderPayload, "timezone"> & { skipUntil?: string },
  scheduledAt: Date,
  now: Date,
): DeliveryDecision {
  if (now.getTime() - scheduledAt.getTime() > MAX_DELIVERY_DELAY_MS) {
    return { deliver: false, reason: "too-late" };
  }
  // The day of the occurrence, in the device's zone, decides whether it is skipped.
  if (payload.skipUntil && dateKeyIn(payload.timezone, scheduledAt) <= payload.skipUntil) {
    return { deliver: false, reason: "skipped-today" };
  }
  return { deliver: true };
}

/** "2026-12-14" for `date` as seen in `timeZone`. */
export function dateKeyIn(timeZone: string, date: Date): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** "2026-12-14T07:30" for `date` as seen in `timeZone`, comparable as a string. */
export function localDateTimeIn(timeZone: string, date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "00";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

/** Push service answers meaning the subscription is gone for good. */
export function isExpiredSubscription(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410;
}
