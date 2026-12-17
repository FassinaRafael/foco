import { describe, expect, it } from "vitest";
import type { FocusRecord } from "../data/types";
import { focusWeek } from "./focusHistory";

function record(id: string, startedAt: string, minutes: number, projectId?: string): FocusRecord {
  return {
    id,
    title: id,
    startedAt,
    endedAt: startedAt,
    minutes,
    ...(projectId ? { projectId } : {}),
  };
}

const projects = [
  { id: "p1", name: "TCC" },
  { id: "p2", name: "Estágio" },
  { id: "p3", name: "Inglês" },
  { id: "p4", name: "Academia" },
];

describe("focusWeek", () => {
  it("adds up Monday to Sunday by local day and leaves other weeks out", () => {
    const week = focusWeek(
      [
        record("a", "2026-12-14T09:00:00-03:00", 25),
        record("b", "2026-12-14T23:30:00-03:00", 10), // still Monday here, Tuesday in UTC
        record("c", "2026-12-20T20:00:00-03:00", 40),
        record("old", "2026-12-13T20:00:00-03:00", 50),
        record("next", "2026-12-21T08:00:00-03:00", 50),
      ],
      projects,
      "2026-12-16",
    );
    expect(week.days.map((day) => day.date)).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);
    expect(week.days.map((day) => day.minutes)).toEqual([35, 0, 0, 0, 0, 0, 40]);
    expect(week.totalMinutes).toBe(75);
  });

  it("names the top projects and counts the rest as Sem projeto", () => {
    const week = focusWeek(
      [
        record("a", "2026-12-14T09:00:00-03:00", 30, "p1"),
        record("b", "2026-12-15T09:00:00-03:00", 50, "p2"),
        record("c", "2026-12-15T10:00:00-03:00", 20, "p3"),
        record("d", "2026-12-15T11:00:00-03:00", 5, "p4"),
        record("e", "2026-12-15T12:00:00-03:00", 15),
        record("f", "2026-12-15T13:00:00-03:00", 7, "deleted"),
      ],
      projects,
      "2026-12-16",
    );
    expect(week.projects).toEqual([
      { projectId: "p2", name: "Estágio", minutes: 50 },
      { projectId: "p1", name: "TCC", minutes: 30 },
      { projectId: "p3", name: "Inglês", minutes: 20 },
      { name: "Sem projeto", minutes: 27 },
    ]);
  });

  it("is empty for a week without focus", () => {
    const week = focusWeek([], projects, "2026-12-16");
    expect(week.totalMinutes).toBe(0);
    expect(week.projects).toEqual([]);
  });
});
