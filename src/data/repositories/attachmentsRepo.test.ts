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
    const result = await addAttachment(task.id, file("Modelo.pdf", 3));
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
      task.id,
      file("Aula.mp4", 10 * 1024 * 1024 + 1, "video/mp4"),
    );
    expect(result).toEqual({ ok: false, reason: "too-big" });
    expect(await db.attachments.count()).toBe(0);
    expect(await db.attachmentFiles.count()).toBe(0);
  });

  it("deletes one attachment and brings it back with its bytes", async () => {
    const task = await createTask({ title: "Relatório" });
    const result = await addAttachment(task.id, file("Modelo.pdf", 2));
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
    await addAttachment(task.id, file("a.pdf", 1));
    await addAttachment(subtask.id, file("b.pdf", 1));
    await addAttachment(other.id, file("c.pdf", 1));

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
    await addAttachment(task.id, file("a.pdf", 1));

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
    await addAttachment(task.id, file("a.pdf", 1));
    await addAttachment(task.id, file("b.pdf", 2));
    const previous = await clearAttachments();
    expect(previous).toHaveLength(2);
    expect(await readAllAttachments()).toEqual([]);
    await restoreAttachments(previous);
    expect((await readAllAttachments()).map((item) => item.attachment.name).sort()).toEqual([
      "a.pdf",
      "b.pdf",
    ]);
  });
});
