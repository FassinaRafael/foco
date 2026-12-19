import { Dexie } from "dexie";
import { describe, expect, it } from "vitest";
import { FocoDB } from "./db";

describe("FocoDB migrations", () => {
  it("upgrades a version-1 database: default areas appear and projects keep theirs", async () => {
    const name = "foco-migration-test";
    await Dexie.delete(name);

    const v1 = new Dexie(name);
    v1.version(1).stores({
      projects: "id, status, area, dueDate, updatedAt",
      tasks: "id, dueDate, projectId, parentId, doneAt, [projectId+dueDate], updatedAt",
      notes: "id, projectId, updatedAt",
      habits: "id, createdAt",
      habitLogs: "id, habitId, date, &[habitId+date]",
      events: "id, start",
    });
    await v1.table("projects").add({
      id: "p1",
      name: "Compiladores",
      area: "faculdade",
      status: "active",
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    });
    v1.close();

    const upgraded = new FocoDB(name);
    expect((await upgraded.areas.orderBy("createdAt").toArray()).map((area) => area.id)).toEqual([
      "faculdade",
      "estagio",
      "pessoal",
    ]);
    expect((await upgraded.projects.get("p1"))?.area).toBe("faculdade");
    upgraded.close();
    await Dexie.delete(name);
  });

  it("upgrades a version-3 database: tasks keep their data and can be found by section", async () => {
    const name = "foco-migration-v4-test";
    await Dexie.delete(name);

    const v3 = new Dexie(name);
    v3.version(1).stores({
      projects: "id, status, area, dueDate, updatedAt",
      tasks: "id, dueDate, projectId, parentId, doneAt, [projectId+dueDate], updatedAt",
      notes: "id, projectId, updatedAt",
      habits: "id, createdAt",
      habitLogs: "id, habitId, date, &[habitId+date]",
      events: "id, start",
    });
    v3.version(2).stores({ areas: "id, createdAt" });
    v3.version(3).stores({ habitCounts: "id, habitId, &[habitId+date]" });
    await v3.table("tasks").add({
      id: "t1",
      title: "Ler artigo",
      projectId: "p1",
      priority: "medium",
      done: false,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    });
    v3.close();

    const upgraded = new FocoDB(name);
    expect((await upgraded.tasks.get("t1"))?.title).toBe("Ler artigo");
    await upgraded.tasks.update("t1", { sectionId: "s1" });
    expect(
      (await upgraded.tasks.where("sectionId").equals("s1").toArray()).map((t) => t.id),
    ).toEqual(["t1"]);
    expect(upgraded.verno).toBe(8);
    upgraded.close();
    await Dexie.delete(name);
  });

  it("upgrades a version-4 database to 5: events keep their data and focus sessions can be saved", async () => {
    const name = "foco-migration-v5-test";
    await Dexie.delete(name);

    const v4 = new Dexie(name);
    v4.version(1).stores({
      projects: "id, status, area, dueDate, updatedAt",
      tasks: "id, dueDate, projectId, parentId, doneAt, [projectId+dueDate], updatedAt",
      notes: "id, projectId, updatedAt",
      habits: "id, createdAt",
      habitLogs: "id, habitId, date, &[habitId+date]",
      events: "id, start",
    });
    v4.version(2).stores({ areas: "id, createdAt" });
    v4.version(3).stores({ habitCounts: "id, habitId, &[habitId+date]" });
    v4.version(4).stores({
      tasks: "id, dueDate, projectId, parentId, doneAt, sectionId, [projectId+dueDate], updatedAt",
    });
    await v4.table("events").add({
      id: "e1",
      title: "Aula",
      start: "2026-12-14T11:00:00.000Z",
      source: "local",
    });
    v4.close();

    const upgraded = new FocoDB(name);
    expect(await upgraded.events.get("e1")).toMatchObject({ title: "Aula" });
    await upgraded.focusSessions.add({
      id: "f1",
      title: "Aula",
      startedAt: "2026-12-14T11:00:00.000Z",
      endedAt: "2026-12-14T11:25:00.000Z",
      minutes: 25,
    });
    expect(await upgraded.focusSessions.orderBy("startedAt").primaryKeys()).toEqual(["f1"]);
    expect(upgraded.verno).toBe(8);
    upgraded.close();
    await Dexie.delete(name);
  });

  it("upgrades a version-5 database to 6: tasks keep their data and can get attachments", async () => {
    const name = "foco-migration-v6-test";
    await Dexie.delete(name);

    const v5 = new Dexie(name);
    v5.version(1).stores({
      projects: "id, status, area, dueDate, updatedAt",
      tasks: "id, dueDate, projectId, parentId, doneAt, [projectId+dueDate], updatedAt",
      notes: "id, projectId, updatedAt",
      habits: "id, createdAt",
      habitLogs: "id, habitId, date, &[habitId+date]",
      events: "id, start",
    });
    v5.version(2).stores({ areas: "id, createdAt" });
    v5.version(3).stores({ habitCounts: "id, habitId, &[habitId+date]" });
    v5.version(4).stores({
      tasks: "id, dueDate, projectId, parentId, doneAt, sectionId, [projectId+dueDate], updatedAt",
    });
    v5.version(5).stores({ focusSessions: "id, startedAt" });
    await v5.table("tasks").add({ id: "t1", title: "Relatório", done: false, priority: "medium" });
    v5.close();

    const upgraded = new FocoDB(name);
    expect(await upgraded.tasks.get("t1")).toMatchObject({ title: "Relatório" });
    await upgraded.attachments.add({
      id: "a1",
      taskId: "t1",
      name: "Modelo.pdf",
      type: "application/pdf",
      size: 3,
      createdAt: "2026-12-18T10:00:00.000Z",
    });
    await upgraded.attachmentFiles.add({ id: "a1", data: new Uint8Array([1, 2, 3]).buffer });
    expect(await upgraded.attachments.where("taskId").equals("t1").primaryKeys()).toEqual(["a1"]);
    expect(upgraded.verno).toBe(8);
    upgraded.close();
    await Dexie.delete(name);
  });
  it("upgrades a version-6 database to 7: old files stay on their tasks, projects and notes get files", async () => {
    const name = "foco-migration-v7-test";
    await Dexie.delete(name);

    const v6 = new Dexie(name);
    v6.version(1).stores({
      projects: "id, status, area, dueDate, updatedAt",
      tasks: "id, dueDate, projectId, parentId, doneAt, [projectId+dueDate], updatedAt",
      notes: "id, projectId, updatedAt",
      habits: "id, createdAt",
      habitLogs: "id, habitId, date, &[habitId+date]",
      events: "id, start",
    });
    v6.version(2).stores({ areas: "id, createdAt" });
    v6.version(3).stores({ habitCounts: "id, habitId, &[habitId+date]" });
    v6.version(4).stores({
      tasks: "id, dueDate, projectId, parentId, doneAt, sectionId, [projectId+dueDate], updatedAt",
    });
    v6.version(5).stores({ focusSessions: "id, startedAt" });
    v6.version(6).stores({ attachments: "id, taskId, createdAt", attachmentFiles: "id" });
    await v6.table("attachments").add({
      id: "a1",
      taskId: "t1",
      name: "Modelo.pdf",
      type: "application/pdf",
      size: 3,
      createdAt: "2026-12-18T10:00:00.000Z",
    });
    v6.close();

    const upgraded = new FocoDB(name);
    expect(await upgraded.attachments.where("taskId").equals("t1").primaryKeys()).toEqual(["a1"]);
    await upgraded.attachments.bulkAdd([
      {
        id: "p1",
        projectId: "proj",
        name: "a.pdf",
        type: "",
        size: 1,
        createdAt: "2026-12-18T11:00:00.000Z",
      },
      {
        id: "n1",
        noteId: "note",
        name: "b.pdf",
        type: "",
        size: 1,
        createdAt: "2026-12-18T11:00:00.000Z",
      },
    ]);
    expect(await upgraded.attachments.where("projectId").equals("proj").primaryKeys()).toEqual([
      "p1",
    ]);
    expect(await upgraded.attachments.where("noteId").equals("note").primaryKeys()).toEqual(["n1"]);
    expect(upgraded.verno).toBe(8);
    upgraded.close();
    await Dexie.delete(name);
  });
  it("upgrades a version-7 database to 8: notes stay and can get an Obsidian link", async () => {
    const name = "foco-migration-v8-test";
    await Dexie.delete(name);

    const v7 = new Dexie(name);
    v7.version(1).stores({
      projects: "id, status, area, dueDate, updatedAt",
      tasks: "id, dueDate, projectId, parentId, doneAt, [projectId+dueDate], updatedAt",
      notes: "id, projectId, updatedAt",
      habits: "id, createdAt",
      habitLogs: "id, habitId, date, &[habitId+date]",
      events: "id, start",
    });
    v7.version(2).stores({ areas: "id, createdAt" });
    v7.version(3).stores({ habitCounts: "id, habitId, &[habitId+date]" });
    v7.version(4).stores({
      tasks: "id, dueDate, projectId, parentId, doneAt, sectionId, [projectId+dueDate], updatedAt",
    });
    v7.version(5).stores({ focusSessions: "id, startedAt" });
    v7.version(6).stores({ attachments: "id, taskId, createdAt", attachmentFiles: "id" });
    v7.version(7).stores({ attachments: "id, taskId, projectId, noteId, createdAt" });
    const note = {
      id: "n1",
      title: "Ideias",
      content: "",
      pinned: false,
      createdAt: "2026-12-18T10:00:00.000Z",
      updatedAt: "2026-12-18T10:00:00.000Z",
    };
    await v7.table("notes").add(note);
    v7.close();

    const upgraded = new FocoDB(name);
    expect(await upgraded.notes.get("n1")).toEqual(note);
    expect(await upgraded.vaultLinks.count()).toBe(0);
    await upgraded.vaultLinks.put({
      id: "n1",
      path: "01_Inbox/Ideias.md",
      sha: "s1",
      body: "",
      noteUpdatedAt: note.updatedAt,
      sentAt: "2026-12-19T13:00:00.000Z",
      state: "synced",
    });
    expect((await upgraded.vaultLinks.get("n1"))?.path).toBe("01_Inbox/Ideias.md");
    expect(upgraded.verno).toBe(8);
    upgraded.close();
    await Dexie.delete(name);
  });
});
