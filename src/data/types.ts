/** Domain model. Keep in sync with "Modelo de dados" in CLAUDE.md. */

export type ID = string; // crypto.randomUUID()
export type ISODate = string; // "2026-12-14"
export type ISODateTime = string; // full ISO 8601 timestamp

export type ProjectArea = "faculdade" | "estagio" | "pessoal";
export type ProjectStatus = "active" | "archived";
export type TaskPriority = "low" | "medium" | "high";

export interface Project {
  id: ID;
  name: string;
  area: ProjectArea;
  dueDate?: ISODate;
  status: ProjectStatus;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/**
 * Recurrence for a task. When a repeating task is completed, the next
 * occurrence is computed in `domain/` from this rule.
 */
export type RepeatRule =
  | { type: "daily"; interval: number }
  | { type: "weekly"; interval: number; days: number[] } // 0 = domingo ... 6 = sábado
  | { type: "monthly"; interval: number };

export interface Task {
  id: ID;
  title: string;
  projectId?: ID;
  dueDate?: ISODate;
  dueTime?: string; // "13:00"
  priority: TaskPriority;
  done: boolean;
  doneAt?: ISODateTime;
  notes?: string;
  parentId?: ID;
  repeat?: RepeatRule;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface Note {
  id: ID;
  title: string;
  content: string;
  projectId?: ID;
  pinned: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type HabitSchedule =
  | { type: "daily" }
  | { type: "weekdays"; days: number[] } // 0 = domingo ... 6 = sábado
  | { type: "timesPerWeek"; count: number };

export interface Habit {
  id: ID;
  name: string;
  schedule: HabitSchedule;
  reminderTime?: string; // "07:30"
  /** Optional project the habit belongs to (not indexed: filtered in memory). */
  projectId?: ID;
  archived: boolean;
  createdAt: ISODateTime;
}

/** One record per habit per completed day. */
export interface HabitLog {
  id: ID;
  habitId: ID;
  date: ISODate;
}

export interface CalendarEvent {
  id: ID;
  title: string;
  start: ISODateTime;
  end?: ISODateTime;
  source: "local";
}
