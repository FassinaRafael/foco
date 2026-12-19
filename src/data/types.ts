/** Domain model. Keep in sync with "Modelo de dados" in CLAUDE.md. */

import type { ProjectIcon } from "../domain/projectIcons";

export type ID = string; // crypto.randomUUID()
export type ISODate = string; // "2026-12-14"
export type ISODateTime = string; // full ISO 8601 timestamp

/** Id of an `Area`. The default areas keep their old ids: "faculdade", "estagio", "pessoal". */
export type ProjectArea = ID;
export type ProjectStatus = "active" | "archived";
export type TaskPriority = "low" | "medium" | "high";

/** A group of projects (Faculdade, Estágio, Pessoal or one the user created). */
export interface Area {
  id: ID;
  name: string;
  /** Areas are listed in creation order. */
  createdAt: ISODateTime;
}

/** A group of tasks inside a project ("Pesquisa", "Entrega 1"); kept in display order. */
export interface ProjectSection {
  id: ID;
  name: string;
}

export interface Project {
  id: ID;
  name: string;
  area: ProjectArea;
  dueDate?: ISODate;
  status: ProjectStatus;
  /** Goal or short description, plain text. */
  description?: string;
  /** Absent: the default folder icon. */
  icon?: ProjectIcon;
  /** Sections in display order; absent or empty means no sections. */
  sections?: ProjectSection[];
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
  /** Minutes before dueTime to send a reminder (0 = at the time); absent = no reminder. */
  remindBefore?: number;
  priority: TaskPriority;
  done: boolean;
  doneAt?: ISODateTime;
  notes?: string;
  parentId?: ID;
  repeat?: RepeatRule;
  /** Section of the task's project (top-level tasks only); unknown ids read as no section. */
  sectionId?: ID;
  /** Note whose checklist item became this task (the item carries the task id). */
  noteId?: ID;
  /** How long the task takes, in minutes; absent = 30 min on the plan. */
  minutes?: number;
  /**
   * The day "Encaixar no dia" gave this task its time. While it is today, the foco may move the
   * time when the day runs late; setting a time or date by hand removes it.
   */
  fitted?: ISODate;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type NoteFormat = "html";

export interface Note {
  id: ID;
  title: string;
  content: string;
  /** "html" = rich text from the note editor; absent = plain text (notes made before it). */
  format?: NoteFormat;
  projectId?: ID;
  /** Day this note is the day note of ("Nota do dia"); absent = a plain note. Not indexed. */
  day?: ISODate;
  pinned: boolean;
  /** When the note went to the trash; absent = not in the trash. Erased for good after 30 days. */
  deletedAt?: ISODateTime;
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
  /** Daily amount to reach ("8 copos"). Absent: a plain done / not done habit. */
  goal?: HabitGoal;
  /** Optional project the habit belongs to (not indexed: filtered in memory). */
  projectId?: ID;
  /**
   * Days moved to another day just once ("academia de sexta vai para sábado"). Only for
   * "dias da semana" habits; rules in `domain/habitMoves.ts`. Not indexed; absent = none.
   */
  moves?: HabitMove[];
  archived: boolean;
  createdAt: ISODateTime;
}

/** One scheduled day of a habit moved to another day, just that time. */
export interface HabitMove {
  /** The day on the habit's schedule that was moved away. */
  from: ISODate;
  /** The day it went to; counts as a scheduled day. */
  to: ISODate;
}

export interface HabitGoal {
  /** 2–999 per day. */
  amount: number;
  /** "copos", "páginas"; optional. */
  unit?: string;
}

/**
 * Count of a habit with a goal on one day, partial or not (one per habit per day).
 * The day is done (has a HabitLog) when `count >= goal.amount`; habitsRepo keeps both in step.
 */
export interface HabitCount {
  id: ID;
  habitId: ID;
  date: ISODate;
  count: number;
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
  /** All day: `start` is local midnight of its day, with no end. */
  allDay?: true;
  source: "local";
  /**
   * Repeats from the day of `start` on (same time each day). The days are computed in
   * `domain/eventRepeat.ts`, never stored.
   */
  repeat?: RepeatRule;
  /** Last day of the repetition (included). */
  repeatUntil?: ISODate;
  /** Days of the repetition removed one by one ("Só neste dia"). */
  skipDates?: ISODate[];
  /**
   * Habit this block was reserved for ("Academia"). Not indexed. A deleted habit leaves the
   * event as an ordinary one.
   */
  habitId?: ID;
  /**
   * Set on a one-day event that a habit move took to another day: `from` is the habit's
   * original day; `seriesId` is the repeating event whose day `from` was skipped for it (the
   * event is then a copy of that day). Not indexed.
   */
  habitMove?: { from: ISODate; seriesId?: ID };
  /**
   * Only on a computed occurrence of a repeating event: the stored event's id. The
   * occurrence's own `id` is `<seriesId>~<day>`. Never stored.
   */
  seriesId?: ID;
}

/** A finished focus session, kept for the history on the Painel. */
export interface FocusRecord {
  /** The session's id. */
  id: ID;
  title: string;
  taskId?: ID;
  eventId?: ID;
  /** Project of the task when the session ended. */
  projectId?: ID;
  startedAt: ISODateTime;
  endedAt: ISODateTime;
  /** Minutes actually focused (pauses left out), at least 1. */
  minutes: number;
}

/**
 * A file attached to a task or subtask, a project or a note. Only the description lives here;
 * the bytes are in `AttachmentFile` (same id), so lists and counts never load the files.
 * Exactly one of `taskId`, `projectId` and `noteId` is set (see `AttachmentOwner`).
 */
export interface Attachment {
  id: ID;
  /** The task or subtask it is attached to. */
  taskId?: ID;
  /** The project it is attached to (the project's own files, not its tasks'). */
  projectId?: ID;
  /** The note it is attached to (a day note too). */
  noteId?: ID;
  /** File name as shown ("Quadro da aula.jpg"). A shrunk photo ends in ".jpg". */
  name: string;
  /** MIME type ("image/jpeg", "application/pdf"); "" when the browser gave none. */
  type: string;
  /** Size in bytes of what is stored (after a photo is shrunk). */
  size: number;
  createdAt: ISODateTime;
}

/** What an attachment belongs to: a task (or subtask), a project or a note. */
export type AttachmentOwner = { taskId: ID } | { projectId: ID } | { noteId: ID };

/** The bytes of an attachment. Stored as an ArrayBuffer, which every IndexedDB keeps. */
export interface AttachmentFile {
  /** Same id as its `Attachment`. */
  id: ID;
  data: ArrayBuffer;
}

/**
 * v8: where a note went in the Obsidian vault (spec `docs/specs/2026-12-19-obsidian-vault.md`).
 * One per note, with the note's id. The GitHub key is not here: it stays in the device's
 * `localStorage` and out of the backup.
 */
export interface VaultLink {
  /** Same id as the note. */
  id: ID;
  /** File in the vault ("01_Inbox/Ideias.md", "05_Journal/2026-12-19.md"), fixed after the first send. */
  path: string;
  /** Version (git blob sha) of the file as the foco last wrote it. */
  sha: string;
  /** Markdown of the note as last sent (to the file or an update), for "O que mudou". */
  body: string;
  /** The note's `updatedAt` that was sent: a later edit is waiting to go. */
  noteUpdatedAt: ISODateTime;
  /** When it was sent. */
  sentAt: ISODateTime;
  /**
   * "synced": the foco keeps the file up to date. "detached": the file changed in Obsidian or left
   * the Inbox (curated), so the foco no longer writes to it; edits go as "Atualização" files.
   */
  state: "synced" | "detached";
  /** The "Atualização - …" file waiting in the Inbox, while the curator has not taken it. */
  update?: VaultUpdateFile;
}

export interface VaultUpdateFile {
  path: string;
  sha: string;
  /** What the update was compared with, so rewriting it keeps the same "O que mudou" base. */
  base: string;
  sentAt: ISODateTime;
}
