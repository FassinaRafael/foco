import { db } from "../db";
import type { ID, ISODate, Note, NoteFormat } from "../types";
import { isTrashExpired } from "../../domain/noteTrash";
import { newId } from "../../lib/ids";
import { nowIso, todayKey } from "./clock";
import { markRestored } from "../../lib/recentlyRestored";
import { copyNoteAttachments, removeAttachmentsOfNotes } from "./attachmentsRepo";

export interface NewNote {
  title: string;
  content?: string;
  format?: NoteFormat;
  projectId?: ID;
  pinned?: boolean;
  /** Makes it the day note of this day (see `domain/dayNote.ts`). */
  day?: ISODate;
}

export async function createNote(input: NewNote): Promise<Note> {
  const now = nowIso();
  const note: Note = {
    id: newId(),
    title: input.title,
    content: input.content ?? "",
    pinned: input.pinned ?? false,
    createdAt: now,
    updatedAt: now,
    ...(input.format ? { format: input.format } : {}),
    ...(input.projectId ? { projectId: input.projectId } : {}),
    ...(input.day ? { day: input.day } : {}),
  };
  await db.notes.add(note);
  return note;
}

export type NotePatch = Partial<
  Pick<Note, "title" | "content" | "format" | "projectId" | "pinned">
>;

/** Only a change to the text (title or body) counts as an edit: pinning or moving a note does not. */
export async function updateNote(id: ID, patch: NotePatch): Promise<void> {
  const editsText = "title" in patch || "content" in patch || "format" in patch;
  await db.notes.update(id, editsText ? { ...patch, updatedAt: nowIso() } : patch);
}

/**
 * Moves a note to the trash, where it stays for 30 days (`purgeExpiredNotes`). Does not count as an
 * edit. Undo with `restoreNoteFromTrash`.
 */
export async function moveNoteToTrash(id: ID): Promise<void> {
  await db.notes.update(id, { deletedAt: nowIso() });
}

/** Takes a note out of the trash, back to where it was (same project and pin). */
export async function restoreNoteFromTrash(id: ID): Promise<void> {
  markRestored([id]);
  await db.notes.update(id, { deletedAt: undefined });
}

/** Erases these notes and their files for good. Returns how many notes were erased. */
async function eraseNotes(match: (note: Note) => boolean): Promise<number> {
  return db.transaction("rw", db.notes, db.attachments, db.attachmentFiles, async () => {
    const ids = await db.notes.filter(match).primaryKeys();
    if (ids.length === 0) return 0;
    await removeAttachmentsOfNotes(ids);
    await db.notes.bulkDelete(ids);
    return ids.length;
  });
}

/** Erases every note in the trash, with its files. Returns how many were erased. */
export async function emptyNoteTrash(): Promise<number> {
  return eraseNotes((note) => note.deletedAt !== undefined);
}

/** Erases the notes whose 30 days in the trash are over (run when the app opens). */
export async function purgeExpiredNotes(today = todayKey()): Promise<number> {
  return eraseNotes((note) => isTrashExpired(note, today));
}

/**
 * Deletes a note for good, with its files. Returns the note for undo (`restoreNote`), which
 * brings back the text only: the note editor never erases a note that has files.
 */
export async function deleteNote(id: ID): Promise<Note | undefined> {
  return db.transaction("rw", db.notes, db.attachments, db.attachmentFiles, async () => {
    const note = await db.notes.get(id);
    if (!note) return undefined;
    await removeAttachmentsOfNotes([id]);
    await db.notes.delete(id);
    return note;
  });
}

/** Restores a previously deleted note. */
export async function restoreNote(note: Note | undefined): Promise<void> {
  if (!note) return;
  markRestored([note.id]);
  await db.notes.put(note);
}

/**
 * Copy of a note ("<título> (cópia)"), unpinned, with the same text and project. Takes the note's
 * current text, so an edit still being saved is not lost. With `fromNoteId`, the note's files are
 * copied too.
 */
export function duplicateNote(source: NewNote, fromNoteId?: ID): Promise<Note> {
  return db.transaction("rw", db.notes, db.attachments, db.attachmentFiles, async () => {
    const copy = await createNote({
      title: source.title.trim() ? `${source.title} (cópia)` : "",
      content: source.content,
      format: source.format,
      projectId: source.projectId,
    });
    if (fromNoteId) await copyNoteAttachments(fromNoteId, copy.id);
    return copy;
  });
}
