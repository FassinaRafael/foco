import type { CalendarEvent, ISODate, Task } from "../data/types";
import { addDaysToKey } from "../lib/dates";
import { DAY_MIN, eventMinuteRange, parseMinuteOfDay, type MinuteRange } from "./blocks";
import { compareTodayTasks, splitTodayTasks } from "./todayTasks";

/** How far ahead "Próximos dias" looks, counting from tomorrow. */
export const UPCOMING_DAYS = 7;
/** Free time is offered until 22:00. */
export const PLAN_DAY_END = 22 * 60;
/** A task with a time takes this long on the plan. */
export const TASK_SLOT_MIN = 30;
/** The shortest gap worth offering. */
export const MIN_FREE_MIN = 30;
const STEP = 15;

export interface PlanningCandidates {
  /** Open top-level tasks due before today, oldest first. */
  overdue: Task[];
  /** Open top-level tasks due from tomorrow to 7 days ahead, in Hoje's order. */
  upcoming: Task[];
  /** Open top-level tasks with no date and no project, oldest first. */
  undated: Task[];
}

/** The tasks the person can pull into today, grouped as the plan screen shows them. */
export function planningCandidates(tasks: readonly Task[], today: ISODate): PlanningCandidates {
  const lastDay = addDaysToKey(today, UPCOMING_DAYS);
  const open = tasks.filter((task) => !task.parentId && !task.done);
  return {
    overdue: splitTodayTasks(tasks, today).overdue,
    upcoming: open
      .filter(
        (task) => task.dueDate !== undefined && task.dueDate > today && task.dueDate <= lastDay,
      )
      .sort(compareTodayTasks),
    undated: open.filter((task) => !task.dueDate && !task.projectId).sort(compareTodayTasks),
  };
}

export function candidateCount(candidates: PlanningCandidates): number {
  return candidates.overdue.length + candidates.upcoming.length + candidates.undated.length;
}

/** The card shows when today wasn't planned on this device yet and there is something to plan. */
export function shouldOfferPlanning(
  candidates: PlanningCandidates,
  plannedOn: ISODate | undefined,
  today: ISODate,
): boolean {
  return plannedOn !== today && candidateCount(candidates) > 0;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** "2 atrasadas · 3 sem data · 1 nos próximos dias", leaving out empty groups. */
export function planningSummary(candidates: PlanningCandidates): string {
  const parts: string[] = [];
  if (candidates.overdue.length > 0) {
    parts.push(plural(candidates.overdue.length, "atrasada", "atrasadas"));
  }
  if (candidates.undated.length > 0) parts.push(`${candidates.undated.length} sem data`);
  if (candidates.upcoming.length > 0) {
    parts.push(`${candidates.upcoming.length} nos próximos dias`);
  }
  return parts.join(" · ");
}

function minuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * Free spans of today, from now (up to the next quarter hour) until 22:00, around timed events
 * and tasks with a time (30 min each). Only gaps of 30 min or more count.
 */
export function freeSlots(
  now: Date,
  todayEvents: readonly CalendarEvent[],
  taskTimes: readonly string[],
): MinuteRange[] {
  const start = Math.ceil(minuteOfDay(now) / STEP) * STEP;
  const busy: MinuteRange[] = [];
  for (const event of todayEvents) {
    if (event.allDay) continue;
    const range = eventMinuteRange(event);
    // An event with no end blocks the slot where it starts.
    busy.push(range.endMin > range.startMin ? range : { ...range, endMin: range.startMin + STEP });
  }
  for (const time of taskTimes) {
    const minute = parseMinuteOfDay(time);
    if (minute !== null) busy.push({ startMin: minute, endMin: minute + TASK_SLOT_MIN });
  }
  busy.sort((a, b) => a.startMin - b.startMin);

  const free: MinuteRange[] = [];
  let cursor = start;
  const end = Math.min(PLAN_DAY_END, DAY_MIN);
  for (const range of busy) {
    if (range.startMin > cursor) addFree(free, cursor, Math.min(range.startMin, end));
    cursor = Math.max(cursor, range.endMin);
    if (cursor >= end) break;
  }
  addFree(free, cursor, end);
  return free;
}

function addFree(free: MinuteRange[], startMin: number, endMin: number) {
  // Starts land on a quarter hour, so the chips read 14:15, not 14:07.
  const start = Math.ceil(startMin / STEP) * STEP;
  if (endMin - start >= MIN_FREE_MIN) free.push({ startMin: start, endMin });
}
