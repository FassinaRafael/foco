import type { CalendarEvent, Habit, HabitLog, ISODate, Task } from "../data/types";
import { addDaysToKey } from "../lib/dates";
import { eventsOnDay } from "./events";
import { habitsDueOn } from "./habits";
import { compareTodayTasks } from "./todayTasks";

export interface TomorrowPreview {
  day: ISODate;
  taskCount: number;
  eventCount: number;
  habitCount: number;
  /** Up to three open task titles, in Hoje's order. */
  taskTitles: string[];
}

const MAX_TITLES = 3;

/** What tomorrow already holds, or null when nothing is planned. Subtasks stay out. */
export function tomorrowPreview(
  tasks: readonly Task[],
  habits: readonly Habit[],
  logs: readonly HabitLog[],
  events: readonly CalendarEvent[],
  today: ISODate,
): TomorrowPreview | null {
  const day = addDaysToKey(today, 1);
  const dayTasks = tasks
    .filter((task) => !task.parentId && !task.done && task.dueDate === day)
    .sort(compareTodayTasks);
  const eventCount = eventsOnDay(events, day).length;
  const habitCount = habitsDueOn(habits, logs, day).length;
  if (dayTasks.length === 0 && eventCount === 0 && habitCount === 0) return null;
  return {
    day,
    taskCount: dayTasks.length,
    eventCount,
    habitCount,
    taskTitles: dayTasks.slice(0, MAX_TITLES).map((task) => task.title),
  };
}
