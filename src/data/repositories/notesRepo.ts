import { db } from "../db";
import type { ID, Note, NoteFormat } from "../types";
import { newId } from "../../lib/ids";
import { nowIso } from "./clock";

export interface NewNote {
  title: string;
  content?: string;
  format?: NoteFormat;
  projectId?: ID;
  pinned?: boolean;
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

/** Deletes a note. Returns it for undo (`restoreNote`). */
export async function deleteNote(id: ID): Promise<Note | undefined> {
  const note = await db.notes.get(id);
  if (note) await db.notes.delete(id);
  return note;
}

/** Restores a previously deleted note. */
export async function restoreNote(note: Note | undefined): Promise<void> {
  if (note) await db.notes.put(note);
}
