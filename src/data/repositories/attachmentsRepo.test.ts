import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../db";
import {
  addAttachment,
  clearAttachments,
  deleteAttachment,
  getAttachmentData,
  readAllAttachments,
  restoreAttachments,
} from "./attachmentsRepo";
import { createProject, deleteProject, restoreProject } from "./projectsRepo";
import { createTask, deleteTask, restoreTasks } from "./tasksRepo";
import {
  createNote,
  deleteNote,
  duplicateNote,
  emptyNoteTrash,
  moveNoteToTrash,
  purgeExpiredNotes,
} from "./notesRepo";

beforeEach(async () => {
  await db.delete();
  await db.open();
});

function file(name: string, bytes: number, type = "application/pdf") {
  return { name, type, data: new Uint8Array(bytes).fill(7).buffer };
}

describe("attachmentsRepo", () => {
  it("stores the description apart from the bytes", async () => {
    const task = await createTask({ title: "Relatório" });
    const result = await addAttachment({ taskId: task.id }, file("Modelo.pdf", 3));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.attachment).toMatchObject({ taskId: task.id, name: "Modelo.pdf", size: 3 });
    expect(await db.attachments.count()).toBe(1);
    const data = await getAttachmentData(result.attachment.id);
    expect(Array.from(new Uint8Array(data ?? new ArrayBuffer(0)))).toEqual([7, 7, 7]);
  });

  it("refuses a file over 10 MB and stores nothing", async () => {
    const task = await createTask({ title: "Aula" });
    const result = await addAttachment(
      { taskId: task.id },
      file("Aula.mp4", 10 * 1024 * 1024 + 1, "video/mp4"),
    );
    expect(result).toEqual({ ok: false, reason: "too-big" });
    expect(await db.attachments.count()).toBe(0);
    expect(await db.attachmentFiles.count()).toBe(0);
  });

  it("deletes one attachment and brings it back with its bytes", async () => {
    const task = await createTask({ title: "Relatório" });
    const result = await addAttachment({ taskId: task.id }, file("Modelo.pdf", 2));
    if (!result.ok) throw new Error("not added");
    const snapshot = await deleteAttachment(result.attachment.id);
    expect(await db.attachments.count()).toBe(0);
    expect(await db.attachmentFiles.count()).toBe(0);
    await restoreAttachments(snapshot);
    expect(await getAttachmentData(result.attachment.id)).toBeDefined();
    expect(await db.attachments.get(result.attachment.id)).toEqual(result.attachment);
  });

  it("deletes a task's and its subtasks' files with it, and Desfazer brings them back", async () => {
    const task = await createTask({ title: "Seminário" });
    const subtask = await createTask({ title: "Slides", parentId: task.id });
    const other = await createTask({ title: "Outra" });
    await addAttachment({ taskId: task.id }, file("a.pdf", 1));
    await addAttachment({ taskId: subtask.id }, file("b.pdf", 1));
    await addAttachment({ taskId: other.id }, file("c.pdf", 1));

    const snapshot = await deleteTask(task.id);
    expect(snapshot.attachments).toHaveLength(2);
    expect((await db.attachments.toArray()).map((item) => item.taskId)).toEqual([other.id]);
    expect(await db.attachmentFiles.count()).toBe(1);

    await restoreTasks(snapshot);
    expect(await db.attachments.count()).toBe(3);
    expect(await db.attachmentFiles.count()).toBe(3);
  });

  it("deletes the files of a project's tasks only when the tasks go", async () => {
    const project = await createProject({ name: "TCC", area: "faculdade" });
    const task = await createTask({ title: "Capítulo 1", projectId: project.id });
    await addAttachment({ taskId: task.id }, file("a.pdf", 1));

    const snapshot = await deleteProject(project.id, "delete");
    expect(await db.attachments.count()).toBe(0);
    if (!snapshot) throw new Error("not deleted");
    await restoreProject(snapshot);
    expect(await db.attachments.count()).toBe(1);

    await deleteProject(project.id, "unlink");
    expect(await db.attachments.count()).toBe(1);
  });

  it("clears every attachment and restores them for undo", async () => {
    const task = await createTask({ title: "Relatório" });
    await addAttachment({ taskId: task.id }, file("a.pdf", 1));
    await addAttachment({ taskId: task.id }, file("b.pdf", 2));
    const previous = await clearAttachments();
    expect(previous).toHaveLength(2);
    expect(await readAllAttachments()).toEqual([]);
    await restoreAttachments(previous);
    expect((await readAllAttachments()).map((item) => item.attachment.name).sort()).toEqual([
      "a.pdf",
      "b.pdf",
    ]);
  });
  it("keeps a project's own files on the project", async () => {
    const project = await createProject({ name: "TCC", area: "faculdade" });
    const result = await addAttachment({ projectId: project.id }, file("planta.pdf", 2));
    expect(result.ok && result.attachment).toMatchObject({ projectId: project.id });
    expect(result.ok && result.attachment.taskId).toBeUndefined();
    expect(await db.attachments.where("projectId").equals(project.id).count()).toBe(1);
  });

  it("deletes a project's own files with it, in both modes, and Desfazer brings them back", async () => {
    const project = await createProject({ name: "TCC", area: "faculdade" });
    await addAttachment({ projectId: project.id }, file("planta.pdf", 2));

    const kept = await deleteProject(project.id, "unlink");
    expect(await db.attachments.count()).toBe(0);
    expect(await db.attachmentFiles.count()).toBe(0);
    if (!kept) throw new Error("not deleted");
    await restoreProject(kept);
    expect(await db.attachments.where("projectId").equals(project.id).count()).toBe(1);

    await deleteProject(project.id, "delete");
    expect(await db.attachments.count()).toBe(0);
  });

  it("copies a note's files when the note is duplicated", async () => {
    const note = await createNote({ title: "Reunião" });
    await addAttachment({ noteId: note.id }, file("quadro.jpg", 3, "image/jpeg"));
    const copy = await duplicateNote({ title: "Reunião", content: "" }, note.id);

    const copied = await db.attachments.where("noteId").equals(copy.id).toArray();
    expect(copied).toHaveLength(1);
    expect(copied[0]?.name).toBe("quadro.jpg");
    const original = await db.attachments.where("noteId").equals(note.id).first();
    expect(copied[0]?.id).not.toBe(original?.id);
    expect(await getAttachmentData(copied[0]?.id ?? "")).toEqual(new Uint8Array(3).fill(7).buffer);
  });

  it("erases a note's files only when the note is erased for good", async () => {
    const kept = await createNote({ title: "Na lixeira" });
    const erased = await createNote({ title: "Apagada" });
    const expired = await createNote({ title: "Velha" });
    for (const note of [kept, erased, expired]) {
      await addAttachment({ noteId: note.id }, file(`${note.title}.pdf`, 1));
    }

    await moveNoteToTrash(kept.id);
    expect(await db.attachments.count()).toBe(3);

    await deleteNote(erased.id);
    expect(await db.attachments.where("noteId").equals(erased.id).count()).toBe(0);

    await db.notes.update(expired.id, { deletedAt: "2026-11-01T10:00:00.000Z" });
    await purgeExpiredNotes("2026-12-18");
    expect(await db.attachments.where("noteId").equals(expired.id).count()).toBe(0);

    await emptyNoteTrash();
    expect(await db.attachments.count()).toBe(0);
    expect(await db.attachmentFiles.count()).toBe(0);
  });
});
