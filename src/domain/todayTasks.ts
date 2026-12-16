import type { ISODate, Task } from "../data/types";
import { toDateKey } from "../lib/dates";

export interface TodayTasks {
  /** Open tasks for today: overdue ones first, then today's. */
  open: Task[];
  /** Open tasks due before today, oldest date first. */
  overdue: Task[];
  /** Open tasks due today. */
  dueToday: Task[];
  /** Tasks finished today (any origin), most recent first. */
  doneToday: Task[];
  /** Open tasks without a date. */
  undated: Task[];
}

function isDoneToday(task: Task, today: ISODate): boolean {
  if (task.dueDate === today) return true;
  return task.doneAt !== undefined && toDateKey(new Date(task.doneAt)) === today;
}

function byDoneAtDesc(a: Task, b: Task): number {
  if (!a.doneAt) return b.doneAt ? 1 : 0;
  if (!b.doneAt) return -1;
  // Compare instants: imported data may carry other offsets than nowIso()'s "Z".
  return Date.parse(b.doneAt) - Date.parse(a.doneAt);
}

const PRIORITY_RANK: Record<Task["priority"], number> = { high: 0, medium: 1, low: 1 };

/**
 * Order inside a day: tasks with a time first (by time), then high priority, then the
 * rest; ties by creation. Overdue tasks sort by date first.
 */
export function compareTodayTasks(a: Task, b: Task): number {
  const byDate = (a.dueDate ?? "").localeCompare(b.dueDate ?? "");
  if (byDate !== 0) return byDate;
  if (a.dueTime && b.dueTime) {
    const byTime = a.dueTime.localeCompare(b.dueTime);
    if (byTime !== 0) return byTime;
  } else if (a.dueTime || b.dueTime) {
    return a.dueTime ? -1 : 1;
  }
  const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  if (byPriority !== 0) return byPriority;
  return a.createdAt.localeCompare(b.createdAt);
}

/** Groups the top-level tasks Hoje shows. Subtasks stay out, as in every Hoje list. */
export function splitTodayTasks(tasks: readonly Task[], today: ISODate): TodayTasks {
  const topLevel = tasks.filter((task) => !task.parentId);
  const open = topLevel.filter((task) => !task.done);
  const overdue = open
    .filter((task) => task.dueDate !== undefined && task.dueDate < today)
    .sort(compareTodayTasks);
  const dueToday = open.filter((task) => task.dueDate === today).sort(compareTodayTasks);
  return {
    open: [...overdue, ...dueToday],
    overdue,
    dueToday,
    doneToday: topLevel.filter((task) => task.done && isDoneToday(task, today)).sort(byDoneAtDesc),
    undated: open.filter((task) => !task.dueDate),
  };
}
