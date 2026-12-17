import { useEffect, useMemo } from "react";
import { buildReminderPlan, type ReminderPlanItem } from "../../domain/reminders";
import { buildTaskReminderPlan, type TaskReminderItem } from "../../domain/taskReminders";
import { toDateKey } from "../../lib/dates";
import { useNow } from "../../lib/useNow";
import { syncReminders } from "../reminderSync";
import { useHabitLogs, useHabits, useTasks } from "./useCollections";

const DEBOUNCE_MS = 1500;

interface PlanKey {
  habits: ReminderPlanItem[];
  tasks: TaskReminderItem[];
}

/**
 * Mounted once in the app shell: whenever habits, today's logs, tasks or the time change,
 * sends the new reminder plan (only if notifications are on and something actually changed).
 * Task reminders that have passed drop out of the plan, so the server forgets them.
 * Failures are retried on the next change or the next time the app opens.
 */
export function useReminderSync(): void {
  const habits = useHabits();
  const logs = useHabitLogs();
  const tasks = useTasks();
  const now = useNow();
  const today = toDateKey(now);

  const planKey = useMemo(() => {
    if (!habits || !logs || !tasks) return null;
    const key: PlanKey = {
      habits: buildReminderPlan(habits, logs, today),
      tasks: buildTaskReminderPlan(tasks, now),
    };
    return JSON.stringify(key);
  }, [habits, logs, tasks, today, now]);

  useEffect(() => {
    if (planKey === null) return;
    const timer = setTimeout(() => {
      const plan: PlanKey = JSON.parse(planKey);
      syncReminders(plan.habits, plan.tasks).catch(() => undefined);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [planKey]);
}
