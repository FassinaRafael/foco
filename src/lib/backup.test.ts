import { describe, expect, it } from "vitest";
import { buildSeed } from "../data/seed";
import { buildBackup, parseBackup, serializeBackup, summarizeBackup } from "./backup";

const data = buildSeed("2026-12-14");
const valid = buildBackup(data, "2026-12-14T13:30:00.000Z");

function withData(patch: Partial<typeof data>): string {
  return serializeBackup({ ...valid, data: { ...data, ...patch } });
}

describe("parseBackup", () => {
  it("round-trips an exported backup", () => {
    const result = parseBackup(serializeBackup(valid));
    expect(result).toEqual({ ok: true, backup: valid });
  });

  it("keeps a note in the trash with its trash date", () => {
    const [first, ...rest] = data.notes;
    if (!first) throw new Error("seed has notes");
    const trashed = { ...first, deletedAt: "2026-12-10T13:00:00.000Z" };
    const result = parseBackup(withData({ notes: [trashed, ...rest] }));
    expect(result.ok && result.backup.data.notes[0]).toEqual(trashed);
  });

  it("keeps the moved days of a habit and the move of its event", () => {
    const [first, ...rest] = data.habits;
    if (!first) throw new Error("seed has habits");
    const habit = { ...first, moves: [{ from: "2026-12-18", to: "2026-12-19" }] };
    const event = {
      id: "e-move",
      title: "Academia",
      start: "2026-12-19T21:00:00.000Z",
      source: "local" as const,
      habitId: first.id,
      habitMove: { from: "2026-12-18", seriesId: "series" },
    };
    const result = parseBackup(withData({ habits: [habit, ...rest], events: [event] }));
    expect(result.ok && result.backup.data.habits[0]).toEqual(habit);
    expect(result.ok && result.backup.data.events[0]).toEqual(event);
  });

  it("keeps the day of a day note", () => {
    const [first, ...rest] = data.notes;
    if (!first) throw new Error("seed has notes");
    const dayNote = { ...first, day: "2026-12-13" };
    const result = parseBackup(withData({ notes: [dayNote, ...rest] }));
    expect(result.ok && result.backup.data.notes[0]).toEqual(dayNote);
  });

  it("rejects text that is not JSON or not a Foco backup", () => {
    expect(parseBackup("not json")).toEqual({
      ok: false,
      error: "O arquivo não é um JSON válido.",
    });
    expect(parseBackup('{"app":"medflow"}')).toMatchObject({
      ok: false,
      error: "Este arquivo não é um backup do Foco.",
    });
  });

  it("rejects backups from a newer format", () => {
    const newer = serializeBackup({ ...valid, formatVersion: 99 });
    expect(parseBackup(newer)).toMatchObject({
      ok: false,
      error: expect.stringContaining("mais nova"),
    });
  });

  it("names the section of an invalid item", () => {
    const [first, ...rest] = data.tasks;
    const broken = withData({ tasks: [...rest, { ...first!, priority: "urgent" as never }] });
    expect(parseBackup(broken)).toEqual({
      ok: false,
      error: `Backup com dados inválidos (tarefas nº ${data.tasks.length}).`,
    });
  });

  it("rejects broken references and duplicated ids", () => {
    const orphan = withData({
      habitLogs: [...data.habitLogs, { id: "x", habitId: "missing", date: "2026-12-14" }],
    });
    expect(parseBackup(orphan)).toMatchObject({
      ok: false,
      error: expect.stringContaining("referências"),
    });

    const habitInMissingProject = withData({
      habits: [{ ...data.habits[0]!, projectId: "missing" }, ...data.habits.slice(1)],
    });
    expect(parseBackup(habitInMissingProject)).toMatchObject({
      ok: false,
      error: expect.stringContaining("referências"),
    });

    const duplicated = withData({ notes: [...data.notes, data.notes[0]!] });
    expect(parseBackup(duplicated)).toMatchObject({
      ok: false,
      error: expect.stringContaining("repetidos"),
    });
  });

  it("accepts a backup without events and drops unknown fields", () => {
    const json = JSON.parse(serializeBackup(valid)) as { data: Record<string, unknown> };
    delete json.data.events;
    (json.data.projects as Record<string, unknown>[])[0]!.legacy = true;

    const result = parseBackup(JSON.stringify(json));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.backup.data.events).toEqual([]);
      expect(result.backup.data.projects[0]).not.toHaveProperty("legacy");
    }
  });
});

