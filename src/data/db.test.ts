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
    expect(upgraded.verno).toBe(5);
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
    expect(upgraded.verno).toBe(5);
    upgraded.close();
    await Dexie.delete(name);
  });
});
