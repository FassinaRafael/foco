import { z } from "zod";
import { DEFAULT_AREAS } from "../data/defaultAreas";
import { HABIT_COUNT_MAX, HABIT_GOAL_MIN } from "../domain/habitGoal";
import { PROJECT_ICONS } from "../domain/projectIcons";
import type {
  Area,
  CalendarEvent,
  FocusRecord,
  Habit,
  HabitCount,
  HabitLog,
  ISODateTime,
  Note,
  Project,
  Task,
  VaultLink,
} from "../data/types";

/**
 * JSON backup format. Pure functions only: reading/writing the database lives in
 * data/repositories/backupRepo.ts.
 *
 * A new persisted field must be added to the schemas below, as optional, so older
 * backups still import (unknown keys are dropped, so a forgotten field is lost on restore).
 */

export const BACKUP_APP = "foco";
/** 2: project areas are records (`data.areas`); format-1 backups get the default areas. */
export const BACKUP_FORMAT_VERSION = 2;

export interface BackupData {
  areas: Area[];
  projects: Project[];
  tasks: Task[];
  notes: Note[];
  habits: Habit[];
  habitLogs: HabitLog[];
  /** Daily counts of habits with a goal; optional in files (older backups have none). */
  habitCounts: HabitCount[];
  events: CalendarEvent[];
  /** Finished focus sessions; optional in files (older backups have none). */
  focusSessions: FocusRecord[];
  /** Where notes went in the Obsidian vault; optional in files (older backups have none). */
  vaultLinks: VaultLink[];
}

export interface Backup {
  app: typeof BACKUP_APP;
  formatVersion: number;
  exportedAt: ISODateTime;
  data: BackupData;
}

const id = z.string().min(1);
const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^\d{2}:\d{2}$/);
const timestamp = z.string().refine((value) => !Number.isNaN(Date.parse(value)));
const weekday = z.number().int().min(0).max(6);

const projectSchema: z.ZodType<Project> = z.object({
  id,
  name: z.string(),
  area: id,
  dueDate: dateKey.optional(),
  status: z.enum(["active", "archived"]),
  // Optional since the sections/icon/description update: older backups have none.
  description: z.string().optional(),
  icon: z.enum(PROJECT_ICONS).optional(),
  sections: z.array(z.object({ id, name: z.string().trim().min(1) })).optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const repeatSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("daily"), interval: z.number().int().min(1) }),
  z.object({
    type: z.literal("weekly"),
    interval: z.number().int().min(1),
    days: z.array(weekday),
  }),
  z.object({ type: z.literal("monthly"), interval: z.number().int().min(1) }),
]);

