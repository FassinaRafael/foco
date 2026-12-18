import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from "fflate";
import { z } from "zod";
import type { Attachment, AttachmentFile, ISODateTime } from "../data/types";

/**
 * The attachments backup: a .zip with every file under `arquivos/` and a `foco-anexos.json`
 * that says which task, project or note each file belongs to. Kept apart from the JSON backup, which stays
 * small. Pure functions only: reading and writing the database is in attachmentsRepo.
 */

export const ATTACHMENTS_ZIP_APP = "foco-anexos";
// v2: a file can belong to a project or a note too (projectId / noteId). v1 backups still load.
export const ATTACHMENTS_ZIP_VERSION = 2;
const MANIFEST = "foco-anexos.json";

export interface StoredAttachment {
  attachment: Attachment;
  file: AttachmentFile;
}

const timestamp = z.string().refine((value) => !Number.isNaN(Date.parse(value)));

const entrySchema = z
  .object({
    id: z.string().min(1),
    taskId: z.string().min(1).optional(),
    projectId: z.string().min(1).optional(),
    noteId: z.string().min(1).optional(),
    name: z.string().min(1),
    type: z.string(),
    size: z.number().int().nonnegative(),
    createdAt: timestamp,
    path: z.string().min(1),
  })
  // Exactly one owner, as in the database.
  .refine((entry) => [entry.taskId, entry.projectId, entry.noteId].filter(Boolean).length === 1);

const manifestSchema = z.object({
  app: z.literal(ATTACHMENTS_ZIP_APP),
  formatVersion: z.number().int().min(1),
  exportedAt: timestamp,
  attachments: z.array(entrySchema),
});

/** A name that is safe as one part of a path inside the zip. */
function safeName(name: string): string {
  const cleaned = Array.from(name, (char) =>
    char.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(char) ? "_" : char,
  )
    .join("")
    .trim();
  return cleaned || "arquivo";
}

/** Types that are already compressed: stored as they are, which is much faster. */
function isCompressed(type: string): boolean {
  return /^(image|video|audio)\//.test(type) || type === "application/zip";
}

export function buildAttachmentsZip(
  items: readonly StoredAttachment[],
  exportedAt: ISODateTime,
): Uint8Array {
  const files: Zippable = {};
  const entries = items.map(({ attachment, file }) => {
    const path = `arquivos/${attachment.id}/${safeName(attachment.name)}`;
    files[path] = [new Uint8Array(file.data), { level: isCompressed(attachment.type) ? 0 : 6 }];
    return { ...attachment, path };
  });
  const manifest = {
    app: ATTACHMENTS_ZIP_APP,
    formatVersion: ATTACHMENTS_ZIP_VERSION,
    exportedAt,
    attachments: entries,
  };
  files[MANIFEST] = strToU8(JSON.stringify(manifest, null, 2));
  return zipSync(files);
}

export type ParseAttachmentsZipResult =
  { ok: true; items: StoredAttachment[] } | { ok: false; error: string };

const NOT_FOCO = "Este arquivo não é um backup de anexos do foco.";

export function parseAttachmentsZip(bytes: Uint8Array): ParseAttachmentsZipResult {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    return { ok: false, error: NOT_FOCO };
  }
  const manifestBytes = files[MANIFEST];
  if (!manifestBytes) return { ok: false, error: NOT_FOCO };
  let raw: unknown;
  try {
    raw = JSON.parse(strFromU8(manifestBytes));
  } catch {
    return { ok: false, error: NOT_FOCO };
  }
  const parsed = manifestSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: NOT_FOCO };
  if (parsed.data.formatVersion > ATTACHMENTS_ZIP_VERSION) {
    return {
      ok: false,
      error: "Este backup de anexos é de uma versão mais nova do foco. Atualize o app.",
    };
  }
  const items: StoredAttachment[] = [];
  for (const { path, ...attachment } of parsed.data.attachments) {
    const data = files[path];
    if (!data) return { ok: false, error: "O backup de anexos está incompleto." };
    // A copy, so the buffer holds just this file.
    const copy = data.slice();
    items.push({
      attachment: { ...attachment, size: copy.byteLength },
      file: { id: attachment.id, data: copy.buffer },
    });
  }
  return { ok: true, items };
}

export function attachmentsZipFileName(day: string): string {
  return `foco-anexos-${day}.zip`;
}
