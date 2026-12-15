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
        events: data.events.slice(0, 1),
      }),
    ).toBe("1 projeto, 1 tarefa, 1 nota, 1 hábito, 1 evento");
    expect(
      summarizeBackup({ ...data, projects: [], tasks: [], notes: [], habits: [], events: [] }),
    ).toBe("nenhum dado");
  });
});
