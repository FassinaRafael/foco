import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../db";
import { buildSeed, loadSeed } from "../seed";
import { createArea, deleteArea, renameArea, restoreArea } from "./areasRepo";
import { createEvent, deleteEvent, restoreEvent, updateEvent } from "./eventsRepo";
import {
  createHabit,
  deleteHabit,
  restoreHabit,
  setHabitCount,
  setHabitDone,
  updateHabit,
} from "./habitsRepo";
import { createNote, deleteNote, duplicateNote, updateNote } from "./notesRepo";
import { createProject, setProjectStatus } from "./projectsRepo";
import {
  createTask,
  deleteTask,
  rescheduleTasks,
  restoreTaskDates,
  restoreTasks,
  setTaskDone,
  undoTaskDone,
  updateTask,
} from "./tasksRepo";

beforeEach(async () => {
  await db.delete();
  await db.open();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T10:30:00-03:00"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("tasksRepo", () => {
  it("creates a task with defaults and without empty optional fields", async () => {
    const task = await createTask({
      title: "  Estudar grafos ",
      dueDate: "",
      projectId: undefined,
    });
    expect(task).toMatchObject({ title: "Estudar grafos", priority: "medium", done: false });
    expect(task).not.toHaveProperty("dueDate");
    expect(await db.tasks.get(task.id)).toEqual(task);
  });

  it("clears optional fields when updated with an empty string", async () => {
    const task = await createTask({ title: "A", dueDate: "2026-12-20", dueTime: "10:00" });
    await updateTask(task.id, { dueDate: "", dueTime: "" });
    const stored = await db.tasks.get(task.id);
    expect(stored?.dueDate).toBeUndefined();
    expect(stored?.dueTime).toBeUndefined();
  });

  it("sets and clears doneAt", async () => {
    const task = await createTask({ title: "A" });
    await setTaskDone(task.id, true);
    expect(await db.tasks.get(task.id)).toMatchObject({ done: true, doneAt: expect.any(String) });
    await setTaskDone(task.id, false);
    const stored = await db.tasks.get(task.id);
    expect(stored?.done).toBe(false);
    expect(stored?.doneAt).toBeUndefined();
  });

  it("creates the next occurrence of a repeating task only once", async () => {
    const task = await createTask({
      title: "Daily",
      dueDate: "2026-12-14",
      repeat: { type: "daily", interval: 1 },
    });
    await setTaskDone(task.id, true);
    await setTaskDone(task.id, false);
    await setTaskDone(task.id, true);

    const next = await db.tasks.where("dueDate").equals("2026-12-15").toArray();
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ title: "Daily", done: false, repeat: { type: "daily" } });
    expect(next[0]?.id).not.toBe(task.id);
  });

  it("undoes a completion and removes the occurrence it created", async () => {
    const task = await createTask({
      title: "Daily",
      dueDate: "2026-12-14",
      repeat: { type: "daily", interval: 1 },
    });
    const result = await setTaskDone(task.id, true);
    expect(result.spawnedId).toEqual(expect.any(String));

    await undoTaskDone(task.id, result);
    expect(await db.tasks.get(task.id)).toMatchObject({ done: false });
    expect(await db.tasks.count()).toBe(1);
  });

  it("keeps a created occurrence that was already completed", async () => {
    const task = await createTask({
      title: "Daily",
      dueDate: "2026-12-14",
      repeat: { type: "daily", interval: 1 },
    });
    const result = await setTaskDone(task.id, true);
    await setTaskDone(result.spawnedId!, true);

    await undoTaskDone(task.id, result);
    expect(await db.tasks.get(result.spawnedId!)).toMatchObject({ done: true });
  });

  it("reschedules tasks keeping the time and restores the old dates", async () => {
    const late = await createTask({ title: "A", dueDate: "2026-12-10", dueTime: "08:00" });
    const undated = await createTask({ title: "B" });
    const snapshot = await rescheduleTasks([late.id, undated.id, "missing"], "2026-12-16");

    expect(await db.tasks.get(late.id)).toMatchObject({ dueDate: "2026-12-16", dueTime: "08:00" });
    expect(await db.tasks.get(undated.id)).toMatchObject({ dueDate: "2026-12-16" });
    expect(snapshot.dates).toHaveLength(2);

    await restoreTaskDates(snapshot);
    expect((await db.tasks.get(late.id))?.dueDate).toBe("2026-12-10");
    const restored = await db.tasks.get(undated.id);
    expect(restored && "dueDate" in restored).toBe(false);
  });

  it("does not undo a reschedule over a date changed since", async () => {
    const task = await createTask({ title: "A", dueDate: "2026-12-10" });
    const snapshot = await rescheduleTasks([task.id], "2026-12-16");
    await updateTask(task.id, { dueDate: "2026-12-20" });

    await restoreTaskDates(snapshot);
    expect((await db.tasks.get(task.id))?.dueDate).toBe("2026-12-20");
  });

  it("keeps a created occurrence that was edited before the undo", async () => {
    const task = await createTask({
      title: "Daily",
      dueDate: "2026-12-14",
      repeat: { type: "daily", interval: 1 },
    });
    const result = await setTaskDone(task.id, true);
    vi.setSystemTime(new Date("2026-12-14T10:31:00-03:00"));
    await updateTask(result.spawnedId!, { title: "Daily, renamed" });

    await undoTaskDone(task.id, result);
    expect(await db.tasks.get(result.spawnedId!)).toMatchObject({ title: "Daily, renamed" });
  });

  it("deletes a task with its subtasks and restores them", async () => {
    const parent = await createTask({ title: "Pai" });
    await createTask({ title: "Filha", parentId: parent.id });
    const other = await createTask({ title: "Outra" });

    const snapshot = await deleteTask(parent.id);
    expect(snapshot.tasks).toHaveLength(2);
    expect(await db.tasks.count()).toBe(1);
    expect(await db.tasks.get(other.id)).toBeDefined();

    await restoreTasks(snapshot);
    expect(await db.tasks.count()).toBe(3);
  });
});

