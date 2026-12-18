import { describe, expect, it } from "vitest";
import type { Attachment } from "../data/types";
import {
  MAX_ATTACHMENT_BYTES,
  attachmentsSize,
  countAttachments,
  countNoteAttachments,
  fitWithin,
  formatFileKind,
  formatFileSize,
  isTooBig,
  jpegName,
  shouldShrinkPhoto,
  sortAttachments,
  summarizeAttachments,
  tooBigMessage,
} from "./attachments";

const MB = 1024 * 1024;

function attachment(
  id: string,
  taskId: string,
  createdAt = "2026-12-18T10:00:00.000Z",
): Attachment {
  return { id, taskId, name: `${id}.pdf`, type: "application/pdf", size: MB, createdAt };
}

describe("attachment limits", () => {
  it("allows exactly 10 MB and refuses anything above", () => {
    expect(isTooBig(MAX_ATTACHMENT_BYTES)).toBe(false);
    expect(isTooBig(MAX_ATTACHMENT_BYTES + 1)).toBe(true);
  });

  it("explains a file over the limit with its size", () => {
    expect(tooBigMessage("Aula gravada.mp4", 48 * MB)).toBe(
      "Aula gravada.mp4 tem 48 MB e não foi anexado. O limite é 10 MB por arquivo.",
    );
  });
});

describe("photo shrinking", () => {
  it("shrinks big or wide JPEG, PNG and WebP photos only", () => {
    expect(shouldShrinkPhoto("image/jpeg", 4 * MB, 4000, 3000)).toBe(true);
    expect(shouldShrinkPhoto("image/png", 300_000, 2400, 1080)).toBe(true);
    expect(shouldShrinkPhoto("image/webp", 300_000, 1200, 900)).toBe(false);
    expect(shouldShrinkPhoto("image/gif", 4 * MB, 4000, 3000)).toBe(false);
    expect(shouldShrinkPhoto("application/pdf", 4 * MB, 0, 0)).toBe(false);
  });

  it("fits the longest side within 2000 px, keeping the proportions", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 2000, height: 1500 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1500, height: 2000 });
    expect(fitWithin(1200, 900)).toEqual({ width: 1200, height: 900 });
  });

  it("saves a shrunk photo with a .jpg name", () => {
    expect(jpegName("Quadro da aula.png")).toBe("Quadro da aula.jpg");
    expect(jpegName("IMG_2041.JPEG")).toBe("IMG_2041.jpg");
    expect(jpegName("sem-extensao")).toBe("sem-extensao.jpg");
  });
});

describe("formatting", () => {
  it("writes sizes the Brazilian way", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(820 * 1024)).toBe("820 KB");
    expect(formatFileSize(1.4 * MB)).toBe("1,4 MB");
    expect(formatFileSize(48 * MB)).toBe("48 MB");
  });

  it("names the kind of file", () => {
    expect(formatFileKind("Quadro.jpg", "image/jpeg")).toBe("Foto");
    expect(formatFileKind("Modelo.pdf", "application/pdf")).toBe("PDF");
    expect(formatFileKind("Relatório.docx", "")).toBe("DOCX");
    expect(formatFileKind("arquivo", "")).toBe("Arquivo");
  });
});

describe("counting and summing", () => {
  it("counts a subtask's files on its own row and on its task's row", () => {
    const tasks = [{ id: "t1" }, { id: "s1", parentId: "t1" }, { id: "t2" }];
    const counts = countAttachments(
      [attachment("a", "t1"), attachment("b", "s1"), attachment("c", "s1")],
      tasks,
    );
    expect(counts.get("t1")).toBe(3);
    expect(counts.get("s1")).toBe(2);
    expect(counts.has("t2")).toBe(false);
  });

  it("sorts in the order they were added", () => {
    const later = attachment("b", "t1", "2026-12-18T11:00:00.000Z");
    const earlier = attachment("a", "t1", "2026-12-18T09:00:00.000Z");
    expect(sortAttachments([later, earlier]).map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("sums sizes and summarizes files per task", () => {
    const list = [attachment("a", "t1"), attachment("b", "t1"), attachment("c", "t2")];
    expect(attachmentsSize(list)).toBe(3 * MB);
    expect(summarizeAttachments(list)).toBe("3 arquivos em 2 tarefas");
    expect(summarizeAttachments([attachment("a", "t1")])).toBe("1 arquivo em 1 tarefa");
    expect(summarizeAttachments([])).toBe("Nenhum anexo neste aparelho.");
  });
  it("names the tasks, notes and projects that have files", () => {
    const onNote = (id: string, noteId: string): Attachment => ({
      ...attachment(id, "x"),
      taskId: undefined,
      noteId,
    });
    const onProject = (id: string, projectId: string): Attachment => ({
      ...attachment(id, "x"),
      taskId: undefined,
      projectId,
    });
    const list = [
      attachment("a", "t1"),
      onNote("b", "n1"),
      onNote("c", "n2"),
      onProject("d", "p1"),
    ];
    expect(summarizeAttachments(list)).toBe("4 arquivos em 1 tarefa, 2 notas e 1 projeto");
    expect(summarizeAttachments([onNote("b", "n1")])).toBe("1 arquivo em 1 nota");
    expect(countNoteAttachments(list)).toEqual(
      new Map([
        ["n1", 1],
        ["n2", 1],
      ]),
    );
    expect(countAttachments(list, []).size).toBe(1);
  });
});
