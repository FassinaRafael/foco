import { db } from "../db";
import type { ID, ISODate, Project, ProjectArea, ProjectStatus } from "../types";
import { newId } from "../../lib/ids";
import { nowIso } from "./clock";

export interface NewProject {
  name: string;
  area: ProjectArea;
  dueDate?: ISODate;
}

export async function createProject(input: NewProject): Promise<Project> {
  const now = nowIso();
  const project: Project = {
    id: newId(),
    name: input.name.trim(),
    area: input.area,
    status: "active",
    createdAt: now,
    updatedAt: now,
    ...(input.dueDate ? { dueDate: input.dueDate } : {}),
  };
  await db.projects.add(project);
  return project;
}

export type ProjectPatch = Partial<Pick<Project, "name" | "area" | "dueDate" | "status">>;

export async function updateProject(id: ID, patch: ProjectPatch): Promise<void> {
  await db.projects.update(id, { ...patch, updatedAt: nowIso() });
}

export async function setProjectStatus(id: ID, status: ProjectStatus): Promise<void> {
  await updateProject(id, { status });
}