describe("habitsRepo", () => {
  it("keeps one log per habit per day", async () => {
    const habit = await createHabit({ name: "Água", schedule: { type: "daily" } });
    await setHabitDone(habit.id, "2026-12-14", true);
    await setHabitDone(habit.id, "2026-12-14", true);
    expect(await db.habitLogs.count()).toBe(1);

    await setHabitDone(habit.id, "2026-12-14", false);
    await setHabitDone(habit.id, "2026-12-14", false);
    expect(await db.habitLogs.count()).toBe(0);
  });
});

describe("habitsRepo with a goal", () => {
  const DAY = "2026-12-14";

  async function state(habitId: string) {
    const count = await db.habitCounts.where("[habitId+date]").equals([habitId, DAY]).first();
    const done = (await db.habitLogs.where("[habitId+date]").equals([habitId, DAY]).count()) > 0;
    return { count: count?.count ?? 0, done };
  }

  it("marks the day done only when the count reaches the goal", async () => {
    const habit = await createHabit({
      name: "Água",
      schedule: { type: "daily" },
      goal: { amount: 3, unit: "copos" },
    });
    await setHabitCount(habit.id, DAY, 2);
    expect(await state(habit.id)).toEqual({ count: 2, done: false });
    await setHabitCount(habit.id, DAY, 3);
    expect(await state(habit.id)).toEqual({ count: 3, done: true });
    await setHabitCount(habit.id, DAY, 5);
    expect(await state(habit.id)).toEqual({ count: 5, done: true });
    await setHabitCount(habit.id, DAY, 2);
    expect(await state(habit.id)).toEqual({ count: 2, done: false });
    await setHabitCount(habit.id, DAY, -4);
    expect(await state(habit.id)).toEqual({ count: 0, done: false });
    expect(await db.habitCounts.count()).toBe(0);
  });

  it("fills the goal when marked done and clears the day when unmarked", async () => {
    const habit = await createHabit({
      name: "Água",
      schedule: { type: "daily" },
      goal: { amount: 3 },
    });
    await setHabitCount(habit.id, DAY, 1);
    await setHabitDone(habit.id, DAY, true);
    expect(await state(habit.id)).toEqual({ count: 3, done: true });

    await setHabitCount(habit.id, DAY, 6);
    await setHabitDone(habit.id, DAY, true);
    expect(await state(habit.id)).toEqual({ count: 6, done: true }); // never lowers it

    await setHabitDone(habit.id, DAY, false);
    expect(await state(habit.id)).toEqual({ count: 0, done: false });
  });

  it("re-checks today's count when the goal changes", async () => {
    // The clock is faked to 2026-12-14 (DAY) in beforeEach.
    const habit = await createHabit({
      name: "Água",
      schedule: { type: "daily" },
      goal: { amount: 8 },
    });
    await setHabitCount(habit.id, DAY, 6);
    await updateHabit(habit.id, { goal: { amount: 5 } });
    expect(await state(habit.id)).toEqual({ count: 6, done: true });
    await updateHabit(habit.id, { goal: { amount: 10 } });
    expect(await state(habit.id)).toEqual({ count: 6, done: false });
  });

  it("ignores counts for habits without a goal", async () => {
    const habit = await createHabit({ name: "Ler", schedule: { type: "daily" } });
    await setHabitCount(habit.id, DAY, 4);
    expect(await state(habit.id)).toEqual({ count: 0, done: false });
  });

  it("deletes and restores the counts with the habit", async () => {
    const habit = await createHabit({
      name: "Água",
      schedule: { type: "daily" },
      goal: { amount: 3 },
    });
    await setHabitCount(habit.id, DAY, 2);
    const snapshot = await deleteHabit(habit.id);
    expect(await db.habitCounts.count()).toBe(0);
    if (snapshot) await restoreHabit(snapshot);
    expect(await state(habit.id)).toEqual({ count: 2, done: false });
  });
});

