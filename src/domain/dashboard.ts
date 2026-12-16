import type { Habit, HabitLog, ID, ISODate, Project, Task } from "../data/types";
import { addDaysToKey, toDateKey } from "../lib/dates";
import { WEEK_STARTS_ON, monthGrid, weekDays, type WeekStart } from "./calendar";
import { isHabitScheduledOn } from "./habits";
import { computeProgress } from "./progress";

/**
 * Data rules of the dashboard (/painel): the day's progress ("Foco do dia"), the week,
 * the projects on the timeline and the projects in progress ("Em andamento").
 *
 * Days are local date keys; instants (`doneAt`, `createdAt`) become days with `toDateKey`,
 * in the device's time zone. Nothing here reads the clock: `today` is always a parameter.
 * Weeks come from `domain/calendar.ts` (Monday to Sunday).
 */

/** Local day of an ISO instant, or undefined when it is missing or invalid. */
function localDay(iso: string | undefined): ISODate | undefined {
  if (!iso) return undefined;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? toDateKey(new Date(ms)) : undefined;
}

// ---------------------------------------------------------------------------
// Day plan ("Foco do dia" and the ProgressCard of Hoje)

export interface DayPlan {
  day: ISODate;
  done: number;
  total: number;
  /** 0–100, rounded. 0 when there is nothing planned. */
  percent: number;
  taskDone: number;
  taskTotal: number;
  habitDone: number;
  habitTotal: number;
}

/**
 * Whether a top-level task belongs to the plan of `day`:
 * - done: due that day or finished that day (`doneAt` in the local day), as Hoje's "Concluídas hoje";
 * - open: due that day and, on `today`, also the overdue ones (as Hoje's "Tarefas").
 * Undated open tasks never count.
 */
function isTaskPlannedOn(task: Task, day: ISODate, today: ISODate): boolean {
  if (task.parentId) return false;
  if (task.done) return task.dueDate === day || localDay(task.doneAt) === day;
  if (task.dueDate === undefined) return false;
  return task.dueDate === day || (day === today && task.dueDate < today);
}

/**
 * Habits that count on `day`: active, scheduled that day (`isHabitScheduledOn`) and already
 * created by then (a habit created later did not exist on a past day).
 */
function habitsPlannedOn(habits: readonly Habit[], day: ISODate): Habit[] {
  return habits.filter((habit) => {
    const created = localDay(habit.createdAt);
    return isHabitScheduledOn(habit, day) && (created === undefined || created <= day);
  });
}

/**
 * Items of `day` and how many are done: the same numbers as the ProgressCard of Hoje when
 * `day === today` (open tasks due today or overdue, tasks done today, scheduled habits).
 * Past days count what was due or finished on them; future days only what is due.
 */
export function dayPlan(
  tasks: readonly Task[],
  habits: readonly Habit[],
  habitLogs: readonly HabitLog[],
  day: ISODate,
  today: ISODate,
): DayPlan {
  const dayTasks = tasks.filter((task) => isTaskPlannedOn(task, day, today));
  const dayHabits = habitsPlannedOn(habits, day);
  const loggedHabitIds = new Set(
    habitLogs.filter((log) => log.date === day).map((log) => log.habitId),
  );

  const taskDone = dayTasks.filter((task) => task.done).length;
  const habitDone = dayHabits.filter((habit) => loggedHabitIds.has(habit.id)).length;
  const progress = computeProgress([
    ...dayTasks.map((task) => ({ done: task.done })),
    ...dayHabits.map((habit) => ({ done: loggedHabitIds.has(habit.id) })),
  ]);

  return {
    day,
    ...progress,
    taskDone,
    taskTotal: dayTasks.length,
    habitDone,
    habitTotal: dayHabits.length,
  };
}

export interface DailyFocus extends DayPlan {
  remaining: number;
}

/** "Foco do dia": today's plan plus what is left. */
export function dailyFocus(
  tasks: readonly Task[],
  habits: readonly Habit[],
  habitLogs: readonly HabitLog[],
  today: ISODate,
): DailyFocus {
  const plan = dayPlan(tasks, habits, habitLogs, today, today);
  return { ...plan, remaining: Math.max(0, plan.total - plan.done) };
}

// ---------------------------------------------------------------------------
// Week

/**
 * Top-level tasks finished on each of `days`, by the local day of `doneAt`.
 * Tasks without `doneAt` (or still open) are not counted.
 */
export function tasksDoneByDay(
  tasks: readonly Task[],
  days: readonly ISODate[],
): Map<ISODate, Task[]> {
  const result = new Map<ISODate, Task[]>(days.map((day) => [day, []]));
  for (const task of tasks) {
    if (!task.done || task.parentId) continue;
    const day = localDay(task.doneAt);
    if (day !== undefined) result.get(day)?.push(task);
  }
  return result;
}

export type WeekDayKind = "past" | "today" | "future";

export interface WeekDayProgress extends DayPlan {
  kind: WeekDayKind;
  /** Top-level tasks finished that day (by `doneAt`), whatever their due date. */
  completedTasks: number;
}

