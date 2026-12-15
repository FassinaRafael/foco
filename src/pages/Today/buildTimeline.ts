import { format } from "date-fns";
import type { AgendaItem } from "../../components/calendar/Agenda";
import type { CalendarEvent } from "../../data/types";
import { eventsOnDay, localParts } from "../../domain/events";
import { toDateKey } from "../../lib/dates";
import {
  formatDurationMinutes,
  formatRelativeCountdown,
  formatTimeRange,
  formatWeekdayDate,
} from "../formatters";

/** Today's events in time order, with the "now" line and a countdown on the next event. */
export function buildTodayTimeline(events: CalendarEvent[], now: Date): AgendaItem[] {
  const todayEvents = eventsOnDay(events, toDateKey(now));
  const nowLabel = format(now, "HH:mm");
  const items: AgendaItem[] = [];
  let nowInserted = false;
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
    items.push({
      kind: "event",
      id: event.id,
      timeLabel: formatTimeRange(event.start, event.end),
      title: event.title,
      to: `/agenda/${event.id}`,
      past,
      durationLabel,
      countdownLabel,
    });
  }
  if (!nowInserted && todayEvents.length > 0) {
    items.push({ kind: "now", id: "now-line", timeLabel: nowLabel });
  }
  return items;
}

/** The next days' events, each labeled with its weekday and date. */
export function buildUpcomingItems(events: CalendarEvent[]): AgendaItem[] {
  return events.map((event) => ({
    kind: "event",
    id: event.id,
    dateLabel: formatWeekdayDate(localParts(event.start).date),
    timeLabel: formatTimeRange(event.start, event.end),
    title: event.title,
    to: `/agenda/${event.id}`,
  }));
}
