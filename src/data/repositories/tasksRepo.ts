import { db } from "../db";
import type { ID, ISODate, Task, TaskPriority } from "../types";
import { nextDueDate } from "../../domain/recurrence";
import { newId } from "../../lib/ids";
import { nowIso } from "./clock";

export interface NewTask {
  title: string;
  projectId?: ID;
  parentId?: ID;
  dueDate?: ISODate;
  dueTime?: string;
  remindBefore?: number;
  priority?: TaskPriority;
  notes?: string;
  repeat?: Task["repeat"];
  /** Section of the project; ignored for subtasks and tasks without a project. */
  sectionId?: ID;
}

export async function createTask(input: NewTask): Promise<Task> {
  const now = nowIso();
  const task: Task = {
    id: newId(),
    title: input.title.trim(),
    priority: input.priority ?? "medium",
    done: false,
    createdAt: now,
    updatedAt: now,
    ...definedOnly({
      projectId: input.projectId,
      parentId: input.parentId,
      dueDate: input.dueDate,
      dueTime: input.dueTime,
      remindBefore: input.remindBefore,
      notes: input.notes,
      repeat: input.repeat,
      sectionId: input.projectId && !input.parentId ? input.sectionId : undefined,
    }),
  };
  await db.tasks.add(task);
  return task;
}

export type TaskPatch = Partial<
  Pick<
    Task,
    | "title"
    | "projectId"
    | "sectionId"
    | "dueDate"
    | "dueTime"
    | "remindBefore"
    | "priority"
    | "notes"
    | "repeat"
  >
>;

/**
 * Empty strings clear optional fields (date/time inputs report "" when cleared).
 * Moving a task to another project clears its section, which belonged to the old one.
 */
export async function updateTask(id: ID, patch: TaskPatch): Promise<void> {
  const changes: Record<string, unknown> = { updatedAt: nowIso() };
  if ("projectId" in patch && !("sectionId" in patch)) changes.sectionId = undefined;
  for (const [key, value] of Object.entries(patch)) {
    changes[key] = value === "" && key !== "title" ? undefined : value;
  }
  await db.tasks.update(id, changes);
}

export interface TaskDoneResult {
  /** The next occurrence this completion created, if any (for undo). */
  spawnedId?: ID;
}

/**
 * Marks a task done or not done. Completing a repeating task with a due date
 * creates its next occurrence (once: an equal open task is not duplicated).
 */
export async function setTaskDone(id: ID, done: boolean): Promise<TaskDoneResult> {
  return db.transaction("rw", db.tasks, async (): Promise<TaskDoneResult> => {
    const task = await db.tasks.get(id);
    if (!task || task.done === done) return {};

    const now = nowIso();
    await db.tasks.update(id, { done, doneAt: done ? now : undefined, updatedAt: now });

    if (!done || !task.repeat || !task.dueDate) return {};
    const dueDate = nextDueDate(task.repeat, task.dueDate);
    const alreadyThere = await db.tasks
      .where("dueDate")
      .equals(dueDate)
      .filter(
        (other) => !other.done && other.title === task.title && other.projectId === task.projectId,
      )
      .count();
    if (alreadyThere > 0) return {};

    const next: Task = {
      ...task,
      id: newId(),
      dueDate,
      done: false,
      createdAt: now,
      updatedAt: now,
    };
    delete next.doneAt;
    await db.tasks.add(next);
    return { spawnedId: next.id };
  });
}

/**
 * Undoes a completion: reopens the task and removes the next occurrence it created,
 * unless that one was completed or edited since.
 */
export async function undoTaskDone(id: ID, result: TaskDoneResult): Promise<void> {
  await db.transaction("rw", db.tasks, async () => {
    await setTaskDone(id, false);
    if (!result.spawnedId) return;
    const spawned = await db.tasks.get(result.spawnedId);
    // Edited or completed since then: it is the user's now, keep it.
    if (spawned && !spawned.done && spawned.updatedAt === spawned.createdAt) {
      await db.tasks.delete(spawned.id);
    }
  });
}

/** The due dates tasks had before a reschedule, for `restoreTaskDates` (undo). */
export interface RescheduledTasks {
  /** The date the tasks were moved to. */
  to: ISODate;
  dates: { id: ID; dueDate?: ISODate }[];
}

/** Moves tasks to a new due date (the time stays). Returns the old dates. */
export async function rescheduleTasks(
  ids: readonly ID[],
  dueDate: ISODate,
): Promise<RescheduledTasks> {
  return db.transaction("rw", db.tasks, async () => {
    const tasks = await db.tasks.bulkGet([...ids]);
    const now = nowIso();
    const dates: RescheduledTasks["dates"] = [];
    for (const task of tasks) {
      if (!task) continue;
      dates.push({ id: task.id, dueDate: task.dueDate });
      await db.tasks.update(task.id, { dueDate, updatedAt: now });
    }
    return { to: dueDate, dates };
  });
}

export async function restoreTaskDates(snapshot: RescheduledTasks): Promise<void> {
  await db.transaction("rw", db.tasks, async () => {
    const now = nowIso();
    for (const { id, dueDate } of snapshot.dates) {
      // A date changed elsewhere since the move wins over the undo.
      const task = await db.tasks.get(id);
      if (task?.dueDate !== snapshot.to) continue;
      await db.tasks.update(id, { dueDate, updatedAt: now });
    }
  });
}

