import type { ID, Task } from "../data/types";

/**
 * The subtasks of a task, in the order they were added (creation time, then id).
 * The database gives them in id order (random UUIDs), so the list must always be sorted.
 */
export function subtasksOf(tasks: readonly Task[], parentId: ID): Task[] {
  return tasks
    .filter((task) => task.parentId === parentId)
    .sort(
      (a, b) =>
        Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
}
