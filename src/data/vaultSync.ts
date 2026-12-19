import { db } from "./db";
import type { ID, ISODate, ISODateTime, Note, Task, VaultLink } from "./types";
import { getVaultLink, getVaultLinks, saveVaultLink } from "./repositories/vaultLinksRepo";
import { nowIso, todayKey } from "./repositories/clock";
import { daySummary } from "../domain/dayNote";
import {
  buildDayBlock,
  buildInboxNote,
  buildJournalFile,
  buildUpdateNote,
  changeSummary,
  commitMessage,
  fileNameOfPath,
  focoIdOf,
  inboxPath,
  isPrivateNote,
  journalPath,
  needsAutoSend,
  projectTag,
  replaceFocoBlock,
  updateFileName,
  vaultFileName,
  vaultNameAttempt,
  type VaultNoteInfo,
} from "../domain/vaultExport";
import { addDaysToKey, fromDateKey } from "../lib/dates";
import { notePlainText } from "../lib/noteText";
import { VaultError, getFile, putFile, type VaultRepo } from "../lib/githubVault";
import { noteToMarkdown, type LinkedTaskFields } from "../lib/vaultMarkdown";

/**
 * Sends notes to the Obsidian vault (spec `docs/specs/2026-12-19-obsidian-vault.md`). Each note
 * goes to its own file in the Inbox; the day note fills the foco's block in that day's journal.
 * The foco never deletes and never overwrites a file someone else changed: once a note's file
 * changed or left the Inbox, the link is "detached" and only "Enviar atualização" writes again.
 */

type Fetch = typeof fetch;

export interface VaultSyncOptions {
  fetchImpl?: Fetch;
}

/** Day notes older than this many days are not sent again when their summary changes. */
export const DAY_NOTE_WINDOW = 7;
/** Tries with "(foco)", "(foco 2)"… before giving up on a name taken by other files. */
const NAME_ATTEMPTS = 6;

export function noteInfo(note: Note): VaultNoteInfo {
  const text = notePlainText(note);
  return {
    id: note.id,
    updatedAt: note.updatedAt,
    ...(note.deletedAt ? { deletedAt: note.deletedAt } : {}),
    ...(note.day ? { day: note.day } : {}),
    hasText: Boolean(note.title.trim() || text.trim()),
    private: isPrivateNote(`${note.title}\n${text}`),
  };
}

interface Sources {
  taskList: Task[];
  tasks: Map<ID, LinkedTaskFields>;
  projectTags: Map<ID, string>;
}

async function readSources(): Promise<Sources> {
  const [tasks, projects] = await Promise.all([db.tasks.toArray(), db.projects.toArray()]);
  const projectTags = new Map<ID, string>();
  for (const project of projects) {
    const tag = projectTag(project.name);
    if (tag) projectTags.set(project.id, tag);
  }
  return {
    taskList: tasks,
    tasks: new Map(tasks.map((task) => [task.id, taskFields(task)])),
    projectTags,
  };
}

function taskFields(task: Task): LinkedTaskFields {
  return { priority: task.priority, ...(task.dueDate ? { dueDate: task.dueDate } : {}) };
}

interface NoteContent {
  /** File name the note gets on its first send. */
  name: string;
  heading: string;
  body: string;
  tag?: string;
}

function noteContent(note: Note, sources: Sources): NoteContent {
  const name = vaultFileName(note.title, note.createdAt);
  const tag = note.projectId ? sources.projectTags.get(note.projectId) : undefined;
  return {
    name,
    heading: note.title.trim() || name,
    body: noteToMarkdown(note, { tasks: sources.tasks }),
    ...(tag ? { tag } : {}),
  };
}

function inboxFile(note: Note, content: NoteContent): string {
  return buildInboxNote({
    focoId: note.id,
    heading: content.heading,
    body: content.body,
    ...(content.tag ? { projectTag: content.tag } : {}),
  });
}

/** First send: a new file in the Inbox, with "(foco)" when the name is someone else's. */
async function sendNew(vault: VaultRepo, note: Note, sources: Sources, fetchImpl?: Fetch) {
  const content = noteContent(note, sources);
  const file = inboxFile(note, content);
  for (let attempt = 0; attempt < NAME_ATTEMPTS; attempt++) {
    const path = inboxPath(vaultNameAttempt(content.name, attempt));
    const existing = await getFile(vault, path, fetchImpl);
    // A file with this note's id is the note itself (sent before the links were lost).
    if (existing && focoIdOf(existing.content) !== note.id) continue;
    const sha = await putFile(
      vault,
      path,
      file,
      commitMessage("note", content.heading),
      existing?.sha,
      fetchImpl,
    );
    await saveVaultLink({
      id: note.id,
      path,
      sha,
      body: content.body,
      noteUpdatedAt: note.updatedAt,
      sentAt: nowIso(),
      state: "synced",
    });
    return;
  }
  throw new VaultError("conflict", "Todos os nomes para a nota já existem no vault.");
}

