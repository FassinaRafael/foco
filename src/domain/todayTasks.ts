import type { ISODate, Task } from "../data/types";
import { toDateKey } from "../lib/dates";

export interface TodayTasks {
  /** Open tasks for today: overdue ones first, then today's. */
  open: Task[];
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

/** Groups the top-level tasks Hoje shows. Subtasks stay out, as in every Hoje list. */
export function splitTodayTasks(tasks: readonly Task[], today: ISODate): TodayTasks {
  const topLevel = tasks.filter((task) => !task.parentId);
  const open = topLevel.filter((task) => !task.done);
  return {
    open: [
      ...open.filter((task) => task.dueDate !== undefined && task.dueDate < today),
      ...open.filter((task) => task.dueDate === today),
    ],
    doneToday: topLevel.filter((task) => task.done && isDoneToday(task, today)).sort(byDoneAtDesc),
    undated: open.filter((task) => !task.dueDate),
  };
}
