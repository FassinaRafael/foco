import type { ID, ISODate, Project, Task } from "../data/types";
import { addDaysToKey, toDateKey } from "../lib/dates";
import { startOfWeek } from "./calendar";
import { compareTodayTasks, splitTodayTasks } from "./todayTasks";

/** Sunday, the day the review is offered on Hoje. */
export const REVIEW_WEEKDAY = 0;

export interface WeekRange {
  /** Monday. */
  start: ISODate;
  /** Sunday. */
  end: ISODate;
}

/** This week (Monday–Sunday around `today`) and the one after it. */
export function reviewWeekRange(today: ISODate): { week: WeekRange; next: WeekRange } {
  const start = startOfWeek(today);
  const nextStart = addDaysToKey(start, 7);
  return {
    week: { start, end: addDaysToKey(start, 6) },
    next: { start: nextStart, end: addDaysToKey(nextStart, 6) },
  };
}

export interface DoneInWeek {
  task: Task;
  /** Local day it was done. */
  doneOn: ISODate;
}

/** Top-level tasks done from Monday up to today, most recent first. */
export function weekDoneTasks(tasks: readonly Task[], today: ISODate): DoneInWeek[] {
  const { week } = reviewWeekRange(today);
  return tasks
    .filter((task) => !task.parentId && task.done && task.doneAt)
    .map((task) => ({ task, doneOn: toDateKey(new Date(task.doneAt ?? "")) }))
    .filter(({ doneOn }) => doneOn >= week.start && doneOn <= today)
    .sort((a, b) => (b.task.doneAt ?? "").localeCompare(a.task.doneAt ?? ""));
}

/** Open top-level tasks due before today, oldest first (the same as Hoje's "Atrasadas"). */
export function leftBehindTasks(tasks: readonly Task[], today: ISODate): Task[] {
  return splitTodayTasks(tasks, today).overdue;
}

export type NextWeekItem =
  | { kind: "task"; date: ISODate; task: Task }
  | { kind: "project"; date: ISODate; project: Project };

/** Open top-level tasks and active project deadlines in the week after this one, by date. */
export function nextWeekItems(
  tasks: readonly Task[],
  projects: readonly Project[],
  today: ISODate,
): NextWeekItem[] {
  const { next } = reviewWeekRange(today);
  const inRange = (date: ISODate | undefined): date is ISODate =>
    date !== undefined && date >= next.start && date <= next.end;

  const taskItems = tasks
    .filter((task) => !task.parentId && !task.done && inRange(task.dueDate))
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? "") || compareTodayTasks(a, b))
    .map((task): NextWeekItem => ({ kind: "task", date: task.dueDate ?? "", task }));
  const projectItems = projects
    .filter((project) => project.status === "active" && inRange(project.dueDate))
    .map((project): NextWeekItem => ({ kind: "project", date: project.dueDate ?? "", project }));

  // Stable: on the same day, a project deadline comes before that day's tasks.
  return [...projectItems, ...taskItems].sort((a, b) => a.date.localeCompare(b.date));
}

export type ReviewChoice = "keep" | "monday" | "undated" | "drop";

/** What can be done with a task left behind. A repeating task keeps its date, so only moves. */
export function reviewChoicesFor(task: Pick<Task, "repeat">): ReviewChoice[] {
  return task.repeat ? ["keep", "monday"] : ["keep", "monday", "undated", "drop"];
}

export interface WeekReviewCounts {
  done: number;
  leftBehind: number;
  nextWeek: number;
}

export function weekReviewCounts(
  tasks: readonly Task[],
  projects: readonly Project[],
  today: ISODate,
): WeekReviewCounts {
  return {
    done: weekDoneTasks(tasks, today).length,
    leftBehind: leftBehindTasks(tasks, today).length,
    nextWeek: nextWeekItems(tasks, projects, today).length,
  };
}

/** Hoje offers the review on Sunday, once a week on this device, when there is something to see. */
export function shouldOfferWeekReview(
  counts: WeekReviewCounts,
  reviewedWeek: ISODate | undefined,
  today: ISODate,
  weekday: number,
): boolean {
  if (weekday !== REVIEW_WEEKDAY) return false;
  if (reviewedWeek === reviewWeekRange(today).week.start) return false;
  return counts.done + counts.leftBehind + counts.nextWeek > 0;
}

/** "5 feitas · 2 para trás · 3 na semana que vem", leaving out empty parts. */
export function weekReviewSummary(counts: WeekReviewCounts): string {
  const parts: string[] = [];
  if (counts.done > 0) parts.push(`${counts.done} ${counts.done === 1 ? "feita" : "feitas"}`);
  if (counts.leftBehind > 0) parts.push(`${counts.leftBehind} para trás`);
  if (counts.nextWeek > 0) parts.push(`${counts.nextWeek} na semana que vem`);
  return parts.join(" · ");
}

/** A choice picked on the review screen, for the repository. */
export interface WeekReviewItem {
  id: ID;
  choice: Exclude<ReviewChoice, "keep">;
}
