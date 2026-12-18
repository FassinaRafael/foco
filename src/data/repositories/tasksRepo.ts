import { db } from "../db";
import type { ID, ISODate, Task, TaskPriority } from "../types";
import { nextDueDate } from "../../domain/recurrence";
import { newId } from "../../lib/ids";
import { setLinkedItemChecked } from "../../lib/noteTaskLinks";
import type { StoredAttachment } from "../../lib/attachmentsZip";
import { removeAttachmentsOfTasks, restoreAttachments } from "./attachmentsRepo";
import { nowIso } from "./clock";
import { markRestored } from "../../lib/recentlyRestored";

export interface NewTask {
  /** Id made beforehand (a note links its checklist item before the task is saved). */
  id?: ID;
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
  /** Note whose checklist item becomes this task. */
  noteId?: ID;
}

export async function createTask(input: NewTask): Promise<Task> {
  const now = nowIso();
  const task: Task = {
    id: input.id ?? newId(),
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
      noteId: input.noteId,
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
    | "minutes"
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
  // A date or time set by hand is the person's: the foco no longer moves it.
  if ("dueDate" in patch || "dueTime" in patch) changes.fitted = undefined;
  await db.tasks.update(id, changes);
}

export interface TaskDoneResult {
  /** The next occurrence this completion created, if any (for undo). */
  spawnedId?: ID;
}

/**
 * Ticks or unticks the checklist item a task came from, in its note. Not an edit of the note: its
 * `updatedAt` stays.
 */
async function syncLinkedNoteItem(task: Task, done: boolean): Promise<void> {
  if (!task.noteId) return;
  const note = await db.notes.get(task.noteId);
  if (!note) return;
  const content = setLinkedItemChecked(note.content, task.id, done);
  if (content !== note.content) await db.notes.update(note.id, { content });
}

/**
 * Marks a task done or not done. Completing a repeating task with a due date
 * creates its next occurrence (once: an equal open task is not duplicated).
 * A task made from a note's checklist item ticks or unticks that item too.
 */
export async function setTaskDone(id: ID, done: boolean): Promise<TaskDoneResult> {
  return db.transaction("rw", [db.tasks, db.notes], async (): Promise<TaskDoneResult> => {
    const task = await db.tasks.get(id);
    if (!task || task.done === done) return {};

    const now = nowIso();
    await db.tasks.update(id, { done, doneAt: done ? now : undefined, updatedAt: now });
    await syncLinkedNoteItem(task, done);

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
    // The next occurrence keeps the time as the person's, not as one the foco fitted.
    delete next.fitted;
    await db.tasks.add(next);
    return { spawnedId: next.id };
  });
}

/**
 * Undoes a completion: reopens the task and removes the next occurrence it created,
 * unless that one was completed or edited since.
 */
export async function undoTaskDone(id: ID, result: TaskDoneResult): Promise<void> {
  markRestored([id]);
  await db.transaction("rw", [db.tasks, db.notes], async () => {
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
  markRestored(snapshot.dates.map((item) => item.id));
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
  /** Leaves the task with no time on the day (its old time goes). */
  noTime?: boolean;
  /** How long it takes; saved on the task. */
  minutes?: number;
  /** "Encaixar no dia" picked the time: the foco may move it if the day runs late. */
  fitted?: boolean;
}

/** What tasks had before "Planejar o dia" moved them, for `undoPlanTasks`. */
export interface PlannedTasks {
  day: ISODate;
  items: {
    id: ID;
    dueDate?: ISODate;
    dueTime?: string;
    minutes?: number;
    fitted?: ISODate;
    plannedTime?: string;
  }[];
}

/**
 * Moves tasks to `day`. A picked time replaces the task's time; with no pick the time stays.
 * A fitted item also saves its duration and marks the time as the foco's.
 * Returns the old date, time, duration and mark of each task.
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
      const plannedTime = item.noTime ? undefined : (item.dueTime ?? task.dueTime);
      snapshot.items.push({
        id: task.id,
        dueDate: task.dueDate,
        dueTime: task.dueTime,
        minutes: task.minutes,
        fitted: task.fitted,
        plannedTime,
      });
      const changes: Partial<Task> = { dueDate: day, dueTime: plannedTime, updatedAt: now };
      if (item.minutes !== undefined) changes.minutes = item.minutes;
      // A picked time is the foco's only when "Encaixar no dia" chose it.
      if (item.fitted) changes.fitted = day;
      else if (item.dueTime !== undefined || item.noTime) changes.fitted = undefined;
      await db.tasks.update(task.id, changes);
    }
    return snapshot;
  });
}

/** Puts back date, time and duration, except on tasks whose date or time changed since the plan. */
export async function undoPlanTasks(snapshot: PlannedTasks): Promise<void> {
  markRestored(snapshot.items.map((item) => item.id));
  await db.transaction("rw", db.tasks, async () => {
    const now = nowIso();
    for (const { id, dueDate, dueTime, minutes, fitted, plannedTime } of snapshot.items) {
      const task = await db.tasks.get(id);
      if (task?.dueDate !== snapshot.day || task.dueTime !== plannedTime) continue;
      await db.tasks.update(id, { dueDate, dueTime, minutes, fitted, updatedAt: now });
    }
  });
}

/** A new time for a task the foco fitted, when the day ran late. */
export interface FitMove {
  id: ID;
  from: string;
  to: string;
}

/**
 * Moves fitted tasks of `day` to new times. A task whose time or mark changed since the plan
 * was made is left alone. Returns the moves that were made.
 */
export async function applyRefit(moves: readonly FitMove[], day: ISODate): Promise<FitMove[]> {
  return db.transaction("rw", db.tasks, async () => {
    const now = nowIso();
    const applied: FitMove[] = [];
    for (const move of moves) {
      const task = await db.tasks.get(move.id);
      if (!task || task.done || task.fitted !== day || task.dueDate !== day) continue;
      if (task.dueTime !== move.from) continue;
      await db.tasks.update(move.id, { dueTime: move.to, updatedAt: now });
      applied.push(move);
    }
    return applied;
  });
}

/** Puts fitted tasks back at their times from before a refit, unless moved again since. */
export async function undoRefit(moves: readonly FitMove[], day: ISODate): Promise<void> {
  markRestored(moves.map((move) => move.id));
  await db.transaction("rw", db.tasks, async () => {
    const now = nowIso();
    for (const move of moves) {
      const task = await db.tasks.get(move.id);
      if (!task || task.fitted !== day || task.dueDate !== day || task.dueTime !== move.to)
        continue;
      await db.tasks.update(move.id, { dueTime: move.from, updatedAt: now });
    }
  });
}

/** What fitted tasks had before "Amanhã" or "Tirar o horário", for `restoreUnfitTasks`. */
export interface UnfitTasks {
  items: { id: ID; dueDate?: ISODate; dueTime?: string; fitted?: ISODate }[];
  /** The date the tasks were left on. */
  to?: ISODate;
}

/**
 * Takes the time off tasks the foco couldn't fit: they stay on their day with no time, or move
 * to `dueDate` (tomorrow) with no time. Their duration stays.
 */
export async function unfitTasks(ids: readonly ID[], dueDate?: ISODate): Promise<UnfitTasks> {
  return db.transaction("rw", db.tasks, async () => {
    const now = nowIso();
    const snapshot: UnfitTasks = { items: [] };
    for (const id of ids) {
      const task = await db.tasks.get(id);
      if (!task) continue;
      snapshot.items.push({
        id,
        dueDate: task.dueDate,
        dueTime: task.dueTime,
        fitted: task.fitted,
      });
      const to = dueDate ?? task.dueDate;
      snapshot.to = to;
      await db.tasks.update(id, {
        dueDate: to,
        dueTime: undefined,
        fitted: undefined,
        updatedAt: now,
      });
    }
    return snapshot;
  });
}

export async function restoreUnfitTasks(snapshot: UnfitTasks): Promise<void> {
  markRestored(snapshot.items.map((item) => item.id));
  await db.transaction("rw", db.tasks, async () => {
    const now = nowIso();
    for (const { id, dueDate, dueTime, fitted } of snapshot.items) {
      const task = await db.tasks.get(id);
      // A time or date set since then wins over the undo.
      if (!task || task.dueTime !== undefined || task.dueDate !== snapshot.to) continue;
      await db.tasks.update(id, { dueDate, dueTime, fitted, updatedAt: now });
    }
  });
}

/** Everything needed to undo a deletion. */
export interface DeletedTasks {
  tasks: Task[];
  /** Files that were attached to these tasks; they come back with them. */
  attachments?: StoredAttachment[];
}

/** Deletes a task with its subtasks and their attachments; returns them for undo. */
export async function deleteTask(id: ID): Promise<DeletedTasks> {
  return db.transaction("rw", db.tasks, db.attachments, db.attachmentFiles, async () => {
    const task = await db.tasks.get(id);
    if (!task) return { tasks: [] };
    const subtasks = await db.tasks.where("parentId").equals(id).toArray();
    const tasks = [task, ...subtasks];
    const ids = tasks.map((item) => item.id);
    await db.tasks.bulkDelete(ids);
    const attachments = await removeAttachmentsOfTasks(ids);
    return attachments.length > 0 ? { tasks, attachments } : { tasks };
  });
}

export async function restoreTasks(snapshot: DeletedTasks): Promise<void> {
  // Marked first: the live lists re-render as soon as the rows are back.
  markRestored(snapshot.tasks.map((task) => task.id));
  await db.transaction("rw", db.tasks, db.attachments, db.attachmentFiles, async () => {
    await db.tasks.bulkPut(snapshot.tasks);
    await restoreAttachments(snapshot.attachments ?? []);
  });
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
  /** Files of the dropped tasks; they come back with them. */
  attachments?: StoredAttachment[];
}

/**
 * Applies the week review: "monday" moves to `monday` keeping the time, "undated" clears date
 * and time, "drop" deletes the task and its subtasks. A repeating task is only ever moved.
 */
export async function applyWeekReview(
  changes: readonly WeekReviewChange[],
  monday: ISODate,
): Promise<ReviewedTasks> {
  return db.transaction("rw", db.tasks, db.attachments, db.attachmentFiles, async () => {
    const now = nowIso();
    const snapshot: ReviewedTasks = { moved: [], dropped: [] };
    for (const change of changes) {
      const task = await db.tasks.get(change.id);
      if (!task) continue;
      if (change.choice === "drop" && !task.repeat) {
        const subtasks = await db.tasks.where("parentId").equals(task.id).toArray();
        snapshot.dropped.push(task, ...subtasks);
        const ids = [task.id, ...subtasks.map((item) => item.id)];
        await db.tasks.bulkDelete(ids);
        const attachments = await removeAttachmentsOfTasks(ids);
        if (attachments.length > 0) {
          snapshot.attachments = [...(snapshot.attachments ?? []), ...attachments];
        }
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
  markRestored(snapshot.moved.map((item) => item.id));
  await db.transaction("rw", db.tasks, db.attachments, db.attachmentFiles, async () => {
    const now = nowIso();
    for (const { id, dueDate, dueTime, newDate, newTime } of snapshot.moved) {
      const task = await db.tasks.get(id);
      if (!task || task.dueDate !== newDate || task.dueTime !== newTime) continue;
      await db.tasks.update(id, { dueDate, dueTime, updatedAt: now });
    }
    if (snapshot.dropped.length > 0) {
      markRestored(snapshot.dropped.map((task) => task.id));
      await db.tasks.bulkPut(snapshot.dropped);
    }
    await restoreAttachments(snapshot.attachments ?? []);
  });
}

function definedOnly<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== undefined && item !== ""),
  ) as Partial<T>;
}