const taskSchema: z.ZodType<Task> = z.object({
  id,
  title: z.string(),
  projectId: id.optional(),
  dueDate: dateKey.optional(),
  dueTime: time.optional(),
  // Optional since task reminders: older backups have none.
  remindBefore: z.number().int().min(0).max(1440).optional(),
  priority: z.enum(["low", "medium", "high"]),
  done: z.boolean(),
  doneAt: timestamp.optional(),
  notes: z.string().optional(),
  parentId: id.optional(),
  repeat: repeatSchema.optional(),
  sectionId: id.optional(),
  noteId: id.optional(),
  // Optional since "Encaixar o dia": older backups have neither.
  minutes: z.number().int().min(5).max(600).optional(),
  fitted: dateKey.optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const noteSchema: z.ZodType<Note> = z.object({
  id,
  title: z.string(),
  content: z.string(),
  format: z.literal("html").optional(),
  projectId: id.optional(),
  day: dateKey.optional(),
  pinned: z.boolean(),
  deletedAt: timestamp.optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const habitSchema: z.ZodType<Habit> = z.object({
  id,
  name: z.string(),
  schedule: z.discriminatedUnion("type", [
    z.object({ type: z.literal("daily") }),
    z.object({ type: z.literal("weekdays"), days: z.array(weekday) }),
    z.object({ type: z.literal("timesPerWeek"), count: z.number().int().min(1).max(7) }),
  ]),
  reminderTime: time.optional(),
  goal: z
    .object({
      amount: z.number().int().min(HABIT_GOAL_MIN).max(HABIT_COUNT_MAX),
      unit: z.string().optional(),
    })
    .optional(),
  projectId: id.optional(),
  // Optional since moving a day of a habit: older backups have none.
  moves: z.array(z.object({ from: dateKey, to: dateKey })).optional(),
  archived: z.boolean(),
  createdAt: timestamp,
});

const habitLogSchema: z.ZodType<HabitLog> = z.object({ id, habitId: id, date: dateKey });

const habitCountSchema: z.ZodType<HabitCount> = z.object({
  id,
  habitId: id,
  date: dateKey,
  count: z.number().int().min(1).max(HABIT_COUNT_MAX),
});

const eventSchema: z.ZodType<CalendarEvent> = z.object({
  id,
  title: z.string(),
  start: timestamp,
  end: timestamp.optional(),
  allDay: z.literal(true).optional(),
  source: z.literal("local"),
  // Optional since repeating events: older backups have none.
  repeat: repeatSchema.optional(),
  repeatUntil: dateKey.optional(),
  skipDates: z.array(dateKey).optional(),
  // Optional since habit blocks: older backups have none.
  habitId: id.optional(),
  // Optional since moving a day of a habit: older backups have none.
  habitMove: z.object({ from: dateKey, seriesId: id.optional() }).optional(),
});

const focusRecordSchema: z.ZodType<FocusRecord> = z.object({
  id,
  title: z.string(),
  taskId: id.optional(),
  eventId: id.optional(),
  projectId: id.optional(),
  startedAt: timestamp,
  endedAt: timestamp,
  minutes: z.number().int().min(1),
});

const vaultUpdateSchema = z.object({
  path: z.string().min(1),
  sha: z.string().min(1),
  base: z.string(),
  sentAt: timestamp,
});

const vaultLinkSchema: z.ZodType<VaultLink> = z.object({
  id,
  path: z.string().min(1),
  sha: z.string().min(1),
  body: z.string(),
  noteUpdatedAt: timestamp,
  sentAt: timestamp,
  state: z.enum(["synced", "detached"]),
  update: vaultUpdateSchema.optional(),
});

const areaSchema: z.ZodType<Area> = z.object({
  id,
  name: z.string().trim().min(1),
  createdAt: timestamp,
});

const backupSchema = z.object({
  app: z.literal(BACKUP_APP),
  formatVersion: z.number().int(),
  exportedAt: timestamp,
  data: z.object({
    areas: z.array(areaSchema).default(() => [...DEFAULT_AREAS]),
    projects: z.array(projectSchema),
    tasks: z.array(taskSchema),
    notes: z.array(noteSchema),
    habits: z.array(habitSchema),
    habitLogs: z.array(habitLogSchema),
    habitCounts: z.array(habitCountSchema).default([]),
    events: z.array(eventSchema).default([]),
    focusSessions: z.array(focusRecordSchema).default([]),
    vaultLinks: z.array(vaultLinkSchema).default([]),
  }),
});

const SECTION_LABELS: Record<keyof BackupData, string> = {
  areas: "áreas",
  projects: "projetos",
  tasks: "tarefas",
  notes: "notas",
  habits: "hábitos",
  habitLogs: "registros de hábitos",
  habitCounts: "contagens de hábitos",
  events: "eventos",
  focusSessions: "sessões de foco",
  vaultLinks: "ligações com o Obsidian",
};

const SECTION_SINGULAR: Record<keyof BackupData, string> = {
  areas: "área",
  projects: "projeto",
  tasks: "tarefa",
  notes: "nota",
  habits: "hábito",
  habitLogs: "registro de hábito",
  habitCounts: "contagem de hábito",
  events: "evento",
  focusSessions: "sessão de foco",
  vaultLinks: "ligação com o Obsidian",
};

/** Sections that only make sense with their habits/projects: left out of the summary. */
const HIDDEN_IN_SUMMARY = new Set<keyof BackupData>([
  "habitLogs",
  "habitCounts",
  "areas",
  "focusSessions",
  "vaultLinks",
]);

export function buildBackup(data: BackupData, exportedAt: ISODateTime): Backup {
  return { app: BACKUP_APP, formatVersion: BACKUP_FORMAT_VERSION, exportedAt, data };
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify(backup, null, 2);
}

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: string };

/** Validates a backup file: shape, types, ids and references. Messages are pt-BR (shown to the user). */
export function parseBackup(text: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: "O arquivo não é um JSON válido." };
  }

  if (typeof json !== "object" || json === null || !("app" in json) || json.app !== BACKUP_APP) {
    return { ok: false, error: "Este arquivo não é um backup do Foco." };
  }
  if ("formatVersion" in json && typeof json.formatVersion === "number") {
    if (json.formatVersion > BACKUP_FORMAT_VERSION) {
      return { ok: false, error: "Backup de uma versão mais nova do Foco. Atualize o app." };
    }
  }

  const parsed = backupSchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, error: `Backup com dados inválidos (${describeIssue(parsed.error)}).` };
  }

  const backup: Backup = parsed.data;
  const referenceError = checkReferences(backup.data);
  if (referenceError) return { ok: false, error: referenceError };
  return { ok: true, backup };
}

