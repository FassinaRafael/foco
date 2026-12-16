import type { ID, ProjectSection } from "../data/types";

/**
 * Sections inside a project. A task's `sectionId` that no longer matches a section of its
 * project reads as "no section", so deleting a section never hides tasks.
 */

export interface SectionGroup<T> {
  /** Absent: the tasks with no section (shown first, without a header). */
  section?: ProjectSection;
  tasks: T[];
}

/**
 * Splits tasks by section, keeping their order: first the tasks with no section, then one
 * group per section in the project's order (empty sections included, so they can be filled).
 * The "no section" group is left out when it is empty and the project has sections.
 */
export function groupTasksBySection<T extends { sectionId?: ID }>(
  sections: readonly ProjectSection[] | undefined,
  tasks: readonly T[],
): SectionGroup<T>[] {
  const list = sections ?? [];
  const known = new Set(list.map((section) => section.id));
  const loose: T[] = [];
  const bySection = new Map<ID, T[]>();
  for (const task of tasks) {
    if (task.sectionId !== undefined && known.has(task.sectionId)) {
      const group = bySection.get(task.sectionId);
      if (group) group.push(task);
      else bySection.set(task.sectionId, [task]);
    } else {
      loose.push(task);
    }
  }
  const groups: SectionGroup<T>[] = [];
  if (loose.length > 0 || list.length === 0) groups.push({ tasks: loose });
  for (const section of list) groups.push({ section, tasks: bySection.get(section.id) ?? [] });
  return groups;
}

/** Moves a section up (`-1`) or down (`+1`); out of range leaves the order as it is. */
export function moveSection(
  sections: readonly ProjectSection[],
  id: ID,
  delta: -1 | 1,
): ProjectSection[] {
  const index = sections.findIndex((section) => section.id === id);
  const target = index + delta;
  if (index < 0 || target < 0 || target >= sections.length) return [...sections];
  const next = [...sections];
  const [moved] = next.splice(index, 1);
  if (moved) next.splice(target, 0, moved);
  return next;
}

/** Trimmed section name, or undefined when nothing is left. */
export function cleanSectionName(name: string): string | undefined {
  const trimmed = name.trim().replace(/\s+/g, " ");
  return trimmed.length > 0 ? trimmed : undefined;
}

/** The section a task can belong to: only a known section of its project. */
export function validSectionId(
  sections: readonly ProjectSection[] | undefined,
  sectionId: ID | undefined,
): ID | undefined {
  if (sectionId === undefined) return undefined;
  return sections?.some((section) => section.id === sectionId) ? sectionId : undefined;
}
