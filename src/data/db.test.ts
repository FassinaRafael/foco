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
});
