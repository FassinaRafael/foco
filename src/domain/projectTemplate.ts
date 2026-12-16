import type { ID, ISODateTime, Project, Task } from "../data/types";

/**
 * "Duplicar projeto" as a template: a new active project with the same area, description,
 * icon and sections, and every task (subtasks too) open again without dates.
 */

export interface ProjectCopy {
  project: Project;
  tasks: Task[];
}

export interface ProjectCopyOptions {
  now: ISODateTime;
  newId: () => ID;
}

/** Name of the copy: "Compiladores" becomes "Compiladores (cópia)". */
export function copyProjectName(name: string): string {
  return `${name} (cópia)`;
}

/**
 * Builds the copy. Tasks keep title, priority, notes and section; dates, time, repetition
 * (it needs a date) and completion are dropped. `createdAt` keeps the original order, one
 * millisecond apart, so ties in the project's task order fall the same way.
 */
export function buildProjectCopy(
  project: Project,
  tasks: readonly Task[],
  { now, newId }: ProjectCopyOptions,
): ProjectCopy {
  const sectionIds = new Map<ID, ID>();
  const sections = project.sections?.map((section) => {
    const id = newId();
    sectionIds.set(section.id, id);
    return { id, name: section.name };
  });

  const copy: Project = {
    id: newId(),
    name: copyProjectName(project.name),
    area: project.area,
    status: "active",
    createdAt: now,
    updatedAt: now,
    ...(project.description ? { description: project.description } : {}),
    ...(project.icon ? { icon: project.icon } : {}),
    ...(sections && sections.length > 0 ? { sections } : {}),
  };

  const own = tasks
    .filter((task) => task.projectId === project.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
  const taskIds = new Map<ID, ID>(own.map((task) => [task.id, newId()]));
  const base = Date.parse(now);

  const copiedTasks = own.map((task, index): Task => {
    const createdAt = new Date(base + index).toISOString();
    const parentId = task.parentId === undefined ? undefined : taskIds.get(task.parentId);
    const sectionId = task.sectionId === undefined ? undefined : sectionIds.get(task.sectionId);
    return {
      id: taskIds.get(task.id) ?? newId(),
      title: task.title,
      projectId: copy.id,
      priority: task.priority,
      done: false,
      createdAt,
      updatedAt: createdAt,
      ...(task.notes ? { notes: task.notes } : {}),
      ...(parentId ? { parentId } : {}),
      ...(sectionId && !parentId ? { sectionId } : {}),
    };
  });

  return { project: copy, tasks: copiedTasks };
}
