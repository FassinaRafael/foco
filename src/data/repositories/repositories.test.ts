import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../db";
import { buildSeed, loadSeed } from "../seed";
import { createFocusSession } from "../../domain/focus";
import { recordFocusSession } from "./focusRepo";
import { createArea, deleteArea, renameArea, restoreArea } from "./areasRepo";
import {
  createEvent,
  deleteEvent,
  restoreEvent,
  skipEventDay,
  unskipEventDay,
  updateEvent,
} from "./eventsRepo";
import {
  createHabit,
  deleteHabit,
  restoreHabit,
  setHabitCount,
  setHabitDone,
  updateHabit,
} from "./habitsRepo";
import {
  createNote,
  deleteNote,
  duplicateNote,
  emptyNoteTrash,
  moveNoteToTrash,
  purgeExpiredNotes,
  restoreNoteFromTrash,
  updateNote,
} from "./notesRepo";
import {
  createProject,
  deleteProject,
  duplicateProject,
  restoreProject,
  setProjectSections,
  setProjectStatus,
  updateProject,
} from "./projectsRepo";
import {
  applyRefit,
  applyWeekReview,
  createTask,
  deleteTask,
  planTasksForDay,
  rescheduleTasks,
  restoreTaskDates,
  restoreTasks,
  restoreUnfitTasks,
  setTaskDone,
  undoPlanTasks,
  undoRefit,
  unfitTasks,
  undoWeekReview,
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

  it("saves the reminder, clears it with the rest and passes it to the next occurrence", async () => {
    const task = await createTask({
      title: "Dentista",
      dueDate: "2026-12-14",
      dueTime: "15:00",
      remindBefore: 10,
      repeat: { type: "weekly", interval: 1, days: [1] },
    });
    expect(await db.tasks.get(task.id)).toMatchObject({ remindBefore: 10 });

    await setTaskDone(task.id, true);
    const [next] = await db.tasks.where("dueDate").equals("2026-12-21").toArray();
    expect(next).toMatchObject({ dueTime: "15:00", remindBefore: 10 });

    await updateTask(next!.id, { remindBefore: undefined });
    expect((await db.tasks.get(next!.id))?.remindBefore).toBeUndefined();
  });

  it("ticks the note's checklist item when a task made from it is done, and back", async () => {
    const content =
      '<ul data-type="taskList"><li data-checked="false" data-task-id="t-note" data-type="taskItem"><p>Comprar pão</p></li></ul>';
    const note = await createNote({ title: "Mercado", content, format: "html" });
    await createTask({ id: "t-note", title: "Comprar pão", noteId: note.id });
    vi.setSystemTime(new Date("2026-12-14T11:00:00-03:00"));

    const result = await setTaskDone("t-note", true);
    const ticked = await db.notes.get(note.id);
    expect(ticked?.content).toContain('data-checked="true" data-task-id="t-note"');
    expect(ticked?.updatedAt).toBe(note.updatedAt);

    await undoTaskDone("t-note", result);
    expect((await db.notes.get(note.id))?.content).toBe(content);
    expect(await db.tasks.get("t-note")).toMatchObject({ noteId: note.id, done: false });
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

  it("plans tasks into a day with the picked time and undoes it", async () => {
    const late = await createTask({ title: "Atrasada", dueDate: "2026-12-10", dueTime: "08:00" });
    const loose = await createTask({ title: "Solta" });
    const kept = await createTask({
      title: "Mantém hora",
      dueDate: "2026-12-18",
      dueTime: "07:00",
    });

    const snapshot = await planTasksForDay(
      [{ id: late.id, dueTime: "14:00" }, { id: loose.id }, { id: kept.id }, { id: "missing" }],
      "2026-12-14",
    );

    expect(await db.tasks.get(late.id)).toMatchObject({ dueDate: "2026-12-14", dueTime: "14:00" });
    const planned = await db.tasks.get(loose.id);
    expect(planned?.dueDate).toBe("2026-12-14");
    expect(planned && "dueTime" in planned).toBe(false);
    expect(await db.tasks.get(kept.id)).toMatchObject({ dueDate: "2026-12-14", dueTime: "07:00" });
    expect(snapshot.items).toHaveLength(3);

    await undoPlanTasks(snapshot);
    expect(await db.tasks.get(late.id)).toMatchObject({ dueDate: "2026-12-10", dueTime: "08:00" });
    const restored = await db.tasks.get(loose.id);
    expect(restored && "dueDate" in restored).toBe(false);
    expect(await db.tasks.get(kept.id)).toMatchObject({ dueDate: "2026-12-18", dueTime: "07:00" });
  });

  it("fits tasks into the day with their duration, and undoes it", async () => {
    const loose = await createTask({ title: "Solta" });
    const hand = await createTask({ title: "Minha", dueDate: "2026-12-12", dueTime: "08:00" });

    const snapshot = await planTasksForDay(
      [
        { id: loose.id, dueTime: "10:35", minutes: 45, fitted: true },
        { id: hand.id, dueTime: "11:30", minutes: 30, fitted: true },
      ],
      "2026-12-14",
    );
    expect(await db.tasks.get(loose.id)).toMatchObject({
      dueDate: "2026-12-14",
      dueTime: "10:35",
      minutes: 45,
      fitted: "2026-12-14",
    });

    await undoPlanTasks(snapshot);
    const back = await db.tasks.get(loose.id);
    expect(back && ("dueDate" in back || "minutes" in back || "fitted" in back)).toBe(false);
    expect(await db.tasks.get(hand.id)).toMatchObject({ dueDate: "2026-12-12", dueTime: "08:00" });
  });

  it("forgets the fitted mark when the time or date is set by hand", async () => {
    const task = await createTask({ title: "A" });
    await planTasksForDay([{ id: task.id, dueTime: "10:35", fitted: true }], "2026-12-14");
    await updateTask(task.id, { dueTime: "16:00" });
    const stored = await db.tasks.get(task.id);
    expect(stored?.dueTime).toBe("16:00");
    expect(stored && "fitted" in stored && stored.fitted !== undefined).toBe(false);
  });

  it("moves fitted tasks when the day runs late, and puts them back", async () => {
    const a = await createTask({ title: "A" });
    const b = await createTask({ title: "B" });
    await planTasksForDay(
      [
        { id: a.id, dueTime: "09:00", fitted: true },
        { id: b.id, dueTime: "09:40", fitted: true },
      ],
      "2026-12-14",
    );
    // B was set by hand after the plan: the refit leaves it alone.
    await updateTask(b.id, { dueTime: "09:45" });

    const applied = await applyRefit(
      [
        { id: a.id, from: "09:00", to: "10:30" },
        { id: b.id, from: "09:40", to: "11:10" },
      ],
      "2026-12-14",
    );
    expect(applied.map((move) => move.id)).toEqual([a.id]);
    expect((await db.tasks.get(a.id))?.dueTime).toBe("10:30");
    expect((await db.tasks.get(b.id))?.dueTime).toBe("09:45");

    await undoRefit(applied, "2026-12-14");
    expect((await db.tasks.get(a.id))?.dueTime).toBe("09:00");
  });

  it("takes the time off tasks that didn't fit, or moves them to tomorrow, with undo", async () => {
    const a = await createTask({ title: "A" });
    const b = await createTask({ title: "B" });
    await planTasksForDay(
      [
        { id: a.id, dueTime: "20:00", minutes: 60, fitted: true },
        { id: b.id, dueTime: "21:00", minutes: 60, fitted: true },
      ],
      "2026-12-14",
    );

    const tomorrow = await unfitTasks([a.id], "2026-12-15");
    const kept = await unfitTasks([b.id]);
    expect(await db.tasks.get(a.id)).toMatchObject({ dueDate: "2026-12-15", minutes: 60 });
    expect((await db.tasks.get(a.id))?.dueTime).toBeUndefined();
    expect((await db.tasks.get(b.id))?.dueDate).toBe("2026-12-14");
    expect((await db.tasks.get(b.id))?.dueTime).toBeUndefined();
    expect((await db.tasks.get(b.id))?.fitted).toBeUndefined();

    await restoreUnfitTasks(tomorrow);
    await restoreUnfitTasks(kept);
    expect(await db.tasks.get(a.id)).toMatchObject({
      dueDate: "2026-12-14",
      dueTime: "20:00",
      fitted: "2026-12-14",
    });
    expect((await db.tasks.get(b.id))?.dueTime).toBe("21:00");
  });

  it("applies the week review and undoes it", async () => {
    const moved = await createTask({ title: "Move", dueDate: "2026-12-10", dueTime: "08:00" });
    const loose = await createTask({ title: "Solta", dueDate: "2026-12-11", dueTime: "09:00" });
    const dropped = await createTask({ title: "Larga", dueDate: "2026-12-12" });
    const child = await createTask({ title: "Filha", parentId: dropped.id });
    const series = await createTask({
      title: "Série",
      dueDate: "2026-12-12",
      repeat: { type: "daily", interval: 1 },
    });

    const snapshot = await applyWeekReview(
      [
        { id: moved.id, choice: "monday" },
        { id: loose.id, choice: "undated" },
        { id: dropped.id, choice: "drop" },
        { id: series.id, choice: "drop" },
        { id: "missing", choice: "monday" },
      ],
      "2026-12-21",
    );

    expect(await db.tasks.get(moved.id)).toMatchObject({ dueDate: "2026-12-21", dueTime: "08:00" });
    const undated = await db.tasks.get(loose.id);
    expect(undated && ("dueDate" in undated || "dueTime" in undated)).toBe(false);
    expect(await db.tasks.get(dropped.id)).toBeUndefined();
    expect(await db.tasks.get(child.id)).toBeUndefined();
    // A repeating task is never dropped: it moves to Monday.
    expect(await db.tasks.get(series.id)).toMatchObject({ dueDate: "2026-12-21" });

    await undoWeekReview(snapshot);
    expect(await db.tasks.get(moved.id)).toMatchObject({ dueDate: "2026-12-10", dueTime: "08:00" });
    expect(await db.tasks.get(loose.id)).toMatchObject({ dueDate: "2026-12-11", dueTime: "09:00" });
    expect(await db.tasks.get(dropped.id)).toMatchObject({ title: "Larga" });
    expect(await db.tasks.get(child.id)).toMatchObject({ parentId: dropped.id });
    expect(await db.tasks.get(series.id)).toMatchObject({ dueDate: "2026-12-12" });
  });

  it("does not undo the week review over a date changed since", async () => {
    const task = await createTask({ title: "A", dueDate: "2026-12-10" });
    const snapshot = await applyWeekReview([{ id: task.id, choice: "monday" }], "2026-12-21");
    await updateTask(task.id, { dueDate: "2026-12-23" });

    await undoWeekReview(snapshot);
    expect(await db.tasks.get(task.id)).toMatchObject({ dueDate: "2026-12-23" });
  });

  it("does not undo a plan over a task changed since", async () => {
    const task = await createTask({ title: "A", dueDate: "2026-12-10" });
    const snapshot = await planTasksForDay([{ id: task.id, dueTime: "10:00" }], "2026-12-14");
    await updateTask(task.id, { dueTime: "16:00" });

    await undoPlanTasks(snapshot);
    expect(await db.tasks.get(task.id)).toMatchObject({ dueDate: "2026-12-14", dueTime: "16:00" });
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

  it("creates a day note with its day, and a plain note without one", async () => {
    const dayNote = await createNote({ title: "Domingo, 14 de dezembro", day: "2026-12-14" });
    const plain = await createNote({ title: "Ideia" });
    expect((await db.notes.get(dayNote.id))?.day).toBe("2026-12-14");
    expect(await db.notes.get(plain.id)).not.toHaveProperty("day");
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

  it("moves a note to the trash and back without counting as an edit", async () => {
    const note = await createNote({ title: "Ideia", projectId: "proj-tcc", pinned: true });
    vi.setSystemTime(new Date("2026-12-14T11:00:00-03:00"));
    await moveNoteToTrash(note.id);
    const trashed = await db.notes.get(note.id);
    expect(trashed?.deletedAt).toBe(new Date("2026-12-14T11:00:00-03:00").toISOString());
    expect(trashed?.updatedAt).toBe(note.updatedAt);

    await restoreNoteFromTrash(note.id);
    const restored = await db.notes.get(note.id);
    expect(restored).toMatchObject({ projectId: "proj-tcc", pinned: true });
    expect(restored && "deletedAt" in restored).toBe(false);
  });

  it("erases only the notes past their 30 days in the trash", async () => {
    const kept = await createNote({ title: "Fica" });
    const recent = await createNote({ title: "Recente" });
    const old = await createNote({ title: "Velha" });
    vi.setSystemTime(new Date("2026-11-14T10:00:00-03:00"));
    await moveNoteToTrash(old.id);
    vi.setSystemTime(new Date("2026-12-10T10:00:00-03:00"));
    await moveNoteToTrash(recent.id);

    expect(await purgeExpiredNotes("2026-12-14")).toBe(1);
    expect((await db.notes.toArray()).map((n) => n.id).sort()).toEqual([kept.id, recent.id].sort());
  });

  it("empties the trash and keeps the other notes", async () => {
    const kept = await createNote({ title: "Fica" });
    const a = await createNote({ title: "A" });
    const b = await createNote({ title: "B" });
    await moveNoteToTrash(a.id);
    await moveNoteToTrash(b.id);
    expect(await emptyNoteTrash()).toBe(2);
    expect((await db.notes.toArray()).map((n) => n.id)).toEqual([kept.id]);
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

  it("saves a repeat rule, and keeps the end of the repetition only with one", async () => {
    const weekly = await createEvent({
      title: "Aula",
      start: "2026-12-14T12:00:00.000Z",
      repeat: { type: "weekly", interval: 1, days: [1, 3] },
      repeatUntil: "2027-06-30",
    });
    expect(weekly).toMatchObject({
      repeat: { type: "weekly", interval: 1, days: [1, 3] },
      repeatUntil: "2027-06-30",
    });

    const once = await createEvent({
      title: "Uma vez",
      start: "2026-12-14T12:00:00.000Z",
      repeatUntil: "2027-06-30",
    });
    expect(once).not.toHaveProperty("repeat");
    expect(once).not.toHaveProperty("repeatUntil");

    await updateEvent(weekly.id, { repeat: undefined, repeatUntil: undefined });
    const stopped = await db.events.get(weekly.id);
    expect(stopped).not.toHaveProperty("repeat");
    expect(stopped).not.toHaveProperty("repeatUntil");
  });

  it("skips one day of a repeating event and undoes it", async () => {
    const event = await createEvent({
      title: "Academia",
      start: "2026-12-14T12:00:00.000Z",
      repeat: { type: "daily", interval: 1 },
    });

    await skipEventDay(event.id, "2026-12-18");
    await skipEventDay(event.id, "2026-12-16");
    await skipEventDay(event.id, "2026-12-16");
    expect((await db.events.get(event.id))?.skipDates).toEqual(["2026-12-16", "2026-12-18"]);

    await unskipEventDay(event.id, "2026-12-16");
    expect((await db.events.get(event.id))?.skipDates).toEqual(["2026-12-18"]);
    await unskipEventDay(event.id, "2026-12-18");
    expect(await db.events.get(event.id)).not.toHaveProperty("skipDates");

    await skipEventDay("missing", "2026-12-16");
    expect(await db.events.get("missing")).toBeUndefined();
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

describe("project description, icon, sections, copy and delete", () => {
  it("saves a trimmed description and clears an empty one", async () => {
    const project = await createProject({
      name: "TCC",
      area: "pessoal",
      description: "  Monografia ",
    });
    expect(project.description).toBe("Monografia");
    await updateProject(project.id, { description: "  ", icon: "book" });
    const stored = await db.projects.get(project.id);
    expect(stored?.description).toBeUndefined();
    expect(stored?.icon).toBe("book");
  });

  it("saves sections cleaned, and a removed section leaves its tasks in the project", async () => {
    const project = await createProject({ name: "TCC", area: "pessoal" });
    await setProjectSections(project.id, [
      { id: "s1", name: " Escrita " },
      { id: "s2", name: "Revisão" },
      { id: "s3", name: "   " },
    ]);
    expect((await db.projects.get(project.id))?.sections).toEqual([
      { id: "s1", name: "Escrita" },
      { id: "s2", name: "Revisão" },
    ]);
    const task = await createTask({ title: "Cap. 1", projectId: project.id, sectionId: "s1" });
    expect(task.sectionId).toBe("s1");

    await setProjectSections(project.id, [{ id: "s2", name: "Revisão final" }]);
    expect((await db.projects.get(project.id))?.sections).toEqual([
      { id: "s2", name: "Revisão final" },
    ]);
    const stored = await db.tasks.get(task.id);
    expect(stored?.projectId).toBe(project.id);
    expect(stored?.sectionId).toBeUndefined();

    await setProjectSections(project.id, []);
    expect((await db.projects.get(project.id))?.sections).toBeUndefined();
  });

  it("moving a task to another project clears its section; subtasks get none", async () => {
    const one = await createProject({ name: "A", area: "pessoal" });
    const two = await createProject({ name: "B", area: "pessoal" });
    const section = { id: "e1", name: "Etapa 1" };
    await setProjectSections(one.id, [section]);
    const task = await createTask({ title: "T", projectId: one.id, sectionId: section.id });
    const sub = await createTask({
      title: "S",
      projectId: one.id,
      parentId: task.id,
      sectionId: section.id,
    });
    expect(sub.sectionId).toBeUndefined();
    await updateTask(task.id, { projectId: two.id });
    expect((await db.tasks.get(task.id))?.sectionId).toBeUndefined();
  });

  it("duplicates a project as a template", async () => {
    const project = await createProject({ name: "Disciplina", area: "pessoal", icon: "book" });
    const task = await createTask({
      title: "Lista 1",
      projectId: project.id,
      dueDate: "2026-12-20",
    });
    await setTaskDone(task.id, true);
    const copy = await duplicateProject(project.id);
    expect(copy).toMatchObject({ name: "Disciplina (cópia)", icon: "book", status: "active" });
    const tasks = await db.tasks
      .where("projectId")
      .equals(copy?.id ?? "")
      .toArray();
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ title: "Lista 1", done: false });
    expect(tasks[0]?.dueDate).toBeUndefined();
  });

  it("deletes a project with its tasks, unlinks notes and habits, and undo restores all", async () => {
    const project = await createProject({ name: "TCC", area: "pessoal" });
    const task = await createTask({ title: "T", projectId: project.id });
    const sub = await createTask({ title: "S", projectId: project.id, parentId: task.id });
    const other = await createTask({ title: "Fora" });
    const note = await createNote({ title: "N", projectId: project.id });
    const habit = await createHabit({
      name: "Escrever",
      schedule: { type: "daily" },
      projectId: project.id,
    });

    const snapshot = await deleteProject(project.id, "delete");
    expect(await db.projects.get(project.id)).toBeUndefined();
    expect(await db.tasks.bulkGet([task.id, sub.id])).toEqual([undefined, undefined]);
    expect(await db.tasks.get(other.id)).toBeDefined();
    expect((await db.notes.get(note.id))?.projectId).toBeUndefined();
    expect((await db.habits.get(habit.id))?.projectId).toBeUndefined();

    if (!snapshot) throw new Error("snapshot");
    await restoreProject(snapshot);
    expect(await db.projects.get(project.id)).toEqual(project);
    expect(await db.tasks.get(sub.id)).toMatchObject({ parentId: task.id, projectId: project.id });
    expect((await db.notes.get(note.id))?.projectId).toBe(project.id);
    expect((await db.habits.get(habit.id))?.projectId).toBe(project.id);
  });

  it("can keep the tasks without a project, and undo links them back", async () => {
    const project = await createProject({ name: "TCC", area: "pessoal" });
    const section = { id: "e1", name: "Etapa" };
    await setProjectSections(project.id, [section]);
    const task = await createTask({ title: "T", projectId: project.id, sectionId: section.id });
    const moved = await createTask({ title: "M", projectId: project.id });

    const snapshot = await deleteProject(project.id, "unlink");
    const kept = await db.tasks.get(task.id);
    expect(kept?.projectId).toBeUndefined();
    expect(kept?.sectionId).toBeUndefined();

    const elsewhere = await createProject({ name: "Outro", area: "pessoal" });
    await updateTask(moved.id, { projectId: elsewhere.id });

    if (!snapshot) throw new Error("snapshot");
    await restoreProject(snapshot);
    expect(await db.tasks.get(task.id)).toMatchObject({
      projectId: project.id,
      sectionId: section.id,
    });
    expect((await db.tasks.get(moved.id))?.projectId).toBe(elsewhere.id);
  });
});

describe("focusRepo", () => {
  const MIN = 60_000;
  const startedAt = new Date("2026-12-15T10:00:00-03:00");
  const at = (minutes: number) => new Date(startedAt.getTime() + minutes * MIN);

  it("keeps a session with the task's project and the series of an event day", async () => {
    const project = await createProject({ name: "TCC", area: "pessoal" });
    const task = await createTask({ title: "Escrever", projectId: project.id });
    const session = createFocusSession(
      { title: "Escrever", taskId: task.id, eventId: "ev1~2026-12-15", durationMinutes: 25 },
      startedAt,
      "s1",
    );

    const record = await recordFocusSession(session, at(12.5));
    expect(record).toEqual({
      id: "s1",
      title: "Escrever",
      taskId: task.id,
      eventId: "ev1",
      projectId: project.id,
      startedAt: startedAt.toISOString(),
      endedAt: at(12.5).toISOString(),
      minutes: 12,
    });
    expect(await db.focusSessions.get("s1")).toEqual(record);

    // Saved again (e.g. two tabs): replaced, not doubled.
    await recordFocusSession(session, at(30));
    expect(await db.focusSessions.count()).toBe(1);
    expect((await db.focusSessions.get("s1"))?.minutes).toBe(25);
  });

  it("skips a false start under a minute", async () => {
    const session = createFocusSession({ title: "Ler", durationMinutes: 25 }, startedAt, "s2");
    expect(await recordFocusSession(session, at(0.9))).toBeUndefined();
    expect(await db.focusSessions.count()).toBe(0);
  });
});
