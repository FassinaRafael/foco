import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";
import type { EventFormHabitOption, EventFormValues } from "../components/calendar/EventForm";
import type { Habit, ID, ISODate } from "../data/types";
import { DAY_MIN, formatMinuteOfDay, type MinuteRange } from "../domain/blocks";
import { habitRepeatRule } from "../domain/eventHabits";
import { allDayEventTimes, buildEventTimes, type EventTimesResult } from "../domain/events";
import { fromDateKey } from "../lib/dates";

const ERROR_MESSAGES: Record<Extract<EventTimesResult, { ok: false }>["error"], string> = {
  invalid: "Confira a data e os horários.",
  endBeforeStart: "O fim precisa ser depois do início.",
};

/** Validated timestamps for the form values, or the message to show. */
export function eventTimesFromForm(
  values: EventFormValues,
): { ok: true; start: string; end?: string; allDay?: true } | { ok: false; message: string } {
  if (values.allDay) {
    try {
      return { ok: true, ...allDayEventTimes(values.date) };
    } catch {
      return { ok: false, message: ERROR_MESSAGES.invalid };
    }
  }
  const result = buildEventTimes(values);
  return result.ok ? result : { ok: false, message: ERROR_MESSAGES[result.error] };
}

/** Repeat fields for the repository, or the message to show (the end must not come first). */
export function repeatFromForm(
  values: EventFormValues,
):
  | { ok: true; repeat?: EventFormValues["repeat"]; repeatUntil?: ISODate }
  | { ok: false; message: string } {
  if (!values.repeat) return { ok: true };
  if (values.repeatUntil && values.repeatUntil < values.date) {
    return { ok: false, message: "O fim da repetição precisa ser depois da data do evento." };
  }
  return {
    ok: true,
    repeat: values.repeat,
    ...(values.repeatUntil ? { repeatUntil: values.repeatUntil } : {}),
  };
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

/** What "Novo bloco" hands to the full form through "Mais opções". */
export interface EventDraft {
  title: string;
  block: MinuteRange;
}

/** "?data=2026-12-16&inicio=10:00&fim=10:30&titulo=…" for `/agenda/novo` (24:00 goes as 23:59). */
export function eventDraftSearch(day: ISODate, draft: EventDraft): string {
  const params = new URLSearchParams({
    data: day,
    inicio: formatMinuteOfDay(draft.block.startMin),
    fim: draft.block.endMin >= DAY_MIN ? "23:59" : formatMinuteOfDay(draft.block.endMin),
  });
  const title = draft.title.trim();
  if (title) params.set("titulo", title);
  return `?${params.toString()}`;
}

/**
 * Habits a block can be reserved for: the active ones, plus the event's own habit when it was
 * archived since (so editing doesn't drop the link).
 */
export function habitOptions(habits: readonly Habit[], currentId?: ID): EventFormHabitOption[] {
  return habits
    .filter((habit) => !habit.archived || habit.id === currentId)
    .map((habit) => {
      const repeat = habitRepeatRule(habit.schedule);
      return { id: habit.id, name: habit.name, ...(repeat ? { repeat } : {}) };
    });
}

/**
 * Starting values when the form opens for a habit (`?habito=` from the habit's page): named after
 * it, repeating on its days. An unknown or archived habit is left out.
 */
export function withDraftHabit(
  values: EventFormValues,
  habitId: string | null,
  options: readonly EventFormHabitOption[],
): EventFormValues {
  const habit = habitId ? options.find((option) => option.id === habitId) : undefined;
  if (!habit) return values;
  return {
    ...values,
    title: values.title || habit.name,
    habitId: habit.id,
    ...(!values.repeat && habit.repeat ? { repeat: habit.repeat } : {}),
  };
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_TITLE = 200;

/**
 * The new event form's starting values from `/agenda/novo`'s query. Anything missing or invalid
 * falls back: today, the next full hour, no end, an empty title. An end not after the start is dropped.
 */
export function parseEventDraft(
  params: URLSearchParams,
  fallback: { date: ISODate; startTime: string },
): EventFormValues {
  const rawDate = params.get("data");
  let date = fallback.date;
  if (rawDate) {
    try {
      fromDateKey(rawDate);
      date = rawDate;
    } catch {
      // keep the fallback
    }
  }
  const rawStart = params.get("inicio");
  const startTime = rawStart && TIME.test(rawStart) ? rawStart : fallback.startTime;
  const rawEnd = params.get("fim");
  const endTime = rawEnd && TIME.test(rawEnd) && rawEnd > startTime ? rawEnd : undefined;
  const title = (params.get("titulo") ?? "").trim().slice(0, MAX_TITLE);
  return { title, date, startTime, ...(endTime ? { endTime } : {}) };
}
