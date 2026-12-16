import { cleanup, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/routes";
import { db } from "../../data/db";
import type { Habit, HabitLog, Task } from "../../data/types";
import { dayPlan } from "../../domain/dashboard";
import { isHabitScheduledOn } from "../../domain/habits";
import { computeProgress } from "../../domain/progress";
import { splitTodayTasks } from "../../domain/todayTasks";
import { markWelcomeSeen } from "../../lib/welcome";

// Wednesday, 16 dez 2026, 10:30 in São Paulo (tests run with TZ=America/Sao_Paulo).
const TODAY = "2026-12-16";

function task(id: string, fields: Partial<Task> = {}): Task {
  return {
    id,
    title: `Tarefa ${id}`,
    priority: "medium",
    done: false,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
    ...fields,
  };
}

function habit(id: string, fields: Partial<Habit> = {}): Habit {
  return {
    id,
    name: `Hábito ${id}`,
    schedule: { type: "daily" },
    archived: false,
    createdAt: "2026-12-01T12:00:00.000Z",
    ...fields,
  };
}

/** Every case that moves Hoje's numbers: overdue, done today with or without a due date,
 * done on another day, late-night doneAt, subtasks, undated, habits off schedule or archived. */
const TASKS: Task[] = [
  task("due-today", { dueDate: TODAY }),
  task("overdue", { dueDate: "2026-12-12" }),
  task("future", { dueDate: "2026-12-20" }),
  task("undated"),
  task("done-today-later-due", {
    done: true,
    doneAt: "2026-12-16T11:00:00.000Z",
    dueDate: "2026-12-20",
  }),
  task("done-yesterday-due-today", {
    done: true,
    doneAt: "2026-12-15T11:00:00.000Z",
    dueDate: TODAY,
  }),
  task("done-today-undated", { done: true, doneAt: "2026-12-16T12:00:00.000Z" }),
  // 01:30 UTC on the 16th is still the 15th in São Paulo.
  task("done-late-yesterday", { done: true, doneAt: "2026-12-16T01:30:00.000Z" }),
  task("subtask", { dueDate: TODAY, parentId: "due-today" }),
  task("done-subtask", {
    done: true,
    doneAt: "2026-12-16T11:00:00.000Z",
    dueDate: TODAY,
    parentId: "due-today",
  }),
];

const HABITS: Habit[] = [
  habit("daily"),
  habit("wednesday", { schedule: { type: "weekdays", days: [3] } }),
  habit("monday", { schedule: { type: "weekdays", days: [1] } }),
  habit("weekly", { schedule: { type: "timesPerWeek", count: 3 } }),
  habit("archived", { archived: true }),
];

const LOGS: HabitLog[] = [
  { id: "l1", habitId: "daily", date: TODAY },
  { id: "l2", habitId: "monday", date: TODAY },
  { id: "l3", habitId: "wednesday", date: "2026-12-15" },
];

/** The calculation TodayPage did inline before it used dayPlan. */
function legacyProgress() {
  const { open, doneToday } = splitTodayTasks(TASKS, TODAY);
  const todayHabits = HABITS.filter((item) => isHabitScheduledOn(item, TODAY));
  const doneIds = new Set(LOGS.filter((log) => log.date === TODAY).map((log) => log.habitId));
  return {
    ...computeProgress([
      ...[...open, ...doneToday].map((item) => ({ done: item.done })),
      ...todayHabits.map((item) => ({ done: doneIds.has(item.id) })),
    ]),
    taskDone: doneToday.length,
    taskTotal: open.length + doneToday.length,
    habitDone: todayHabits.filter((item) => doneIds.has(item.id)).length,
    habitTotal: todayHabits.length,
  };
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-16T10:30:00-03:00"));
  await db.delete();
  await db.open();
  markWelcomeSeen();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Hoje progress card", () => {
  it("keeps the numbers of the old inline calculation now that it uses dayPlan", async () => {
    await db.tasks.bulkAdd(TASKS);
    await db.habits.bulkAdd(HABITS);
    await db.habitLogs.bulkAdd(LOGS);

    const legacy = legacyProgress();
    const plan = dayPlan(TASKS, HABITS, LOGS, TODAY, TODAY);
    expect(plan).toMatchObject(legacy);
    // Guards the fixture itself: 2 open + 3 done today; daily, wednesday, weekly (1 done).
    expect(legacy).toMatchObject({ done: 4, total: 8, taskTotal: 5, habitTotal: 3 });

    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/"] })} />);

    const card = (await screen.findByText(`${legacy.done} de ${legacy.total} feitos`)).closest(
      "article",
    );
    expect(card).not.toBeNull();
    const scope = within(card as HTMLElement);
    expect(
      scope.getByText(`${legacy.taskDone} de ${legacy.taskTotal} tarefas`),
    ).toBeInTheDocument();
    expect(
      scope.getByText(`${legacy.habitDone} de ${legacy.habitTotal} hábitos`),
    ).toBeInTheDocument();
    expect(
      scope.getByRole("img", { name: `Progresso de hoje: ${legacy.percent}%` }),
    ).toBeInTheDocument();
  });

  it("paints the ring positive only when the day is complete", async () => {
    await db.tasks.bulkAdd([
      task("a", { dueDate: TODAY }),
      task("b", { done: true, doneAt: "2026-12-16T11:00:00.000Z", dueDate: TODAY }),
    ]);
    const router = createMemoryRouter(routes, { initialEntries: ["/"] });
    render(<RouterProvider router={router} />);

    const ring = await screen.findByRole("img", { name: "Progresso de hoje: 50%" });
    expect(ring.querySelector(".stroke-positive")).toBeNull();
    expect(ring.querySelectorAll(".stroke-accent")).toHaveLength(1);

    await db.tasks.update("a", { done: true, doneAt: "2026-12-16T12:00:00.000Z" });
    const full = await screen.findByRole("img", { name: "Progresso de hoje: 100%" });
    expect(full.querySelectorAll(".stroke-positive")).toHaveLength(2);
    expect(full.querySelector(".stroke-accent")).toBeNull();
  });
});
