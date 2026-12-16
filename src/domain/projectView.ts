import type { ID, ISODate, Project, Task } from "../data/types";
import { computeProgress, type Progress } from "./progress";

/**
 * Rules of Projetos and the project detail, shared with the dashboard (/painel):
 * which tasks count, in what order they show and how projects are ordered.
 *
 * Subtasks belong to their parent task: they never show as project tasks and never count
 * in a project's progress.
 */

/** Top-level tasks of every project, by project id (subtasks left out). */
export function topLevelTasksByProject(tasks: readonly Task[]): Map<ID, Task[]> {
  const result = new Map<ID, Task[]>();
  for (const task of tasks) {
    if (task.projectId === undefined || task.parentId !== undefined) continue;
    const list = result.get(task.projectId);
    if (list) list.push(task);
    else result.set(task.projectId, [task]);
  }
  return result;
}

/** Progress of a project: its top-level tasks only. */
export function projectProgress(tasks: readonly Task[]): Progress {
  return computeProgress(tasks.filter((task) => task.parentId === undefined));
}

const PRIORITY_RANK: Record<Task["priority"], number> = { high: 0, medium: 1, low: 2 };
const NO_DATE = "￿";

/**
 * Order of open tasks in a project: nearest due date first (undated last); on the same day,
 * tasks with a time first (by time); then priority; then the oldest.
 */
export function compareProjectTasks(a: Task, b: Task): number {
  const dueA = a.dueDate ?? NO_DATE;
  const dueB = b.dueDate ?? NO_DATE;
  if (dueA !== dueB) return dueA < dueB ? -1 : 1;
  if (a.dueTime !== b.dueTime) {
    if (!a.dueTime) return 1;
    if (!b.dueTime) return -1;
    return a.dueTime < b.dueTime ? -1 : 1;
  }
  const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  if (byPriority !== 0) return byPriority;
  return Date.parse(a.createdAt) - Date.parse(b.createdAt);
}

/** Done tasks: the most recently finished first. */
function byDoneAtDesc(a: Task, b: Task): number {
  const doneA = a.doneAt ? Date.parse(a.doneAt) : 0;
  const doneB = b.doneAt ? Date.parse(b.doneAt) : 0;
  return doneB - doneA;
}

export interface ProjectTaskLists {
  /** Open top-level tasks, in `compareProjectTasks` order. */
  open: Task[];
  /** Done top-level tasks, most recently finished first. */
  done: Task[];
}

export function splitProjectTasks(tasks: readonly Task[]): ProjectTaskLists {
  const topLevel = tasks.filter((task) => task.parentId === undefined);
  return {
    open: topLevel.filter((task) => !task.done).sort(compareProjectTasks),
    done: topLevel.filter((task) => task.done).sort(byDoneAtDesc),
  };
}

/** The task to do next in a project (first open top-level task), if any. */
export function nextProjectTask(tasks: readonly Task[]): Task | undefined {
  return splitProjectTasks(tasks).open[0];
}

/** Open top-level tasks due before today. */
export function countOverdueTasks(tasks: readonly Task[], today: ISODate): number {
  return tasks.filter(
    (task) =>
      task.parentId === undefined &&
      !task.done &&
      task.dueDate !== undefined &&
      task.dueDate < today,
  ).length;
}

/** Projects with a deadline first (nearest first), then the rest; ties by name. */
export function compareProjects(
  a: Pick<Project, "name" | "dueDate">,
  b: Pick<Project, "name" | "dueDate">,
): number {
  const dueA = a.dueDate ?? NO_DATE;
  const dueB = b.dueDate ?? NO_DATE;
  if (dueA !== dueB) return dueA < dueB ? -1 : 1;
  return a.name.localeCompare(b.name, "pt-BR");
}

/** Subtask progress per parent task ("2/5" on the parent's row). */
export function countSubtasks(tasks: readonly Task[]): Map<ID, { done: number; total: number }> {
  const counts = new Map<ID, { done: number; total: number }>();
  for (const task of tasks) {
    if (!task.parentId) continue;
    const entry = counts.get(task.parentId) ?? { done: 0, total: 0 };
    entry.total += 1;
    if (task.done) entry.done += 1;
    counts.set(task.parentId, entry);
  }
  return counts;
}
