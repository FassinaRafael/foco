import { describe, expect, it } from "vitest";
import { mockHabitLogs, mockHabits, mockNotes, mockProjects, mockTasks } from "./data";

describe("mock data integrity", () => {
  const projectIds = new Set(mockProjects.map((project) => project.id));
  const taskIds = new Set(mockTasks.map((task) => task.id));
  const habitIds = new Set(mockHabits.map((habit) => habit.id));

  it("references only existing projects", () => {
    const refs = [...mockTasks, ...mockNotes].flatMap((item) =>
      item.projectId ? [item.projectId] : [],
    );
    expect(refs.every((id) => projectIds.has(id))).toBe(true);
  });

  it("references only existing parent tasks and habits", () => {
    expect(mockTasks.every((task) => !task.parentId || taskIds.has(task.parentId))).toBe(true);
    expect(mockHabitLogs.every((log) => habitIds.has(log.habitId))).toBe(true);
  });

  it("has unique ids and one log per habit per day", () => {
    const all = [...mockProjects, ...mockTasks, ...mockNotes, ...mockHabits, ...mockHabitLogs];
    expect(new Set(all.map((item) => item.id)).size).toBe(all.length);

    const keys = mockHabitLogs.map((log) => `${log.habitId}|${log.date}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("covers the three project areas", () => {
    expect(new Set(mockProjects.map((project) => project.area))).toEqual(
      new Set(["faculdade", "estagio", "pessoal"]),
    );
  });
});
