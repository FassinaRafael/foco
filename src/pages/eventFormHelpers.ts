import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";
import type { EventFormValues } from "../components/calendar/EventForm";
import { buildEventTimes, type EventTimesResult } from "../domain/events";

const ERROR_MESSAGES: Record<Extract<EventTimesResult, { ok: false }>["error"], string> = {
  invalid: "Confira a data e os horários.",
  endBeforeStart: "O fim precisa ser depois do início.",
};

/** Validated timestamps for the form values, or the message to show. */
export function eventTimesFromForm(
  values: EventFormValues,
): { ok: true; start: string; end?: string } | { ok: false; message: string } {
  const result = buildEventTimes(values);
  return result.ok ? result : { ok: false, message: ERROR_MESSAGES[result.error] };
}

/** Next full hour as "HH:mm" (after 23:00, advances in 15-min steps capped at 23:59). */
export function nextFullHour(now: Date): string {
  if (now.getHours() < 23) {
    return `${String(now.getHours() + 1).padStart(2, "0")}:00`;
  }
  const nextQuarter = Math.ceil((now.getMinutes() + 1) / 15) * 15;
  const minute = Math.min(nextQuarter, 59);
  return `23:${String(minute).padStart(2, "0")}`;
}

/** Goes back when there is in-app history, otherwise to `fallback` (e.g. opened from a link). */
export function useGoBack(fallback: string): () => void {
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(() => {
    if (location.key !== "default") void navigate(-1);
    else void navigate(fallback, { replace: true });
  }, [location.key, navigate, fallback]);
}
