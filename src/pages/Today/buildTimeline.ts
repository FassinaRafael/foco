import { format } from "date-fns";
import type { AgendaItem } from "../../components/calendar/Agenda";
import type { CalendarEvent } from "../../data/types";
import { eventProgress } from "../../domain/calendar";
import { eventsOnDay, isAllDay, seriesIdOf } from "../../domain/events";
import { toDateKey } from "../../lib/dates";
import {
  formatDurationMinutes,
  formatRelativeCountdown,
  formatRemaining,
  formatTimeRange,
} from "../formatters";

/**
 * Today's events in time order, with a countdown on the next event. An event that is
 * happening shows its own progress (bar and "faltam 15 min"), so the "now" line only appears
 * when no event is happening: before the next event, or last when every event is over.
 */
export function buildTodayTimeline(events: CalendarEvent[], now: Date): AgendaItem[] {
  const dayEvents = eventsOnDay(events, toDateKey(now));
  const nowLabel = format(now, "HH:mm");
  // All-day events come first, with no countdown, and stay current all day.
  const items: AgendaItem[] = dayEvents.filter(isAllDay).map((event) => ({
    kind: "event",
    id: event.id,
    timeLabel: "Dia todo",
    title: event.title,
    to: `/agenda/${seriesIdOf(event)}`,
    past: false,
  }));
  const todayEvents = dayEvents.filter((event) => !isAllDay(event));
  const progressById = new Map(todayEvents.map((event) => [event.id, eventProgress(event, now)]));
  const somethingHappening = [...progressById.values()].some((progress) => progress !== null);
  let nowInserted = somethingHappening;
  let nextCountdownAssigned = false;
  for (const event of todayEvents) {
    if (!nowInserted && new Date(event.start) > now) {
      items.push({ kind: "now", id: "now-line", timeLabel: nowLabel });
      nowInserted = true;
    }
    const past = (event.end ? new Date(event.end) : new Date(event.start)) <= now;
    const durationLabel =
      past && event.end ? formatDurationMinutes(event.start, event.end) : undefined;
    let countdownLabel: string | undefined;
    if (!past && !nextCountdownAssigned) {
      countdownLabel = formatRelativeCountdown(event.start, now);
      nextCountdownAssigned = true;
    }
    const progress = progressById.get(event.id) ?? null;
    items.push({
      kind: "event",
      id: event.id,
      timeLabel: formatTimeRange(event.start, event.end),
      title: event.title,
      to: `/agenda/${seriesIdOf(event)}`,
      past,
      durationLabel,
      countdownLabel,
      ...(progress && {
        progress: progress.fraction,
        remainingLabel: formatRemaining(progress.remainingMinutes),
      }),
    });
  }
  if (!nowInserted && dayEvents.length > 0) {
    items.push({ kind: "now", id: "now-line", timeLabel: nowLabel });
  }
  return items;
}
