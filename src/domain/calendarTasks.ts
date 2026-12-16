import type { CalendarEvent, ISODate, Task } from "../data/types";
import { DAY_MIN, formatMinuteOfDay } from "./blocks";
import { layoutDayEvents, type DayBlock, type LayoutOptions } from "./calendar";
import { localDateTime } from "./events";

/** A task with a time takes this much of the grid, for drawing and for sharing columns. */
export const TASK_BLOCK_MINUTES = 30;

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const TASK_ID_PREFIX = "task:";

function hasValidTime(task: Task): task is Task & { dueTime: string } {
  return typeof task.dueTime === "string" && TIME.test(task.dueTime);
}

function isTopLevelOn(task: Task, day: ISODate): boolean {
  return !task.parentId && task.dueDate === day;
}

function byTitle(a: Task, b: Task): number {
  return a.title.localeCompare(b.title, "pt-BR") || a.id.localeCompare(b.id);
}

/** Top-level tasks due on `day` with a time, open or done, by time and then title. */
export function timedTasksOn(tasks: readonly Task[], day: ISODate): Task[] {
  return tasks
    .filter((task) => isTopLevelOn(task, day) && hasValidTime(task))
    .sort((a, b) => (a.dueTime ?? "").localeCompare(b.dueTime ?? "") || byTitle(a, b));
}

/** Top-level tasks due on `day` without a (valid) time, open or done, by title. */
export function untimedTasksOn(tasks: readonly Task[], day: ISODate): Task[] {
  return tasks.filter((task) => isTopLevelOn(task, day) && !hasValidTime(task)).sort(byTitle);
}

function minutesOf(time: string): number {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/** A task's 30 minutes as an event, so it shares columns with the events of the day. */
function taskAsEvent(task: Task & { dueTime: string }, day: ISODate): CalendarEvent {
  const endMin = minutesOf(task.dueTime) + TASK_BLOCK_MINUTES;
  return {
    id: `${TASK_ID_PREFIX}${task.id}`,
    title: task.title,
    start: localDateTime(day, task.dueTime),
    end: localDateTime(day, endMin >= DAY_MIN ? "23:59" : formatMinuteOfDay(endMin)),
    source: "local",
  };
}

export interface DayTaskBlock {
  task: Task;
  /** Where the task sits in the day column; `block.event` is a stand-in, not a stored event. */
  block: DayBlock;
}

/**
 * Lays out a day's events and timed tasks together, so overlapping ones share the column.
 * Events keep their own blocks; each timed task gets a 30-minute block at its time.
 */
export function layoutDayWithTasks(
  events: readonly CalendarEvent[],
  tasks: readonly Task[],
  day: ISODate,
  options: LayoutOptions = {},
): { events: DayBlock[]; tasks: DayTaskBlock[] } {
  const timed = timedTasksOn(tasks, day);
  const taskById = new Map(timed.map((task) => [`${TASK_ID_PREFIX}${task.id}`, task]));
  const standIns = timed.map((task) => taskAsEvent(task as Task & { dueTime: string }, day));
  const blocks = layoutDayEvents([...events, ...standIns], day, options);

  const eventBlocks: DayBlock[] = [];
  const taskBlocks: DayTaskBlock[] = [];
  for (const block of blocks) {
    const task = taskById.get(block.id);
    if (task) taskBlocks.push({ task, block });
    else eventBlocks.push(block);
  }
  return { events: eventBlocks, tasks: taskBlocks };
}