async function detach(link: VaultLink): Promise<void> {
  await saveVaultLink({ ...link, state: "detached" });
}

/** Rewrites the note's file while it is still in the Inbox as the foco left it. */
async function resend(
  vault: VaultRepo,
  note: Note,
  link: VaultLink,
  sources: Sources,
  fetchImpl?: Fetch,
) {
  const existing = await getFile(vault, link.path, fetchImpl);
  if (!existing || existing.sha !== link.sha) {
    await detach(link);
    return;
  }
  const content = noteContent(note, sources);
  try {
    const sha = await putFile(
      vault,
      link.path,
      inboxFile(note, content),
      commitMessage("note", content.heading),
      link.sha,
      fetchImpl,
    );
    await saveVaultLink({
      ...link,
      sha,
      body: content.body,
      noteUpdatedAt: note.updatedAt,
      sentAt: nowIso(),
    });
  } catch (error) {
    if (error instanceof VaultError && error.kind === "conflict") {
      await detach(link);
      return;
    }
    throw error;
  }
}

/** The text of the foco's block in the day's journal file ("" when there is nothing to say). */
async function dayBlockOf(note: Note, sources: Sources, today: ISODate): Promise<string> {
  const day = note.day as ISODate;
  // Sessions are kept by their start; a day's local hours sit inside this UTC window.
  const from = fromDateKey(addDaysToKey(day, -1)).toISOString();
  const to = fromDateKey(addDaysToKey(day, 2)).toISOString();
  const [habits, habitLogs, focusRecords] = await Promise.all([
    db.habits.toArray(),
    db.habitLogs.where("date").equals(day).toArray(),
    db.focusSessions.where("startedAt").between(from, to).toArray(),
  ]);
  const summary = daySummary(sources.taskList, habits, habitLogs, focusRecords, day, today);
  return buildDayBlock({
    body: noteToMarkdown(note, { tasks: sources.tasks }),
    tasks: summary.items.filter((item) => item.kind === "task").map((item) => item.title),
    habits: summary.items.filter((item) => item.kind === "habit").map((item) => item.title),
    focusMinutes: summary.focusMinutes,
  });
}

async function sendDay(vault: VaultRepo, note: Note, block: string, fetchImpl?: Fetch) {
  const day = note.day as ISODate;
  const path = journalPath(day);
  const now = nowIso();
  const existing = await getFile(vault, path, fetchImpl);
  const file = existing
    ? replaceFocoBlock(existing.content, block)
    : buildJournalFile(day, block, now);
  const sha =
    existing && file === existing.content
      ? existing.sha
      : await putFile(vault, path, file, commitMessage("day", day), existing?.sha, fetchImpl);
  await saveVaultLink({
    id: note.id,
    path,
    sha,
    body: block,
    noteUpdatedAt: note.updatedAt,
    sentAt: now,
    state: "synced",
  });
}

function isRecentDay(day: ISODate, today: ISODate): boolean {
  return day >= addDaysToKey(today, -DAY_NOTE_WINDOW) && day <= today;
}

/**
 * Whether the day note should reach the journal: created or edited after linking, not private,
 * and of the last few days (its summary keeps changing while the day goes on).
 */
function dayNoteInPlay(note: Note, info: VaultNoteInfo, connectedAt: ISODateTime, today: ISODate) {
  if (!note.day || note.deletedAt || info.private) return false;
  if (note.updatedAt <= connectedAt && note.createdAt <= connectedAt) return false;
  return isRecentDay(note.day, today);
}

/** How many notes wait to go to the vault (for "3 esperando internet"). */
export function countPending(
  notes: readonly Note[],
  links: ReadonlyMap<ID, VaultLink>,
  connectedAt: ISODateTime,
): number {
  return notes.filter(
    (note) => !note.day && needsAutoSend(noteInfo(note), links.get(note.id), connectedAt),
  ).length;
}

export interface VaultSyncResult {
  sent: number;
  /** Notes that could not go this round (a conflict or an answer GitHub rarely gives). */
  failed: number;
  /** Why the last of those failed, for the message in Ajustes. */
  failure?: string;
}

/**
 * Sends every note that changed since its last send. Stops at the first error that would happen
 * again for every file (no internet, a refused key, GitHub's limit) and throws it; a conflict on
 * one note only skips that note.
 */