describe("habit goals and counts in backups", () => {
  const goalHabit = { ...data.habits[0]!, goal: { amount: 8, unit: "copos" } };
  const count = { id: "c1", habitId: goalHabit.id, date: "2026-12-14", count: 3 };

  it("keeps goals and counts, and accepts older backups without counts", () => {
    const result = parseBackup(
      withData({ habits: [goalHabit], habitLogs: [], habitCounts: [count] }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.backup.data.habits[0]?.goal).toEqual({ amount: 8, unit: "copos" });
      expect(result.backup.data.habitCounts).toEqual([count]);
    }

    const json = JSON.parse(serializeBackup(valid)) as { data: Record<string, unknown> };
    delete json.data.habitCounts;
    const old = parseBackup(JSON.stringify(json));
    expect(old.ok && old.backup.data.habitCounts).toEqual([]);
  });

  it("rejects counts of unknown habits and the same day counted twice", () => {
    expect(
      parseBackup(withData({ habitCounts: [{ ...count, habitId: "missing" }] })),
    ).toMatchObject({ ok: false, error: expect.stringContaining("referências") });
    expect(
      parseBackup(
        withData({
          habits: [goalHabit],
          habitLogs: [],
          habitCounts: [count, { ...count, id: "c2" }],
        }),
      ),
    ).toMatchObject({ ok: false, error: expect.stringContaining("contado duas vezes") });
  });
});

describe("areas in backups", () => {
  it("gives a format-1 backup (no areas) the default areas", () => {
    const json = JSON.parse(serializeBackup(valid)) as {
      formatVersion: number;
      data: Record<string, unknown>;
    };
    json.formatVersion = 1;
    delete json.data.areas;
    const result = parseBackup(JSON.stringify(json));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.backup.data.areas.map((area) => area.id)).toEqual([
        "faculdade",
        "estagio",
        "pessoal",
      ]);
    }
  });

  it("keeps a custom area and rejects projects in an unknown area", () => {
    const custom = { id: "a-tcc", name: "TCC", createdAt: "2026-12-14T10:00:00.000Z" };
    const withCustom = parseBackup(
      withData({
        areas: [...data.areas, custom],
        projects: [{ ...data.projects[0]!, area: "a-tcc" }, ...data.projects.slice(1)],
      }),
    );
    expect(withCustom.ok).toBe(true);

    const unknownArea = parseBackup(
      withData({ projects: [{ ...data.projects[0]!, area: "nope" }, ...data.projects.slice(1)] }),
    );
    expect(unknownArea).toMatchObject({ ok: false, error: expect.stringContaining("referências") });
  });
});

describe("summarizeBackup", () => {
  it("lists the non-empty sections with singular and plural labels", () => {
    expect(summarizeBackup(data)).toBe("6 projetos, 15 tarefas, 5 notas, 4 hábitos, 4 eventos");
    expect(
      summarizeBackup({
        areas: data.areas,
        projects: data.projects.slice(0, 1),
        tasks: data.tasks.slice(0, 1),
        notes: data.notes.slice(0, 1),
        habits: data.habits.slice(0, 1),
        habitLogs: [],
        habitCounts: [],
        events: data.events.slice(0, 1),
        focusSessions: [],
        vaultLinks: [],
      }),
    ).toBe("1 projeto, 1 tarefa, 1 nota, 1 hábito, 1 evento");
    expect(
      summarizeBackup({ ...data, projects: [], tasks: [], notes: [], habits: [], events: [] }),
    ).toBe("nenhum dado");
  });
});

