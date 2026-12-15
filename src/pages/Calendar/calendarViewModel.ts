import { format, parseISO } from "date-fns";
import type { CalendarEvent, ISODate, Project } from "../../data/types";
import { BLOCK_STEP, DAY_MIN, WINDOW_SPAN, type MinuteRange } from "../../domain/blocks";
import { eventInterval } from "../../domain/calendar";
import {
  formatDurationMinutes,
  formatEventDetailsDate,
  formatRelativeCountdown,
  formatTimeRange,
} from "../formatters";

export interface EventDetailsModel {
  title: string;
  dateLabel: string;
  timeLabel: string;
  durationLabel: string;
  statusLabel?: string;
  statusTone?: "milestone" | "accent" | "positive";
  canFocus: boolean;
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
  if (isCurrent) {
    statusLabel = "Agora";
    statusTone = "milestone";
  } else if (isPast) {
    statusLabel = "Concluído";
    statusTone = "positive";
  } else if (isToday) {
    statusLabel = formatRelativeCountdown(event.start, now);
    statusTone = "accent";
  }

  return {
    title: event.title,
    dateLabel: formatEventDetailsDate(startDay),
    timeLabel: formatTimeRange(event.start, event.end),
    durationLabel: event.end ? formatDurationMinutes(event.start, event.end) : "Sem horário de fim",
    statusLabel,
    statusTone,
    canFocus: isToday && !isPast,
  };
}

// TODO(domain): move slot window helper to domain/blocks.ts (etapa 8 of calendar spec).
export function buildSlotSelection(minute: number): { block: MinuteRange; window: MinuteRange } {
  const snapped = Math.min(DAY_MIN - 30, Math.max(0, Math.floor(minute / BLOCK_STEP) * BLOCK_STEP));
  const block: MinuteRange = { startMin: snapped, endMin: snapped + 30 };
  const windowStart = Math.min(
    Math.max(0, Math.floor(snapped / 60) * 60 - 60),
    DAY_MIN - WINDOW_SPAN,
  );
  return {
    block,
    window: { startMin: windowStart, endMin: windowStart + WINDOW_SPAN },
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
