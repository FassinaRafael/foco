import type { ISODate, Project } from "../data/types";
import type { Progress } from "./progress";

/**
 * How a project's deadline reads on Projetos and in the project detail:
 * - "archived": archived project (its date is only informative);
 * - "none": active project without a due date;
 * - "delivered": every task done (at least one), whatever the date;
 * - "urgent": still open and due today or already past;
 * - "upcoming": still open and due later.
 */
export type ProjectDeadlineKind = "archived" | "none" | "delivered" | "urgent" | "upcoming";

/** A project counts as delivered at 100% with at least one task (as on /painel). */
export function isProjectDelivered(progress: Progress): boolean {
  return progress.total > 0 && progress.done >= progress.total;
}

export function projectDeadline(
  project: Pick<Project, "status" | "dueDate">,
  progress: Progress,
  today: ISODate,
): ProjectDeadlineKind {
  if (project.status === "archived") return "archived";
  if (project.dueDate === undefined) return "none";
  if (isProjectDelivered(progress)) return "delivered";
  return project.dueDate <= today ? "urgent" : "upcoming";
}
