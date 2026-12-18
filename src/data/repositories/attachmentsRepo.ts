import { db } from "../db";
import type { Attachment, AttachmentOwner, ID } from "../types";
import { isTooBig, ownerKey } from "../../domain/attachments";
import type { StoredAttachment } from "../../lib/attachmentsZip";
import { newId } from "../../lib/ids";
import { nowIso } from "./clock";
import { markRestored } from "../../lib/recentlyRestored";

/** A file ready to store (a photo is already shrunk, see lib/photoShrink). */
export interface NewAttachmentFile {
  name: string;
  type: string;
  data: ArrayBuffer;
}

/** True for the error IndexedDB gives when the device is out of space. */
function isOutOfSpace(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const names = [
    (error as { name?: unknown }).name,
    (error as { inner?: { name?: unknown } }).inner?.name,
  ];
  return names.includes("QuotaExceededError");
}

export type AddAttachmentResult =
  { ok: true; attachment: Attachment } | { ok: false; reason: "too-big" | "no-space" | "failed" };

/** Stores a file (already shrunk if it is a photo) on a task or subtask, a project or a note. */
export async function addAttachment(
  owner: AttachmentOwner,
  file: NewAttachmentFile,
): Promise<AddAttachmentResult> {
  const size = file.data.byteLength;
  if (isTooBig(size)) return { ok: false, reason: "too-big" };
  const [field, ownerId] = ownerKey(owner);
  const attachment: Attachment = {
    id: newId(),
    [field]: ownerId,
    name: file.name || "arquivo",
    type: file.type,
    size,
    createdAt: nowIso(),
  };
  try {
    await db.transaction("rw", db.attachments, db.attachmentFiles, async () => {
      await db.attachmentFiles.add({ id: attachment.id, data: file.data });
      await db.attachments.add(attachment);
    });
    return { ok: true, attachment };
  } catch (error) {
    return { ok: false, reason: isOutOfSpace(error) ? "no-space" : "failed" };
  }
}

/** The bytes of an attachment, or undefined if it is gone. */
export async function getAttachmentData(id: ID): Promise<ArrayBuffer | undefined> {
  return (await db.attachmentFiles.get(id))?.data;
}

async function readStored(attachments: readonly Attachment[]): Promise<StoredAttachment[]> {
  const files = await db.attachmentFiles.bulkGet(attachments.map((item) => item.id));
  const stored: StoredAttachment[] = [];
  attachments.forEach((attachment, index) => {
    const file = files[index];
    if (file) stored.push({ attachment, file });
  });
  return stored;
}

/** Deletes one attachment; returns it (with its bytes) so it can come back with Desfazer. */
export async function deleteAttachment(id: ID): Promise<StoredAttachment[]> {
  return db.transaction("rw", db.attachments, db.attachmentFiles, async () => {
    const attachment = await db.attachments.get(id);
    if (!attachment) return [];
    const stored = await readStored([attachment]);
    await db.attachmentFiles.delete(id);
    await db.attachments.delete(id);
    return stored;
  });
}

/** Puts attachments back (undo, or the .zip backup). An attachment with the same id is replaced. */
export async function restoreAttachments(items: readonly StoredAttachment[]): Promise<void> {
  if (items.length === 0) return;
  markRestored(items.map((item) => item.attachment.id));
  await db.transaction("rw", db.attachments, db.attachmentFiles, async () => {
    await db.attachmentFiles.bulkPut(items.map((item) => item.file));
    await db.attachments.bulkPut(items.map((item) => item.attachment));
  });
}

/** Every attachment with its bytes, for the .zip backup. */
export async function readAllAttachments(): Promise<StoredAttachment[]> {
  return db.transaction("r", db.attachments, db.attachmentFiles, async () =>
    readStored(await db.attachments.orderBy("createdAt").toArray()),
  );
}

/** Deletes every attachment ("Apagar todos os dados"); returns them for Desfazer. */
export async function clearAttachments(): Promise<StoredAttachment[]> {
  return db.transaction("rw", db.attachments, db.attachmentFiles, async () => {
    const previous = await readStored(await db.attachments.toArray());
    await db.attachmentFiles.clear();
    await db.attachments.clear();
    return previous;
  });
}

/**
 * Removes the attachments of these tasks, inside the caller's transaction (deleteTask).
 * Returns them for undo.
 */
export async function removeAttachmentsOfTasks(
  taskIds: readonly ID[],
): Promise<StoredAttachment[]> {
  return removeAttachmentsWhere("taskId", taskIds);
}

/** Removes a project's own files, inside the caller's transaction (deleteProject). For undo. */
export async function removeAttachmentsOfProject(projectId: ID): Promise<StoredAttachment[]> {
  return removeAttachmentsWhere("projectId", [projectId]);
}

/** Removes these notes' files, inside the caller's transaction (erasing notes). For undo. */
export async function removeAttachmentsOfNotes(
  noteIds: readonly ID[],
): Promise<StoredAttachment[]> {
  return removeAttachmentsWhere("noteId", noteIds);
}

/**
 * Copies a note's files to another note (Duplicar), with new ids, inside the caller's
 * transaction.
 */
export async function copyNoteAttachments(fromNoteId: ID, toNoteId: ID): Promise<void> {
  const attachments = await db.attachments.where("noteId").equals(fromNoteId).sortBy("createdAt");
  if (attachments.length === 0) return;
  const stored = await readStored(attachments);
  const copies = stored.map(({ attachment, file }) => {
    const id = newId();
    return { attachment: { ...attachment, id, noteId: toNoteId }, file: { ...file, id } };
  });
  await db.attachmentFiles.bulkAdd(copies.map((item) => item.file));
  await db.attachments.bulkAdd(copies.map((item) => item.attachment));
}

async function removeAttachmentsWhere(
  field: "taskId" | "projectId" | "noteId",
  ownerIds: readonly ID[],
): Promise<StoredAttachment[]> {
  if (ownerIds.length === 0) return [];
  const attachments = await db.attachments
    .where(field)
    .anyOf([...ownerIds])
    .toArray();
  if (attachments.length === 0) return [];
  const stored = await readStored(attachments);
  const ids = attachments.map((item) => item.id);
  await db.attachmentFiles.bulkDelete(ids);
  await db.attachments.bulkDelete(ids);
  return stored;
}