export async function syncVault(
  vault: VaultRepo,
  connectedAt: ISODateTime,
  options: VaultSyncOptions = {},
): Promise<VaultSyncResult> {
  const { fetchImpl } = options;
  const [notes, linkList, sources] = await Promise.all([
    db.notes.toArray(),
    getVaultLinks(),
    readSources(),
  ]);
  const links = new Map(linkList.map((link) => [link.id, link]));
  const today = todayKey();
  let sent = 0;
  let failed = 0;
  let failure: string | undefined;

  const ordered = [...notes].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  for (const note of ordered) {
    const info = noteInfo(note);
    const link = links.get(note.id);
    try {
      if (note.day) {
        if (!dayNoteInPlay(note, info, connectedAt, today)) continue;
        const block = await dayBlockOf(note, sources, today);
        if (!block || link?.body === block) continue;
        await sendDay(vault, note, block, fetchImpl);
        sent++;
        continue;
      }
      if (!needsAutoSend(info, link, connectedAt)) continue;
      if (link) await resend(vault, note, link, sources, fetchImpl);
      else await sendNew(vault, note, sources, fetchImpl);
      sent++;
    } catch (error) {
      if (error instanceof VaultError && (error.kind === "conflict" || error.kind === "other")) {
        // This note only; it is tried again on the next round.
        failed++;
        failure = error.message;
        continue;
      }
      throw error;
    }
  }
  return { sent, failed, ...(failure ? { failure } : {}) };
}

/**
 * Checks one note's file in the vault (when the note opens): a file that changed or left the
 * Inbox detaches the link, and an update file the curator already used is forgotten.
 */
export async function refreshVaultLink(
  vault: VaultRepo,
  noteId: ID,
  options: VaultSyncOptions = {},
): Promise<void> {
  const link = await getVaultLink(noteId);
  if (!link || link.path.startsWith("05_Journal/")) return;
  if (link.state === "synced") {
    const existing = await getFile(vault, link.path, options.fetchImpl);
    if (!existing || existing.sha !== link.sha) await detach(link);
    return;
  }
  if (link.update) {
    const pending = await getFile(vault, link.update.path, options.fetchImpl);
    if (!pending || pending.sha !== link.update.sha) {
      const next: VaultLink = { ...link };
      delete next.update;
      await saveVaultLink(next);
    }
  }
}

/**
 * "Enviar atualização": writes "Atualização - <nota>.md" in the Inbox with what changed since the
 * last version sent and the whole new text, for the curator to merge into the curated note. While
 * that file waits untouched in the Inbox, sending again rewrites it.
 */
export async function sendVaultUpdate(
  vault: VaultRepo,
  noteId: ID,
  options: VaultSyncOptions = {},
): Promise<void> {
  const { fetchImpl } = options;
  const [note, link, sources] = await Promise.all([
    db.notes.get(noteId),
    getVaultLink(noteId),
    readSources(),
  ]);
  if (!note || !link || link.state !== "detached") return;
  const content = noteContent(note, sources);
  const target = fileNameOfPath(link.path);
  const build = (base: string) =>
    buildUpdateNote({
      focoId: note.id,
      heading: content.heading,
      body: content.body,
      target,
      changes: changeSummary(base, content.body),
      ...(content.tag ? { projectTag: content.tag } : {}),
    });
  const message = commitMessage("update", content.heading);

  if (link.update) {
    const pending = await getFile(vault, link.update.path, fetchImpl);
    if (pending && pending.sha === link.update.sha) {
      const sha = await putFile(
        vault,
        link.update.path,
        build(link.update.base),
        message,
        pending.sha,
        fetchImpl,
      );
      await saveVaultLink({
        ...link,
        body: content.body,
        noteUpdatedAt: note.updatedAt,
        update: { ...link.update, sha, sentAt: nowIso() },
      });
      return;
    }
  }

  const baseName = updateFileName(target);
  for (let attempt = 0; attempt < NAME_ATTEMPTS; attempt++) {
    const path = inboxPath(vaultNameAttempt(baseName, attempt));
    if (await getFile(vault, path, fetchImpl)) continue;
    const sha = await putFile(vault, path, build(link.body), message, undefined, fetchImpl);
    await saveVaultLink({
      ...link,
      body: content.body,
      noteUpdatedAt: note.updatedAt,
      update: { path, sha, base: link.body, sentAt: nowIso() },
    });
    return;
  }
  throw new VaultError("conflict", "Todos os nomes para a atualização já existem no vault.");
}
