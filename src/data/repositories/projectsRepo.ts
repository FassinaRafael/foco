import { db } from "../db";
import type { StoredAttachment } from "../../lib/attachmentsZip";
import {
  removeAttachmentsOfProject,
  removeAttachmentsOfTasks,
  restoreAttachments,
} from "./attachmentsRepo";
import type {
  Habit,
  ID,
  ISODate,
  Note,
  Project,
  ProjectArea,
  ProjectSection,
  ProjectStatus,
  Task,
} from "../types";
import type { ProjectIcon } from "../../domain/projectIcons";
import { cleanSectionName } from "../../domain/projectSections";
import { buildProjectCopy } from "../../domain/projectTemplate";
import { newId } from "../../lib/ids";
import { nowIso } from "./clock";
import { markRestored } from "../../lib/recentlyRestored";

export interface NewProject {
  name: string;
  area: ProjectArea;
  dueDate?: ISODate;
  description?: string;
  icon?: ProjectIcon;
}

export async function createProject(input: NewProject): Promise<Project> {
  const now = nowIso();
  const description = input.description?.trim();
  const project: Project = {
    id: newId(),
    name: input.name.trim(),
    area: input.area,
    status: "active",
    createdAt: now,
    updatedAt: now,
    ...(input.dueDate ? { dueDate: input.dueDate } : {}),
    ...(description ? { description } : {}),
    ...(input.icon ? { icon: input.icon } : {}),
  };
  await db.projects.add(project);
  return project;
}

export type ProjectPatch = Partial<
  Pick<Project, "name" | "area" | "dueDate" | "status" | "description" | "icon">
>;

/** An empty description clears it. */
export async function updateProject(id: ID, patch: ProjectPatch): Promise<void> {
  const changes: ProjectPatch & { updatedAt: string } = { ...patch, updatedAt: nowIso() };
  if ("description" in patch) {
    const description = patch.description?.trim();
    changes.description = description ? description : undefined;
  }
  await db.projects.update(id, changes);
}

export async function setProjectStatus(id: ID, status: ProjectStatus): Promise<void> {
  await updateProject(id, { status });
}

// ---------------------------------------------------------------- sections

/**
 * Saves the project's sections as edited in its form (order, names, new and removed ones).
 * Blank names are dropped. Tasks of a removed section stay in the project, with no section.
 */
export async function setProjectSections(
  projectId: ID,
  sections: readonly ProjectSection[],
): Promise<void> {
  const clean: ProjectSection[] = [];
  for (const section of sections) {
    const name = cleanSectionName(section.name);
    if (name) clean.push({ id: section.id, name });
  }
  await db.transaction("rw", db.projects, db.tasks, async () => {
    const project = await db.projects.get(projectId);
    if (!project) return;
    const kept = new Set(clean.map((section) => section.id));
    const removed = (project.sections ?? []).filter((section) => !kept.has(section.id));
    const now = nowIso();
    for (const section of removed) {
      const tasks = await db.tasks.where("sectionId").equals(section.id).toArray();
      for (const task of tasks) {
        await db.tasks.update(task.id, { sectionId: undefined, updatedAt: now });
      }
    }
    await db.projects.update(projectId, {
      sections: clean.length > 0 ? clean : undefined,
      updatedAt: now,
    });
  });
}

// ---------------------------------------------------------------- copy and delete

/** Duplicates a project as a template (see `buildProjectCopy`). Returns the copy. */
export async function duplicateProject(id: ID): Promise<Project | undefined> {
  return db.transaction("rw", db.projects, db.tasks, async () => {
    const project = await db.projects.get(id);
    if (!project) return undefined;
    const tasks = await db.tasks.where("projectId").equals(id).toArray();
    const copy = buildProjectCopy(project, tasks, { now: nowIso(), newId });
    await db.projects.add(copy.project);
    await db.tasks.bulkAdd(copy.tasks);
    return copy.project;
  });
}

/** What happens to the project's tasks: deleted with it, or kept without a project. */
export type DeleteProjectMode = "delete" | "unlink";

/** Everything needed to undo a project's deletion. */
export interface DeletedProject {
  project: Project;
  /** Tasks deleted with the project ("delete"). */
  tasks: Task[];
  /** Files of the deleted tasks and the project's own files; they come back with them. */
  attachments?: StoredAttachment[];
  /** Tasks kept without a project ("unlink"), as they were. */
  unlinkedTasks: Task[];
  /** Notes and habits are always kept, without the project. */
  notes: Note[];
  habits: Habit[];
}

/**
 * Deletes a project. Its tasks (subtasks too) are deleted or kept without a project;
 * its notes and habits are always kept, without the project. The project's own files go with it.
 */
export async function deleteProject(
  id: ID,
  mode: DeleteProjectMode,
): Promise<DeletedProject | undefined> {
  const tables = [db.projects, db.tasks, db.notes, db.habits, db.attachments, db.attachmentFiles];
  return db.transaction("rw", tables, async () => {
    const project = await db.projects.get(id);
    if (!project) return undefined;
    const tasks = await db.tasks.where("projectId").equals(id).toArray();
    const notes = await db.notes.where("projectId").equals(id).toArray();
    const habits = await db.habits.filter((habit) => habit.projectId === id).toArray();
    const now = nowIso();

    const attachments: StoredAttachment[] = await removeAttachmentsOfProject(id);
    if (mode === "delete") {
      const ids = tasks.map((task) => task.id);
      await db.tasks.bulkDelete(ids);
      attachments.push(...(await removeAttachmentsOfTasks(ids)));
    } else {
      for (const task of tasks) {
        await db.tasks.update(task.id, {
          projectId: undefined,
          sectionId: undefined,
          updatedAt: now,
        });
      }
    }
    for (const note of notes) {
      await db.notes.update(note.id, { projectId: undefined, updatedAt: now });
    }
    for (const habit of habits) {
      await db.habits.update(habit.id, { projectId: undefined });
    }
    await db.projects.delete(id);

    return {
      project,
      tasks: mode === "delete" ? tasks : [],
      unlinkedTasks: mode === "unlink" ? tasks : [],
      notes,
      habits,
      ...(attachments.length > 0 ? { attachments } : {}),
    };
  });
}

/**
 * Undoes `deleteProject`: the project comes back, deleted tasks come back, and what was
 * unlinked is linked again unless it was given another project since.
 */
export async function restoreProject(snapshot: DeletedProject): Promise<void> {
  markRestored([snapshot.project.id, ...snapshot.tasks.map((task) => task.id)]);
  const tables = [db.projects, db.tasks, db.notes, db.habits, db.attachments, db.attachmentFiles];
  await db.transaction("rw", tables, async () => {
    await db.projects.put(snapshot.project);
    await db.tasks.bulkPut(snapshot.tasks);
    await restoreAttachments(snapshot.attachments ?? []);
    const id = snapshot.project.id;
    for (const before of snapshot.unlinkedTasks) {
      const task = await db.tasks.get(before.id);
      if (!task || task.projectId !== undefined) continue;
      await db.tasks.update(task.id, {
        projectId: id,
        ...(before.sectionId ? { sectionId: before.sectionId } : {}),
      });
    }
    for (const before of snapshot.notes) {
      const note = await db.notes.get(before.id);
      if (note && note.projectId === undefined) await db.notes.update(note.id, { projectId: id });
    }
    for (const before of snapshot.habits) {
      const habit = await db.habits.get(before.id);
      if (habit && habit.projectId === undefined)
        await db.habits.update(habit.id, { projectId: id });
    }
  });
}
