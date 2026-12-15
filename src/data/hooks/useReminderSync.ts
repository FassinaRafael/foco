import { useEffect, useMemo } from "react";
import { buildReminderPlan, type ReminderPlanItem } from "../../domain/reminders";
import { useToday } from "../../lib/useNow";
import { syncReminders } from "../reminderSync";
import { useHabitLogs, useHabits } from "./useCollections";

const DEBOUNCE_MS = 1500;

/**
 * Mounted once in the app shell: whenever habits, today's logs or the date change, sends the
 * new reminder plan (only if notifications are on and something actually changed).
 * Failures are retried on the next change or the next time the app opens.
 */
export function useReminderSync(): void {
  const habits = useHabits();
  const logs = useHabitLogs();
  const today = useToday();

  const planKey = useMemo(
    () => (habits && logs ? JSON.stringify(buildReminderPlan(habits, logs, today)) : null),
    [habits, logs, today],
  );

  useEffect(() => {
    if (planKey === null) return;
    const timer = setTimeout(() => {
      const plan: ReminderPlanItem[] = JSON.parse(planKey);
      syncReminders(plan).catch(() => undefined);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [planKey]);
}