export interface WeekProgress {
  days: WeekDayProgress[];
  /** Mean `percent` of the past days and today that had items, rounded; null when none had. */
  average: number | null;
}

/**
 * The week that contains `today` (Monday to Sunday), day by day.
 *
 * Known limit: the app keeps no planning history. A past day shows what is still due on it and
 * what was finished on it, not what was planned at the time (a repeating task done on a day has
 * already moved its next occurrence forward).
 */
export function weekProgress(
  tasks: readonly Task[],
  habits: readonly Habit[],
  habitLogs: readonly HabitLog[],
  today: ISODate,
  weekStartsOn: WeekStart = WEEK_STARTS_ON,
): WeekProgress {
  const keys = weekDays(today, weekStartsOn);
  const completed = tasksDoneByDay(tasks, keys);

  const days = keys.map((day): WeekDayProgress => {
    const kind: WeekDayKind = day < today ? "past" : day === today ? "today" : "future";
    return {
      ...dayPlan(tasks, habits, habitLogs, day, today),
      kind,
      completedTasks: completed.get(day)?.length ?? 0,
    };
  });

  const measured = days.filter((day) => day.kind !== "future" && day.total > 0);
  const average =
    measured.length === 0
      ? null
      : Math.round(measured.reduce((sum, day) => sum + day.percent, 0) / measured.length);

  return { days, average };
}

// ---------------------------------------------------------------------------
// Projects

export type ProjectStatusKind = "active" | "done" | "overdue";

/** "done" at 100% (with at least one task), "overdue" when the due date passed, else "active". */
function projectStatus(
  project: Project,
  percent: number,
  total: number,
  today: ISODate,
): ProjectStatusKind {
  if (total > 0 && percent === 100) return "done";
  if (project.dueDate !== undefined && project.dueDate < today) return "overdue";
  return "active";
}

/** Tasks of each project (subtasks included, as on Projetos). */
function tasksByProject(tasks: readonly Task[]): Map<ID, Task[]> {
  const result = new Map<ID, Task[]>();
  for (const task of tasks) {
    if (task.projectId === undefined) continue;
    const list = result.get(task.projectId);
    if (list) list.push(task);
    else result.set(task.projectId, [task]);
  }
  return result;
}

function byDueDateThenName(a: Project, b: Project): number {
  const dueA = a.dueDate ?? "";
  const dueB = b.dueDate ?? "";
  if (dueA !== dueB) return dueA < dueB ? -1 : 1;
  return a.name.localeCompare(b.name, "pt-BR");
}

// Timeline

/** Days the timeline shows, and how many of them come before today in the default window. */
export const TIMELINE_DAYS = 14;
export const TIMELINE_DAYS_BEFORE = 3;
/** Days the ‹ › buttons move the window. */
export const TIMELINE_STEP_DAYS = 7;

/** First day of the timeline window: 3 days before today, moved by `offset` steps of 7 days. */
export function timelineWindowStart(today: ISODate, offset = 0): ISODate {
  return addDaysToKey(today, offset * TIMELINE_STEP_DAYS - TIMELINE_DAYS_BEFORE);
}

export interface TimelineRow {
  projectId: ID;
  name: string;
  dueDate: ISODate;
  /** Local day the bar starts (`createdAt`, or the due date if it was created after it). */
  startDay: ISODate;
  /** Columns from 0 to `days - 1`, both included. */
  startCol: number;
  endCol: number;
  /** The bar starts before the window (draw the left end straight). */
  clippedStart: boolean;
  /** The due date is after the window (no milestone marker in view). */
  clippedEnd: boolean;
  percent: number;
  status: ProjectStatusKind;
}

export interface ProjectTimeline {
  /** The days of the window, one per column. */
  days: ISODate[];
  /** Column of today, or null when today is outside the window. */
  todayCol: number | null;
  /** Active projects with a due date whose bar touches the window, by due date (then name). */
  rows: TimelineRow[];
  /** Active projects with a due date whose bar is entirely before or after the window. */
  outsideCount: number;
  /** Active projects without a due date (they do not fit on the timeline). */
  undatedCount: number;
}

/** Active projects on a window of `days` days starting at `windowStart`, one bar per project. */
export function projectTimeline(
  projects: readonly Project[],
  tasks: readonly Task[],
  today: ISODate,
  windowStart: ISODate,
  days: number = TIMELINE_DAYS,
): ProjectTimeline {
  const windowDays = Array.from({ length: days }, (_, index) => addDaysToKey(windowStart, index));
  const windowEnd = windowDays[windowDays.length - 1] ?? windowStart;
  const todayIndex = windowDays.indexOf(today);
  const projectTasks = tasksByProject(tasks);
  const active = projects.filter((project) => project.status === "active");

  const rows: TimelineRow[] = [];
  let outsideCount = 0;

  for (const project of [...active].sort(byDueDateThenName)) {
    const { dueDate } = project;
    if (dueDate === undefined) continue;
    const created = localDay(project.createdAt) ?? dueDate;
    const startDay = created < dueDate ? created : dueDate;
    if (days <= 0 || dueDate < windowStart || startDay > windowEnd) {
      outsideCount += 1;
      continue;
    }

    const { percent, total } = computeProgress(projectTasks.get(project.id) ?? []);
    const clippedStart = startDay < windowStart;
    const clippedEnd = dueDate > windowEnd;
    rows.push({
      projectId: project.id,
      name: project.name,
      dueDate,
      startDay,
      startCol: clippedStart ? 0 : windowDays.indexOf(startDay),
      endCol: clippedEnd ? days - 1 : windowDays.indexOf(dueDate),
      clippedStart,
      clippedEnd,
      percent,
      status: projectStatus(project, percent, total, today),
    });
  }

  return {
    days: windowDays,
    todayCol: todayIndex === -1 ? null : todayIndex,
    rows,
    outsideCount,
    undatedCount: active.filter((project) => project.dueDate === undefined).length,
  };
}