/** "12 tarefas, 3 projetos…" — for the confirmation text. Empty sections are left out. */
export function summarizeBackup(data: BackupData): string {
  const parts = (Object.keys(SECTION_LABELS) as (keyof BackupData)[])
    .filter((key) => !HIDDEN_IN_SUMMARY.has(key) && data[key].length > 0)
    .map((key) => {
      const count = data[key].length;
      return `${count} ${count === 1 ? SECTION_SINGULAR[key] : SECTION_LABELS[key]}`;
    });
  return parts.length > 0 ? parts.join(", ") : "nenhum dado";
}

function describeIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "formato desconhecido";
  const [section, index, field] = issue.path;
  if (section === "data" && typeof index === "string" && index in SECTION_LABELS) {
    const label = SECTION_LABELS[index as keyof BackupData];
    const position = typeof field === "number" ? ` nº ${field + 1}` : "";
    return `${label}${position}`;
  }
  return issue.path.join(".") || "formato desconhecido";
}

function checkReferences(data: BackupData): string | null {
  for (const key of Object.keys(SECTION_LABELS) as (keyof BackupData)[]) {
    const ids = data[key].map((item) => item.id);
    if (new Set(ids).size !== ids.length)
      return `Backup com ids repetidos em ${SECTION_LABELS[key]}.`;
  }

  const areaIds = new Set(data.areas.map((area) => area.id));
  const projectIds = new Set(data.projects.map((project) => project.id));
  const taskIds = new Set(data.tasks.map((task) => task.id));
  const habitIds = new Set(data.habits.map((habit) => habit.id));

  const broken =
    data.projects.some((project) => !areaIds.has(project.area)) ||
    data.tasks.some((task) => task.projectId && !projectIds.has(task.projectId)) ||
    data.notes.some((note) => note.projectId && !projectIds.has(note.projectId)) ||
    data.habits.some((habit) => habit.projectId && !projectIds.has(habit.projectId)) ||
    data.tasks.some((task) => task.parentId && !taskIds.has(task.parentId)) ||
    data.habitLogs.some((log) => !habitIds.has(log.habitId)) ||
    data.habitCounts.some((count) => !habitIds.has(count.habitId));
  if (broken) return "Backup com referências quebradas (itens apontando para algo que não existe).";

  const logKeys = data.habitLogs.map((log) => `${log.habitId}|${log.date}`);
  if (new Set(logKeys).size !== logKeys.length) {
    return "Backup com hábito marcado duas vezes no mesmo dia.";
  }
  const countKeys = data.habitCounts.map((count) => `${count.habitId}|${count.date}`);
  if (new Set(countKeys).size !== countKeys.length) {
    return "Backup com hábito contado duas vezes no mesmo dia.";
  }
  return null;
}