describe("notesRepo and projectsRepo", () => {
  it("updates the note timestamp and deletes it", async () => {
    const note = await createNote({ title: "Ideia" });
    vi.setSystemTime(new Date("2026-12-14T11:00:00-03:00"));
    await updateNote(note.id, { content: "texto", pinned: true });
    const stored = await db.notes.get(note.id);
    expect(stored).toMatchObject({ content: "texto", pinned: true });
    expect((stored?.updatedAt ?? "") > note.updatedAt).toBe(true);

    expect(await deleteNote(note.id)).toMatchObject({ id: note.id });
    expect(await db.notes.count()).toBe(0);
  });

  it("duplicates a note unpinned, with the same text and project", async () => {
    const note = await createNote({
      title: "Plano",
      content: "<p>oi</p>",
      format: "html",
      projectId: "proj-tcc",
      pinned: true,
    });
    const copy = await duplicateNote(note);
    expect(copy).toMatchObject({
      title: "Plano (cópia)",
      content: "<p>oi</p>",
      format: "html",
      projectId: "proj-tcc",
      pinned: false,
    });
    expect(copy.id).not.toBe(note.id);
    expect(await db.notes.count()).toBe(2);

    expect((await duplicateNote({ title: " ", content: "texto" })).title).toBe("");
  });

  it("keeps the note timestamp when only the pin or the project changes", async () => {
    const note = await createNote({ title: "Ideia" });
    vi.setSystemTime(new Date("2026-12-14T11:00:00-03:00"));
    await updateNote(note.id, { pinned: true, projectId: "proj-tcc" });
    const stored = await db.notes.get(note.id);
    expect(stored).toMatchObject({ pinned: true, projectId: "proj-tcc" });
    expect(stored?.updatedAt).toBe(note.updatedAt);
  });

  it("archives a project", async () => {
    const project = await createProject({ name: "TCC", area: "faculdade" });
    await setProjectStatus(project.id, "archived");
    expect((await db.projects.get(project.id))?.status).toBe("archived");
  });
});