// In progress ("Em andamento")

const PRIORITY_RANK: Record<Task["priority"], number> = { high: 0, medium: 1, low: 2 };

/** Next open top-level task: earliest due date (undated last), then priority, then oldest. */
function nextTask(tasks: readonly Task[]): Task | undefined {
  return tasks
    .filter((task) => !task.done && !task.parentId)
    .sort((a, b) => {
      const dueA = a.dueDate ?? "￿";
      const dueB = b.dueDate ?? "￿";
      if (dueA !== dueB) return dueA < dueB ? -1 : 1;
      const priority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (priority !== 0) return priority;
      return Date.parse(a.createdAt) - Date.parse(b.createdAt);
    })[0];
}

export interface ActiveProject {
  project: Project;
  done: number;
  total: number;
  percent: number;
  status: ProjectStatusKind;
  /** Next open top-level task of the project, if any. */
  nextTask?: Task;
  /** Open top-level tasks of the project for today (due today or overdue, as in Hoje). */
  todayCount: number;
}

/**
 * Projects of the "Em andamento" card: active ones with the nearest due date first (overdue
 * included), then those without a due date by the most recently updated. At most `limit`.
 */
export function pickActiveProjects(
  projects: readonly Project[],
  tasks: readonly Task[],
  today: ISODate,
  limit = 2,
): ActiveProject[] {
  const active = projects.filter((project) => project.status === "active");
  const dated = active.filter((project) => project.dueDate !== undefined).sort(byDueDateThenName);
  const undated = active
    .filter((project) => project.dueDate === undefined)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const projectTasks = tasksByProject(tasks);

  return [...dated, ...undated].slice(0, Math.max(0, limit)).map((project) => {
    const list = projectTasks.get(project.id) ?? [];
    const progress = computeProgress(list);
    const next = nextTask(list);
    return {
      project,
      ...progress,
      status: projectStatus(project, progress.percent, progress.total, today),
      ...(next ? { nextTask: next } : {}),
      todayCount: list.filter(
        (task) =>
          !task.done && !task.parentId && task.dueDate !== undefined && task.dueDate <= today,
      ).length,
    };
  });
}

// ---------------------------------------------------------------------------
// Month marks ("Mês")

export interface DayMonthMark {
  day: ISODate;
  /** Past day or today with total > 0 and done === total. */
  onTrack: boolean;
  /** An active project's due date falls on this day. */
  milestone: boolean;
}

export interface MonthMarks {
  byDay: Map<ISODate, DayMonthMark>;
  onTrackDays: Set<ISODate>;
  milestoneDays: Set<ISODate>;
}

/**
 * Day marks of the month containing `month` ("YYYY-MM" or any "YYYY-MM-DD"):
 * - `onTrack`: past day or `today` where at least one item was planned and all were completed;
 * - `milestone`: any active project has `dueDate` on that day.
 */
export function monthMarks(
  tasks: readonly Task[],
  habits: readonly Habit[],
  habitLogs: readonly HabitLog[],
  projects: readonly Project[],
  month: ISODate,
  today: ISODate,
): MonthMarks {
  const anchor = month.length === 7 ? `${month}-01` : month;
  const days = monthGrid(anchor)
    .flat()
    .filter((cell) => cell.inMonth)
    .map((cell) => cell.date);

  const milestoneSet = new Set<ISODate>();
  for (const project of projects) {
    if (project.status === "active" && project.dueDate !== undefined) {
      milestoneSet.add(project.dueDate);
    }
  }

  const byDay = new Map<ISODate, DayMonthMark>();
  const onTrackDays = new Set<ISODate>();
  const milestoneDays = new Set<ISODate>();

  for (const day of days) {
    const milestone = milestoneSet.has(day);
    let onTrack = false;
    if (day <= today) {
      const plan = dayPlan(tasks, habits, habitLogs, day, today);
      onTrack = plan.total > 0 && plan.done === plan.total;
    }

    byDay.set(day, { day, onTrack, milestone });
    if (onTrack) onTrackDays.add(day);
    if (milestone) milestoneDays.add(day);
  }

  return { byDay, onTrackDays, milestoneDays };
}
