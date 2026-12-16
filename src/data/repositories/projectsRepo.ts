import { db } from "../db";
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
import { cleanSectionName, moveSection } from "../../domain/projectSections";
import { buildProjectCopy } from "../../domain/projectTemplate";
import { newId } from "../../lib/ids";
import { nowIso } from "./clock";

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

async function setSections(id: ID, sections: ProjectSection[]): Promise<void> {
  await db.projects.update(id, {
    sections: sections.length > 0 ? sections : undefined,
    updatedAt: nowIso(),
  });
}

/** Adds a section at the end. Returns it, or undefined for a blank name or unknown project. */
export async function addProjectSection(
  projectId: ID,
  name: string,
): Promise<ProjectSection | undefined> {
  const clean = cleanSectionName(name);
  if (!clean) return undefined;
  return db.transaction("rw", db.projects, async () => {
    const project = await db.projects.get(projectId);
    if (!project) return undefined;
    const section: ProjectSection = { id: newId(), name: clean };
    await setSections(projectId, [...(project.sections ?? []), section]);
    return section;
  });
}

/** Renames a section; a blank name leaves it as it is. */
export async function renameProjectSection(
  projectId: ID,
  sectionId: ID,
  name: string,
): Promise<void> {
  const clean = cleanSectionName(name);
  if (!clean) return;
  await db.transaction("rw", db.projects, async () => {
    const project = await db.projects.get(projectId);
    if (!project?.sections) return;
    await setSections(
      projectId,
      project.sections.map((section) =>
        section.id === sectionId ? { ...section, name: clean } : section,
      ),
    );
  });
}

export async function moveProjectSection(projectId: ID, sectionId: ID, delta: -1 | 1) {
  await db.transaction("rw", db.projects, async () => {
    const project = await db.projects.get(projectId);
    if (!project?.sections) return;
    await setSections(projectId, moveSection(project.sections, sectionId, delta));
  });
}

/** Everything needed to undo a section's deletion. */
export interface DeletedSection {
  projectId: ID;
  section: ProjectSection;
  index: number;
  /** Tasks that were in the section (they stay in the project, with no section). */
  taskIds: ID[];
}

/** Deletes a section; its tasks stay in the project without a section. */
export async function deleteProjectSection(
  projectId: ID,
  sectionId: ID,
): Promise<DeletedSection | undefined> {
  return db.transaction("rw", db.projects, db.tasks, async () => {
    const project = await db.projects.get(projectId);
    const sections = project?.sections ?? [];
    const index = sections.findIndex((section) => section.id === sectionId);
    const section = sections[index];
    if (!section) return undefined;
    const tasks = await db.tasks.where("sectionId").equals(sectionId).toArray();
    const now = nowIso();
    for (const task of tasks) {
      await db.tasks.update(task.id, { sectionId: undefined, updatedAt: now });
    }
    await setSections(
      projectId,
      sections.filter((item) => item.id !== sectionId),
    );
    return { projectId, section, index, taskIds: tasks.map((task) => task.id) };
  });
}

/** Puts a deleted section back in its place, with the tasks that are still loose in the project. */
export async function restoreProjectSection(snapshot: DeletedSection): Promise<void> {
  await db.transaction("rw", db.projects, db.tasks, async () => {
    const project = await db.projects.get(snapshot.projectId);
    if (!project) return;
    const sections = [...(project.sections ?? [])];
    sections.splice(Math.min(snapshot.index, sections.length), 0, snapshot.section);
    await setSections(snapshot.projectId, sections);
    const now = nowIso();
    const tasks = await db.tasks.bulkGet(snapshot.taskIds);
    for (const task of tasks) {
      // Moved elsewhere since then: leave it where it is now.
      if (!task || task.projectId !== snapshot.projectId || task.sectionId !== undefined) continue;
      await db.tasks.update(task.id, { sectionId: snapshot.section.id, updatedAt: now });
    }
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
  /** Tasks kept without a project ("unlink"), as they were. */
  unlinkedTasks: Task[];
  /** Notes and habits are always kept, without the project. */
  notes: Note[];
  habits: Habit[];
}

/**
 * Deletes a project. Its tasks (subtasks too) are deleted or kept without a project;
 * its notes and habits are always kept, without the project.
 */
export async function deleteProject(
  id: ID,
  mode: DeleteProjectMode,
): Promise<DeletedProject | undefined> {
  return db.transaction("rw", [db.projects, db.tasks, db.notes, db.habits], async () => {
    const project = await db.projects.get(id);
    if (!project) return undefined;
    const tasks = await db.tasks.where("projectId").equals(id).toArray();
    const notes = await db.notes.where("projectId").equals(id).toArray();
    const habits = await db.habits.filter((habit) => habit.projectId === id).toArray();
    const now = nowIso();

    if (mode === "delete") {
      await db.tasks.bulkDelete(tasks.map((task) => task.id));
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
    };
  });
}

/**
 * Undoes `deleteProject`: the project comes back, deleted tasks come back, and what was
 * unlinked is linked again unless it was given another project since.
 */
export async function restoreProject(snapshot: DeletedProject): Promise<void> {
  await db.transaction("rw", [db.projects, db.tasks, db.notes, db.habits], async () => {
    await db.projects.put(snapshot.project);
    await db.tasks.bulkPut(snapshot.tasks);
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
