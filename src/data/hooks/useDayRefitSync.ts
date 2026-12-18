import { useEffect, useRef } from "react";
import { planRefit } from "../../domain/fitDay";
import { eventsOnDay } from "../../domain/events";
import { getDayRefit, recordRefit } from "../../lib/dayRefitStore";
import { toDateKey } from "../../lib/dates";
import { useNow } from "../../lib/useNow";
import { applyRefit } from "../repositories/tasksRepo";
import { useEvents, useTasks } from "./useCollections";

/**
 * Mounted once in the app shell: when a task the foco fitted into today is still open after its
 * time, fits the rest of the day again from now and records the moves for Hoje's notice.
 * Stops for the day after Desfazer, until the day is fitted again.
 */
export function useDayRefitSync(): void {
  const tasks = useTasks();
  const events = useEvents();
  const now = useNow();
  const today = toDateKey(now);
  const running = useRef(false);

  useEffect(() => {
    if (!tasks || !events || running.current) return;
    if (getDayRefit(today).paused) return;
    const plan = planRefit(tasks, eventsOnDay(events, today), now, today);
    if (plan.moves.length === 0) return;
    running.current = true;
    applyRefit(plan.moves, today)
      .then((applied) => {
        if (applied.length > 0) recordRefit(today, applied);
      })
      .catch(() => undefined)
      .finally(() => {
        running.current = false;
      });
  }, [tasks, events, now, today]);
}