describe("habitsRepo deletion", () => {
  it("deletes a habit with its logs only, and restores both", async () => {
    const habit = await createHabit({ name: "Ler", schedule: { type: "daily" } });
    const other = await createHabit({ name: "Correr", schedule: { type: "daily" } });
    await setHabitDone(habit.id, "2026-12-13", true);
    await setHabitDone(habit.id, "2026-12-14", true);
    await setHabitDone(other.id, "2026-12-14", true);

    const snapshot = await deleteHabit(habit.id);
    expect(snapshot?.habit).toEqual(habit);
    expect(snapshot?.logs).toHaveLength(2);
    expect(await db.habits.get(habit.id)).toBeUndefined();
    expect(await db.habitLogs.where("habitId").equals(habit.id).count()).toBe(0);
    expect(await db.habitLogs.where("habitId").equals(other.id).count()).toBe(1);

    if (snapshot) await restoreHabit(snapshot);
    expect(await db.habits.get(habit.id)).toEqual(habit);
    expect(await db.habitLogs.where("habitId").equals(habit.id).count()).toBe(2);

    expect(await deleteHabit("missing")).toBeUndefined();
  });
});

describe("areasRepo", () => {
  it("starts with the default areas, in order", async () => {
    expect((await db.areas.orderBy("createdAt").toArray()).map((area) => area.name)).toEqual([
      "Faculdade",
      "Estágio",
      "Pessoal",
    ]);
  });

  it("creates an area once per name, renames it and deletes it only when unused", async () => {
    const tcc = await createArea("  TCC ");
    expect(tcc.name).toBe("TCC");
    expect((await createArea("tcc")).id).toBe(tcc.id);
    await expect(createArea("   ")).rejects.toThrow();

    await renameArea(tcc.id, "TCC 2027");
    expect((await db.areas.get(tcc.id))?.name).toBe("TCC 2027");

    const project = await createProject({ name: "Monografia", area: tcc.id });
    expect(await deleteArea(tcc.id)).toEqual({ ok: false, reason: "inUse" });
    await db.projects.delete(project.id);

    const deleted = await deleteArea(tcc.id);
    expect(deleted.ok).toBe(true);
    expect(await db.areas.get(tcc.id)).toBeUndefined();
    if (deleted.ok) await restoreArea(deleted.area);
    expect((await db.areas.get(tcc.id))?.name).toBe("TCC 2027");
    expect(await deleteArea("missing")).toEqual({ ok: false, reason: "missing" });
  });
});

describe("eventsRepo", () => {
  it("creates, updates (removing the end) and deletes an event with undo", async () => {
    const event = await createEvent({
      title: "  Reunião ",
      start: "2026-12-15T12:00:00.000Z",
      end: "2026-12-15T13:00:00.000Z",
    });
    expect(event).toMatchObject({ title: "Reunião", source: "local" });

    await updateEvent(event.id, { title: "Reunião de time", end: undefined });
    const updated = await db.events.get(event.id);
    expect(updated?.title).toBe("Reunião de time");
    expect(updated).not.toHaveProperty("end");

    const snapshot = await deleteEvent(event.id);
    expect(await db.events.get(event.id)).toBeUndefined();
    expect(snapshot).toEqual(updated);
    if (snapshot) await restoreEvent(snapshot);
    expect(await db.events.get(event.id)).toEqual(updated);

    expect(await deleteEvent("missing")).toBeUndefined();
  });

  it("omits an empty end", async () => {
    const event = await createEvent({ title: "A", start: "2026-12-15T12:00:00.000Z" });
    expect(event).not.toHaveProperty("end");
  });
});

describe("seed", () => {
  it("moves the example data to the given day", () => {
    const seed = buildSeed("2027-03-01");
    const today = seed.tasks.filter((task) => task.dueDate === "2027-03-01");
    expect(today.length).toBeGreaterThan(0);
    expect(seed.habitLogs.some((log) => log.date === "2027-03-01")).toBe(true);
  });

  it("only loads into an empty database", async () => {
    expect(await loadSeed("2026-12-14")).toBe(true);
    const tasks = await db.tasks.count();
    expect(await loadSeed("2026-12-14")).toBe(false);
    expect(await db.tasks.count()).toBe(tasks);
  });
});
