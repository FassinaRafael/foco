import { format, parseISO } from "date-fns";
import type { CalendarEvent, ISODate, Project } from "../../data/types";
import { eventInterval } from "../../domain/calendar";
import {
  formatDurationMinutes,
  formatEventDetailsDate,
  formatRelativeCountdown,
  formatEventTime,
  formatRepeatRule,
} from "../formatters";

export interface EventDetailsModel {
  title: string;
  dateLabel: string;
  timeLabel: string;
  durationLabel: string;
  statusLabel?: string;
  statusTone?: "accent" | "neutral";
  canFocus: boolean;
  repeatLabel?: string;
}

export function buildEventDetailsModel(
  event: CalendarEvent,
  today: ISODate,
  now: Date,
): EventDetailsModel {
  const interval = eventInterval(event);
  const nowMs = now.getTime();
  const isPast = interval.endMs <= nowMs;
  const isCurrent = interval.startMs <= nowMs && nowMs < interval.endMs;
  const startDay = format(parseISO(event.start), "yyyy-MM-dd");
  const isToday = startDay === today;

  let statusLabel: string | undefined;
  let statusTone: EventDetailsModel["statusTone"];
  if (isCurrent && event.allDay) {
    statusLabel = "Hoje";
    statusTone = "accent";
  } else if (isCurrent) {
    statusLabel = "Agora";
    statusTone = "accent";
  } else if (isPast) {
    statusLabel = "Concluído";
    statusTone = "neutral";
  } else if (isToday) {
    statusLabel = formatRelativeCountdown(event.start, now);
    statusTone = "accent";
  }

  return {
    title: event.title,
    dateLabel: formatEventDetailsDate(startDay),
    timeLabel: formatEventTime(event),
    durationLabel: event.allDay
      ? "Dia todo"
      : event.end
        ? formatDurationMinutes(event.start, event.end)
        : "Sem horário de fim",
    statusLabel,
    statusTone,
    canFocus: isToday && !isPast,
    ...(event.repeat ? { repeatLabel: formatRepeatRule(event.repeat) } : {}),
  };
}

export interface ProjectMilestone {
  id: string;
  name: string;
}

export function buildMilestonesByDay(
  projects: readonly Project[],
): Map<ISODate, ProjectMilestone[]> {
  const map = new Map<ISODate, ProjectMilestone[]>();
  for (const project of projects) {
    if (project.status !== "active" || !project.dueDate) continue;
    const list = map.get(project.dueDate) ?? [];
    list.push({ id: project.id, name: project.name });
    map.set(project.dueDate, list);
  }
  return map;
}