/** One task pulled into a day by "Planejar o dia", with the time picked for it (if any). */
export interface DayPlanItem {
  id: ID;
  dueTime?: string;
}

/** What tasks had before "Planejar o dia" moved them, for `undoPlanTasks`. */
export interface PlannedTasks {
  day: ISODate;
  items: { id: ID; dueDate?: ISODate; dueTime?: string; plannedTime?: string }[];
}

/**
 * Moves tasks to `day`. A picked time replaces the task's time; with no pick the time stays.
 * Returns the old date and time of each task.
 */
export async function planTasksForDay(
  items: readonly DayPlanItem[],
  day: ISODate,
): Promise<PlannedTasks> {
  return db.transaction("rw", db.tasks, async () => {
    const now = nowIso();
    const snapshot: PlannedTasks = { day, items: [] };
    for (const item of items) {
      const task = await db.tasks.get(item.id);
      if (!task) continue;
      const plannedTime = item.dueTime ?? task.dueTime;
      snapshot.items.push({
        id: task.id,
        dueDate: task.dueDate,
        dueTime: task.dueTime,
        plannedTime,
      });
      await db.tasks.update(task.id, { dueDate: day, dueTime: plannedTime, updatedAt: now });
    }
    return snapshot;
  });
}

/** Puts back date and time, except on tasks whose date or time changed since the plan. */
export async function undoPlanTasks(snapshot: PlannedTasks): Promise<void> {
  await db.transaction("rw", db.tasks, async () => {
    const now = nowIso();
    for (const { id, dueDate, dueTime, plannedTime } of snapshot.items) {
      const task = await db.tasks.get(id);
      if (task?.dueDate !== snapshot.day || task.dueTime !== plannedTime) continue;
      await db.tasks.update(id, { dueDate, dueTime, updatedAt: now });
    }
  });
}

/** Everything needed to undo a deletion. */
export interface DeletedTasks {
  tasks: Task[];
}

/** Deletes a task and its subtasks. Returns a snapshot for `restoreTasks` (undo). */
export async function deleteTask(id: ID): Promise<DeletedTasks> {
  return db.transaction("rw", db.tasks, async () => {
    const task = await db.tasks.get(id);
    if (!task) return { tasks: [] };
    const subtasks = await db.tasks.where("parentId").equals(id).toArray();
    const tasks = [task, ...subtasks];
    await db.tasks.bulkDelete(tasks.map((item) => item.id));
    return { tasks };
  });
}

export async function restoreTasks(snapshot: DeletedTasks): Promise<void> {
  await db.tasks.bulkPut(snapshot.tasks);
}

/** A task left behind, moved or dropped by the week review. */
export interface WeekReviewChange {
  id: ID;
  choice: "monday" | "undated" | "drop";
}

/** What the week review changed, for `undoWeekReview`. */
export interface ReviewedTasks {
  moved: { id: ID; dueDate?: ISODate; dueTime?: string; newDate?: ISODate; newTime?: string }[];
  dropped: Task[];
}

/**
 * Applies the week review: "monday" moves to `monday` keeping the time, "undated" clears date
 * and time, "drop" deletes the task and its subtasks. A repeating task is only ever moved.
 */
export async function applyWeekReview(
  changes: readonly WeekReviewChange[],
  monday: ISODate,
): Promise<ReviewedTasks> {
  return db.transaction("rw", db.tasks, async () => {
    const now = nowIso();
    const snapshot: ReviewedTasks = { moved: [], dropped: [] };
    for (const change of changes) {
      const task = await db.tasks.get(change.id);
      if (!task) continue;
      if (change.choice === "drop" && !task.repeat) {
        const subtasks = await db.tasks.where("parentId").equals(task.id).toArray();
        snapshot.dropped.push(task, ...subtasks);
        await db.tasks.bulkDelete([task.id, ...subtasks.map((item) => item.id)]);
        continue;
      }
      const undated = change.choice === "undated" && !task.repeat;
      const newDate = undated ? undefined : monday;
      const newTime = undated ? undefined : task.dueTime;
      snapshot.moved.push({
        id: task.id,
        dueDate: task.dueDate,
        dueTime: task.dueTime,
        newDate,
        newTime,
      });
      await db.tasks.update(task.id, { dueDate: newDate, dueTime: newTime, updatedAt: now });
    }
    return snapshot;
  });
}

/** Puts dates back (except where they changed since) and brings dropped tasks back. */
export async function undoWeekReview(snapshot: ReviewedTasks): Promise<void> {
  await db.transaction("rw", db.tasks, async () => {
    const now = nowIso();
    for (const { id, dueDate, dueTime, newDate, newTime } of snapshot.moved) {
      const task = await db.tasks.get(id);
      if (!task || task.dueDate !== newDate || task.dueTime !== newTime) continue;
      await db.tasks.update(id, { dueDate, dueTime, updatedAt: now });
    }
    if (snapshot.dropped.length > 0) await db.tasks.bulkPut(snapshot.dropped);
  });
}

function definedOnly<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== undefined && item !== ""),
  ) as Partial<T>;
}
