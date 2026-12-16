import { describe, expect, it } from "vitest";
import type { Project, Task } from "../data/types";
import { buildProjectCopy, copyProjectName } from "./projectTemplate";

const NOW = "2026-12-16T21:00:00.000Z";

function idMaker() {
  let n = 0;
  return () => `new-${++n}`;
}

const project: Project = {
  id: "p1",
  name: "Compiladores",
  area: "faculdade",
  dueDate: "2026-12-20",
  status: "archived",
  description: "Entregar o parser",
  icon: "code",
  sections: [
    { id: "s1", name: "Pesquisa" },
    { id: "s2", name: "Entrega" },
  ],
  createdAt: "2026-11-01T12:00:00.000Z",
  updatedAt: "2026-12-01T12:00:00.000Z",
};

function task(id: string, extra: Partial<Task> = {}): Task {
  return {
    id,
    title: `Tarefa ${id}`,
    projectId: "p1",
    priority: "medium",
    done: false,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
    ...extra,
  };
}

describe("copyProjectName", () => {
  it("adds (cópia)", () => {
    expect(copyProjectName("Compiladores")).toBe("Compiladores (cópia)");
  });
});

describe("buildProjectCopy", () => {
  it("copies the project as an active one without deadline, with new section ids", () => {
    const { project: copy } = buildProjectCopy(project, [], { now: NOW, newId: idMaker() });
    expect(copy).toEqual({
      id: "new-3",
      name: "Compiladores (cópia)",
      area: "faculdade",
      status: "active",
      description: "Entregar o parser",
      icon: "code",
      sections: [
        { id: "new-1", name: "Pesquisa" },
        { id: "new-2", name: "Entrega" },
      ],
      createdAt: NOW,
      updatedAt: NOW,
    });
  });

  it("leaves out optional fields the project does not have", () => {
    const plain: Project = { ...project, description: undefined, icon: undefined, sections: [] };
    delete plain.description;
    delete plain.icon;
    const { project: copy } = buildProjectCopy(plain, [], { now: NOW, newId: idMaker() });
    expect(copy).not.toHaveProperty("description");
    expect(copy).not.toHaveProperty("icon");
    expect(copy).not.toHaveProperty("sections");
  });

  it("copies tasks open and undated, mapping parents and sections, in creation order", () => {
    const tasks = [
      task("b", {
        createdAt: "2026-12-02T12:00:00.000Z",
        done: true,
        doneAt: "2026-12-03T12:00:00.000Z",
        dueDate: "2026-12-10",
        dueTime: "09:00",
        repeat: { type: "daily", interval: 1 },
        priority: "high",
        notes: "ler cap. 3",
        sectionId: "s2",
      }),
      task("a", { createdAt: "2026-12-01T12:00:00.000Z", sectionId: "gone" }),
      task("c", { createdAt: "2026-12-03T12:00:00.000Z", parentId: "b", sectionId: "s2" }),
      task("other", { projectId: "p2" }),
    ];
    const { project: copy, tasks: copied } = buildProjectCopy(project, tasks, {
      now: NOW,
      newId: idMaker(),
    });
    // ids: s1 new-1, s2 new-2, project new-3, tasks a new-4, b new-5, c new-6
    expect(copied).toEqual([
      {
        id: "new-4",
        title: "Tarefa a",
        projectId: copy.id,
        priority: "medium",
        done: false,
        createdAt: "2026-12-16T21:00:00.000Z",
        updatedAt: "2026-12-16T21:00:00.000Z",
      },
      {
        id: "new-5",
        title: "Tarefa b",
        projectId: copy.id,
        priority: "high",
        done: false,
        notes: "ler cap. 3",
        sectionId: "new-2",
        createdAt: "2026-12-16T21:00:00.001Z",
        updatedAt: "2026-12-16T21:00:00.001Z",
      },
      {
        id: "new-6",
        title: "Tarefa c",
        projectId: copy.id,
        priority: "medium",
        done: false,
        parentId: "new-5",
        createdAt: "2026-12-16T21:00:00.002Z",
        updatedAt: "2026-12-16T21:00:00.002Z",
      },
    ]);
  });
});
