import {
  REMINDER_TOPIC,
  namespaceFor,
  scheduleNameFor,
  type ReminderPayload,
  type SyncRequest,
} from "./contract.js";

/** The part of the Vercel Schedules client this module needs (a fake in tests). */
export interface SchedulesPort {
  list(params: {
    namespace: string;
    limit: number;
    cursor?: string;
  }): Promise<{ data: ExistingSchedule[]; cursor: string | null }>;
  create(
    params: DesiredSchedule & { namespace: string; target: { topic: string } },
  ): Promise<unknown>;
  update(params: DesiredSchedule & { namespace: string }): Promise<unknown>;
  delete(params: { name: string; namespace: string }): Promise<unknown>;
}

export interface ExistingSchedule {
  name: string;
  expression: { type: string; cron?: string };
  timezone?: string;
  payload?: unknown;
}

export interface DesiredSchedule {
  name: string;
  expression: { type: "cron"; cron: string };
  timezone: string;
  payload: ReminderPayload;
}

export interface ReconcileResult {
  created: number;
  updated: number;
  deleted: number;
}

export function desiredSchedules(request: SyncRequest): DesiredSchedule[] {
  return request.reminders.map((reminder) => ({
    name: scheduleNameFor(reminder.habitId),
    expression: { type: "cron", cron: reminder.cron },
    timezone: request.timezone,
    payload: {
      v: 1,
      habitId: reminder.habitId,
      timezone: request.timezone,
      ...(reminder.skipUntil ? { skipUntil: reminder.skipUntil } : {}),
      subscription: request.subscription,
    },
  }));
}

/** Makes the device's namespace hold exactly `desired`: creates, updates and deletes. */
export async function reconcileSchedules(
  port: SchedulesPort,
  deviceId: string,
  desired: ReadonlyArray<DesiredSchedule>,
): Promise<ReconcileResult> {
  const namespace = namespaceFor(deviceId);
  const existing = await listAll(port, namespace);
  const byName = new Map(existing.map((schedule) => [schedule.name, schedule]));
  const wanted = new Set(desired.map((schedule) => schedule.name));
  const result: ReconcileResult = { created: 0, updated: 0, deleted: 0 };

  for (const schedule of desired) {
    const current = byName.get(schedule.name);
    if (!current) {
      await port.create({ ...schedule, namespace, target: { topic: REMINDER_TOPIC } });
      result.created += 1;
    } else if (!isSame(current, schedule)) {
      await port.update({ ...schedule, namespace });
      result.updated += 1;
    }
  }

  for (const schedule of existing) {
    if (wanted.has(schedule.name)) continue;
    await port.delete({ name: schedule.name, namespace });
    result.deleted += 1;
  }

  return result;
}

/** Deletes every schedule of a device (notifications turned off, or subscription gone). */
export async function deleteDeviceSchedules(
  port: SchedulesPort,
  deviceId: string,
): Promise<number> {
  return (await reconcileSchedules(port, deviceId, [])).deleted;
}

async function listAll(port: SchedulesPort, namespace: string): Promise<ExistingSchedule[]> {
  const all: ExistingSchedule[] = [];
  let cursor: string | undefined;
  do {
    const page = await port.list({ namespace, limit: 100, ...(cursor ? { cursor } : {}) });
    all.push(...page.data);
    cursor = page.cursor ?? undefined;
  } while (cursor);
  return all;
}

/**
 * The Schedules list API does not return payloads today, so an existing schedule usually
 * counts as changed and is updated. That costs a few calls per sync (≤ 30 habits) and keeps
 * skipUntil and the subscription fresh; if payloads start coming back, unchanged ones are skipped.
 */
function isSame(current: ExistingSchedule, desired: DesiredSchedule): boolean {
  return (
    current.expression.type === "cron" &&
    current.expression.cron === desired.expression.cron &&
    current.timezone === desired.timezone &&
    stableJson(current.payload) === stableJson(desired.payload)
  );
}

function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) =>
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : 1)))
      : inner,
  );
}
