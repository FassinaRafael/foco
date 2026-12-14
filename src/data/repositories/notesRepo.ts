import { db } from "../db";
import type { ID, Note } from "../types";
import { newId } from "../../lib/ids";
import { nowIso } from "./clock";

export interface NewNote {
  title: string;
  content?: string;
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
    ...(input.projectId ? { projectId: input.projectId } : {}),
  };
  await db.notes.add(note);
  return note;
}

export type NotePatch = Partial<Pick<Note, "title" | "content" | "projectId" | "pinned">>;

export async function updateNote(id: ID, patch: NotePatch): Promise<void> {
  await db.notes.update(id, { ...patch, updatedAt: nowIso() });
}

/** Deletes a note. Returns it for undo (`db.notes.put`). */
export async function deleteNote(id: ID): Promise<Note | undefined> {
  const note = await db.notes.get(id);
  if (note) await db.notes.delete(id);
  return note;
}
