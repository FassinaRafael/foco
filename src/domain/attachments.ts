import type { Attachment, AttachmentOwner, ID, Task } from "../data/types";

/** Largest file that can be attached, after a photo is shrunk (docs/specs/2026-12-18-task-attachments.md). */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

/** A photo is shrunk so its longest side is at most this many pixels. */
export const PHOTO_MAX_SIDE = 2000;

/** Quality of the JPEG a photo is saved as; about 1 MB for a 2000 px photo. */
export const PHOTO_QUALITY = 0.82;

/** Photos smaller than this, and already small enough in pixels, are kept as they came. */
const PHOTO_KEEP_BYTES = 1024 * 1024;

/** Image types the browser can redraw. GIF (it may move) and HEIC are kept as they came. */
const SHRINKABLE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function isTooBig(size: number): boolean {
  return size > MAX_ATTACHMENT_BYTES;
}

export function isImageType(type: string): boolean {
  return type.startsWith("image/");
}

/** Whether a photo of this type, size and pixel size is worth shrinking. */
export function shouldShrinkPhoto(
  type: string,
  size: number,
  width: number,
  height: number,
): boolean {
  if (!SHRINKABLE_TYPES.has(type)) return false;
  return size > PHOTO_KEEP_BYTES || Math.max(width, height) > PHOTO_MAX_SIDE;
}

/** Pixel size that fits within `maxSide` on both sides, keeping the proportions. */
export function fitWithin(
  width: number,
  height: number,
  maxSide: number = PHOTO_MAX_SIDE,
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxSide || longest <= 0) return { width, height };
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** The name a shrunk photo is saved under: same name, ".jpg" at the end. */
export function jpegName(name: string): string {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  return `${base || "foto"}.jpg`;
}

const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** "820 KB", "1,4 MB", "48 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return mb < 10 ? `${decimal.format(mb)} MB` : `${Math.round(mb)} MB`;
}

/** Short kind shown beside the size: "PDF", "Foto", "DOCX", or "Arquivo". */
export function formatFileKind(name: string, type: string): string {
  if (isImageType(type)) return "Foto";
  if (type === "application/pdf") return "PDF";
  const dot = name.lastIndexOf(".");
  const extension = dot > 0 ? name.slice(dot + 1) : "";
  return extension && extension.length <= 5 ? extension.toUpperCase() : "Arquivo";
}

/** The red line under the block when a file is over the limit. */
export function tooBigMessage(name: string, size: number): string {
  return `${name} tem ${formatFileSize(size)} e não foi anexado. O limite é ${formatFileSize(MAX_ATTACHMENT_BYTES)} por arquivo.`;
}

/** Attachments in the order they were added. */
export function sortAttachments(attachments: readonly Attachment[]): Attachment[] {
  return [...attachments].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/**
 * Number of files on each task's row: its own and its subtasks' (a subtask's files
 * belong to the task too). Tasks without files are left out.
 */
export function countAttachments(
  attachments: readonly Attachment[],
  tasks: readonly Pick<Task, "id" | "parentId">[],
): Map<ID, number> {
  const parentOf = new Map(tasks.map((task) => [task.id, task.parentId]));
  const counts = new Map<ID, number>();
  const add = (id: ID) => counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const attachment of attachments) {
    if (!attachment.taskId) continue;
    add(attachment.taskId);
    const parentId = parentOf.get(attachment.taskId);
    if (parentId) add(parentId);
  }
  return counts;
}

/** The indexed field and id that say what an attachment belongs to. */
export function ownerKey(owner: AttachmentOwner): ["taskId" | "projectId" | "noteId", ID] {
  if ("taskId" in owner) return ["taskId", owner.taskId];
  if ("projectId" in owner) return ["projectId", owner.projectId];
  return ["noteId", owner.noteId];
}

/** Whether an attachment belongs to this owner. */
export function belongsTo(attachment: Attachment, owner: AttachmentOwner): boolean {
  const [field, id] = ownerKey(owner);
  return attachment[field] === id;
}

/** Number of files on each note's card. Notes without files are left out. */
export function countNoteAttachments(attachments: readonly Attachment[]): Map<ID, number> {
  const counts = new Map<ID, number>();
  for (const { noteId } of attachments) {
    if (noteId) counts.set(noteId, (counts.get(noteId) ?? 0) + 1);
  }
  return counts;
}

function joinPlaces(parts: string[]): string {
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

/** "12 arquivos em 7 tarefas, 2 notas e 1 projeto", for Ajustes. */
export function summarizeAttachments(attachments: readonly Attachment[]): string {
  const files = attachments.length;
  if (files === 0) return "Nenhum anexo neste aparelho.";
  const distinct = (field: "taskId" | "projectId" | "noteId") =>
    new Set(attachments.map((item) => item[field]).filter(Boolean)).size;
  const places: [number, string, string][] = [
    [distinct("taskId"), "tarefa", "tarefas"],
    [distinct("noteId"), "nota", "notas"],
    [distinct("projectId"), "projeto", "projetos"],
  ];
  const parts = places
    .filter(([count]) => count > 0)
    .map(([count, one, many]) => `${count} ${count === 1 ? one : many}`);
  const fileWord = files === 1 ? "arquivo" : "arquivos";
  return parts.length > 0 ? `${files} ${fileWord} em ${joinPlaces(parts)}` : `${files} ${fileWord}`;
}

/** Total bytes stored in attachments. */
export function attachmentsSize(attachments: readonly Attachment[]): number {
  return attachments.reduce((total, item) => total + item.size, 0);
}
