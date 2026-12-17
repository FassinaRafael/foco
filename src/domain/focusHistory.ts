import type { FocusRecord, ID, ISODate, Project } from "../data/types";
import { weekDays } from "./calendar";
import { toDateKey } from "../lib/dates";

export interface FocusDay {
  date: ISODate;
  minutes: number;
}

export interface FocusProjectTotal {
  /** Absent for "Sem projeto". */
  projectId?: ID;
  name: string;
  minutes: number;
}

export interface FocusWeek {
  totalMinutes: number;
  /** Monday to Sunday. */
  days: FocusDay[];
  /** Most focused first; at most `topProjects` named, the rest counted as "Sem projeto". */
  projects: FocusProjectTotal[];
}

export const NO_PROJECT_LABEL = "Sem projeto";

/** The week (Monday–Sunday) around `today`: minutes per day and by project. */
export function focusWeek(
  records: readonly FocusRecord[],
  projects: readonly Pick<Project, "id" | "name">[],
  today: ISODate,
  topProjects = 3,
): FocusWeek {
  const days = weekDays(today).map((date) => ({ date, minutes: 0 }));
  const byDay = new Map(days.map((day) => [day.date, day]));
  const byProject = new Map<ID | undefined, number>();

  for (const record of records) {
    const day = byDay.get(toDateKey(new Date(record.startedAt)));
    if (!day) continue;
    day.minutes += record.minutes;
    byProject.set(record.projectId, (byProject.get(record.projectId) ?? 0) + record.minutes);
  }

  const names = new Map(projects.map((project) => [project.id, project.name]));
  const named = [...byProject]
    .filter((entry): entry is [ID, number] => entry[0] !== undefined && names.has(entry[0]))
    .sort((a, b) => b[1] - a[1]);
  const top = named.slice(0, topProjects);
  const shown = new Set(top.map(([id]) => id));
  const rest = [...byProject]
    .filter(([id]) => id === undefined || !shown.has(id))
    .reduce((sum, [, minutes]) => sum + minutes, 0);

  return {
    totalMinutes: days.reduce((sum, day) => sum + day.minutes, 0),
    days,
    projects: [
      ...top.map(([projectId, minutes]) => ({
        projectId,
        name: names.get(projectId) ?? "",
        minutes,
      })),
      ...(rest > 0 ? [{ name: NO_PROJECT_LABEL, minutes: rest }] : []),
    ],
  };
}
