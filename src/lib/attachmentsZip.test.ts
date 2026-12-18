import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import type { StoredAttachment } from "./attachmentsZip";
import { attachmentsZipFileName, buildAttachmentsZip, parseAttachmentsZip } from "./attachmentsZip";

function stored(id: string, name: string, bytes: number[]): StoredAttachment {
  const data = new Uint8Array(bytes).buffer;
  return {
    attachment: {
      id,
      taskId: "t1",
      name,
      type: "application/pdf",
      size: bytes.length,
      createdAt: "2026-12-18T10:00:00.000Z",
    },
    file: { id, data },
  };
}

describe("attachments .zip", () => {
  it("round-trips files with their task and name", () => {
    const items = [stored("a", "Modelo: relatório/1.pdf", [1, 2, 3]), stored("b", "b.pdf", [9])];
    const zip = buildAttachmentsZip(items, "2026-12-18T12:00:00.000Z");
    const result = parseAttachmentsZip(zip);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.items.map((item) => item.attachment)).toEqual(
      items.map((item) => item.attachment),
    );
    expect(Array.from(new Uint8Array(result.items[0]?.file.data ?? new ArrayBuffer(0)))).toEqual([
      1, 2, 3,
    ]);
  });

  it("refuses a file that is not a foco attachments backup", () => {
    expect(parseAttachmentsZip(strToU8("not a zip"))).toEqual({
      ok: false,
      error: "Este arquivo não é um backup de anexos do foco.",
    });
    const other = zipSync({ "leia-me.txt": strToU8("oi") });
    expect(parseAttachmentsZip(other).ok).toBe(false);
  });

  it("refuses a backup whose manifest names a missing file", () => {
    const manifest = {
      app: "foco-anexos",
      formatVersion: 1,
      exportedAt: "2026-12-18T12:00:00.000Z",
      attachments: [{ ...stored("a", "a.pdf", [1]).attachment, path: "arquivos/a/a.pdf" }],
    };
    const zip = zipSync({ "foco-anexos.json": strToU8(JSON.stringify(manifest)) });
    expect(parseAttachmentsZip(zip)).toEqual({
      ok: false,
      error: "O backup de anexos está incompleto.",
    });
  });

  it("round-trips files on a project and on a note", () => {
    const onProject = stored("p", "planta.pdf", [4]);
    const onNote = stored("n", "foto.jpg", [5]);
    const items: StoredAttachment[] = [
      { ...onProject, attachment: { ...onProject.attachment, taskId: undefined, projectId: "p1" } },
      { ...onNote, attachment: { ...onNote.attachment, taskId: undefined, noteId: "n1" } },
    ];
    const result = parseAttachmentsZip(buildAttachmentsZip(items, "2026-12-18T12:00:00.000Z"));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.items.map((item) => [item.attachment.projectId, item.attachment.noteId])).toEqual(
      [
        ["p1", undefined],
        [undefined, "n1"],
      ],
    );
    expect(result.items.every((item) => item.attachment.taskId === undefined)).toBe(true);
  });

  it("still reads a backup made before projects and notes had files", () => {
    const item = stored("a", "a.pdf", [1]);
    const manifest = {
      app: "foco-anexos",
      formatVersion: 1,
      exportedAt: "2026-12-18T12:00:00.000Z",
      attachments: [{ ...item.attachment, path: "arquivos/a/a.pdf" }],
    };
    const zip = zipSync({
      "foco-anexos.json": strToU8(JSON.stringify(manifest)),
      "arquivos/a/a.pdf": new Uint8Array([1]),
    });
    const result = parseAttachmentsZip(zip);
    expect(result.ok && result.items[0]?.attachment.taskId).toBe("t1");
  });

  it("refuses a file that names two owners", () => {
    const item = stored("a", "a.pdf", [1]);
    const manifest = {
      app: "foco-anexos",
      formatVersion: 2,
      exportedAt: "2026-12-18T12:00:00.000Z",
      attachments: [{ ...item.attachment, noteId: "n1", path: "arquivos/a/a.pdf" }],
    };
    const zip = zipSync({
      "foco-anexos.json": strToU8(JSON.stringify(manifest)),
      "arquivos/a/a.pdf": new Uint8Array([1]),
    });
    expect(parseAttachmentsZip(zip).ok).toBe(false);
  });

  it("names the file by day", () => {
    expect(attachmentsZipFileName("2026-12-18")).toBe("foco-anexos-2026-12-18.zip");
  });
});