describe("project description, icon and sections in backups", () => {
  const [first, ...others] = data.projects;
  const project = {
    ...first!,
    description: "Entregar o parser",
    icon: "code" as const,
    sections: [{ id: "s1", name: "Pesquisa" }],
  };
  const [firstTask, ...otherTasks] = data.tasks;
  const task = { ...firstTask!, projectId: project.id, sectionId: "s1" };

  it("keeps the new fields", () => {
    const result = parseBackup(
      withData({ projects: [project, ...others], tasks: [task, ...otherTasks] }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.backup.data.projects[0]).toMatchObject({
        description: "Entregar o parser",
        icon: "code",
        sections: [{ id: "s1", name: "Pesquisa" }],
      });
      expect(result.backup.data.tasks[0]?.sectionId).toBe("s1");
    }
  });

  it("still imports an older backup without them", () => {
    const json = JSON.parse(serializeBackup(valid)) as { data: { projects: object[] } };
    for (const item of json.data.projects) {
      expect(item).not.toHaveProperty("sections");
      expect(item).not.toHaveProperty("icon");
    }
    expect(parseBackup(JSON.stringify(json)).ok).toBe(true);
  });

  it("rejects an unknown icon and a blank section name", () => {
    expect(
      parseBackup(withData({ projects: [{ ...project, icon: "rocket" as never }, ...others] })),
    ).toMatchObject({ ok: false, error: expect.stringContaining("projetos") });
    expect(
      parseBackup(
        withData({ projects: [{ ...project, sections: [{ id: "s1", name: " " }] }, ...others] }),
      ),
    ).toMatchObject({ ok: false });
  });
});

describe("repeating events, all-day events and focus history in backups", () => {
  it("keeps allDay, repeat, repeatUntil and skipDates of events", () => {
    const [first, ...others] = data.events;
    const event = {
      ...first!,
      allDay: true as const,
      repeat: { type: "weekly" as const, interval: 1, days: [1, 3] },
      repeatUntil: "2027-06-30",
      skipDates: ["2026-12-21"],
    };
    delete event.end;
    const result = parseBackup(withData({ events: [event, ...others] }));
    expect(result.ok && result.backup.data.events[0]).toEqual(event);
  });

  it("keeps focus sessions and reads older backups without them", () => {
    const record = {
      id: "f1",
      title: "Estudar",
      taskId: "t1",
      projectId: "p1",
      startedAt: "2026-12-14T12:00:00.000Z",
      endedAt: "2026-12-14T12:25:00.000Z",
      minutes: 25,
    };
    const withRecord = parseBackup(withData({ focusSessions: [record] }));
    expect(withRecord.ok && withRecord.backup.data.focusSessions).toEqual([record]);

    const older: Partial<typeof data> = { ...data };
    delete older.focusSessions;
    const old = parseBackup(serializeBackup({ ...valid, data: older as typeof data }));
    expect(old.ok && old.backup.data.focusSessions).toEqual([]);
  });

  it("leaves focus sessions out of the summary", () => {
    const record = {
      id: "f1",
      title: "Estudar",
      startedAt: "2026-12-14T12:00:00.000Z",
      endedAt: "2026-12-14T12:25:00.000Z",
      minutes: 25,
    };
    expect(summarizeBackup({ ...data, focusSessions: [record] })).toBe(summarizeBackup(data));
  });

  it("keeps the Obsidian links out of the summary and reads older backups without them", () => {
    const link = {
      id: "n1",
      path: "01_Inbox/Ideias.md",
      sha: "s1",
      body: "texto",
      noteUpdatedAt: "2026-12-19T13:00:00.000Z",
      sentAt: "2026-12-19T13:00:05.000Z",
      state: "detached" as const,
      update: {
        path: "01_Inbox/Atualização - Ideias.md",
        sha: "s2",
        base: "texto",
        sentAt: "2026-12-19T14:00:00.000Z",
      },
    };
    const withLink = parseBackup(withData({ vaultLinks: [link] }));
    expect(withLink.ok && withLink.backup.data.vaultLinks).toEqual([link]);
    expect(summarizeBackup({ ...data, vaultLinks: [link] })).toBe(summarizeBackup(data));

    const older: Partial<typeof data> = { ...data };
    delete older.vaultLinks;
    const old = parseBackup(serializeBackup({ ...valid, data: older as typeof data }));
    expect(old.ok && old.backup.data.vaultLinks).toEqual([]);
    expect(serializeBackup({ ...valid, data })).not.toContain("token");
  });
});

describe("task reminders in backups", () => {
  it("keeps remindBefore and rejects a negative one", () => {
    const [first, ...others] = data.tasks;
    const task = { ...first!, dueDate: "2026-12-14", dueTime: "15:00", remindBefore: 30 };
    const result = parseBackup(withData({ tasks: [task, ...others] }));
    expect(result.ok && result.backup.data.tasks[0]).toEqual(task);

    const bad = parseBackup(withData({ tasks: [{ ...task, remindBefore: -5 }, ...others] }));
    expect(bad).toMatchObject({ ok: false });
  });
});
