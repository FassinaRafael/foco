import { describe, expect, it } from "vitest";
import type { CalendarEvent, Task } from "../data/types";
import { buildDayAgenda, periodOf, type DayAgendaSection } from "./dayAgenda";
import { localDateTime } from "./events";

const DAY = "2026-12-16";

function task(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    title: id,
    dueDate: DAY,
    priority: "medium",
    done: false,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
    ...overrides,
  };
}

function event(id: string, start: string, end: string, day = DAY): CalendarEvent {
  return {
    id,
    title: id,
    start: localDateTime(day, start),
    end: localDateTime(day, end),
    source: "local",
  };
}

/** "Manhã: event daily 540, free 600" — compact view of the sections for assertions. */
function describeSections(sections: DayAgendaSection[]): string[] {
  return sections.map(
    (section) =>
      `${section.period}: ${section.items
        .map((item) => {
          if (item.kind === "event") return `event ${item.block.id}`;
          if (item.kind === "task") return `task ${item.task.id}`;
          if (item.kind === "free") return `free ${item.range.startMin}-${item.range.endMin}`;
          return `now ${item.startMin}`;
        })
        .join(", ")}`,
  );
}

describe("periodOf", () => {
  it("cuts the day at noon and 18:00", () => {
    expect(periodOf(0)).toBe("Manhã");
    expect(periodOf(11 * 60 + 59)).toBe("Manhã");
    expect(periodOf(12 * 60)).toBe("Tarde");
    expect(periodOf(18 * 60)).toBe("Noite");
  });
});

describe("buildDayAgenda", () => {
  const tomorrowMorning = new Date(2026, 11, 15, 7, 0);

  it("lists events and timed tasks by time, with the free gaps between them", () => {
    const events = [event("daily", "09:00", "09:30"), event("aula", "14:00", "16:00")];
    const tasks = [task("ler", { dueTime: "10:00" }), task("sem-hora")];
    const sections = buildDayAgenda(events, tasks, DAY, tomorrowMorning, "2026-12-15");
    expect(describeSections(sections)).toEqual([
      "Manhã: free 480-540, event daily, task ler, free 630-840",
      "Tarde: event aula, free 960-1320",
    ]);
  });

  it("leaves out gaps under an hour and free time outside 08:00–22:00", () => {
    const events = [event("a", "07:00", "08:30"), event("b", "09:00", "21:30")];
    const sections = buildDayAgenda(events, [], DAY, tomorrowMorning, "2026-12-15");
    expect(describeSections(sections)).toEqual(["Manhã: event a, event b"]);
  });

  it("offers a whole free day on an empty future day", () => {
    const sections = buildDayAgenda([], [], DAY, tomorrowMorning, "2026-12-15");
    expect(describeSections(sections)).toEqual(["Manhã: free 480-1320"]);
  });

  it("marks now on today and offers free time only from the next quarter hour", () => {
    const now = new Date(2026, 11, 16, 13, 10);
    const events = [event("cedo", "09:00", "10:00"), event("tarde", "15:00", "16:00")];
    const sections = buildDayAgenda(events, [], DAY, now, DAY);
    expect(describeSections(sections)).toEqual([
      "Manhã: event cedo",
      "Tarde: now 790, free 795-900, event tarde, free 960-1320",
    ]);
  });

  it("puts now before an event that starts right after it", () => {
    const now = new Date(2026, 11, 16, 8, 59);
    const sections = buildDayAgenda([event("x", "09:00", "21:30")], [], DAY, now, DAY);
    expect(describeSections(sections)).toEqual(["Manhã: now 539, event x"]);
  });

  it("gives a happening event its progress and leaves out the now marker", () => {
    // 10:15, during a 09:30–10:30 event: the marker used to land after it, as if it were over.
    const now = new Date(2026, 11, 16, 10, 15);
    const events = [event("gym", "09:30", "10:30"), event("lunch", "12:00", "14:45")];
    const sections = buildDayAgenda(events, [], DAY, now, DAY);
    expect(describeSections(sections)).toEqual([
      "Manhã: event gym, free 630-720",
      "Tarde: event lunch, free 885-1320",
    ]);
    const items = sections.flatMap((section) => section.items);
    const progressOf = (id: string) =>
      items.find((item) => item.kind === "event" && item.block.id === id);
    expect(progressOf("gym")).toMatchObject({
      progress: { fraction: 0.75, remainingMinutes: 15 },
    });
    expect(progressOf("lunch")).toMatchObject({ progress: null });
  });

  it("keeps the now marker between events", () => {
    const now = new Date(2026, 11, 16, 11, 10);
    const events = [event("gym", "09:30", "10:30"), event("lunch", "12:00", "14:45")];
    expect(describeSections(buildDayAgenda(events, [], DAY, now, DAY))).toEqual([
      "Manhã: event gym, now 670",
      "Tarde: event lunch, free 885-1320",
    ]);
  });

  it("shows no free time and no now marker on a past day", () => {
    const now = new Date(2026, 11, 17, 10, 0);
    const sections = buildDayAgenda([event("aula", "14:00", "16:00")], [], DAY, now, "2026-12-17");
    expect(describeSections(sections)).toEqual(["Tarde: event aula"]);
    expect(buildDayAgenda([], [], DAY, now, "2026-12-17")).toEqual([]);
  });
});
