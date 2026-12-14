import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../db";
import { buildSeed, loadSeed } from "../seed";
import { clearAllData, readAllData, replaceAllData } from "./backupRepo";
import { createTask } from "./tasksRepo";

beforeEach(async () => {
  await db.delete();
  await db.open();
  await loadSeed("2026-12-14");
});

describe("backupRepo", () => {
  it("restores exactly what was read", async () => {
    const before = await readAllData();
    await createTask({ title: "Depois do backup" });
    await replaceAllData(before);
    expect(await readAllData()).toEqual(before);
  });

  it("clears everything and gives the previous data back for undo", async () => {
    const previous = await clearAllData();
    expect(previous.tasks.length).toBeGreaterThan(0);
    expect(await db.tasks.count()).toBe(0);
    expect(await db.habitLogs.count()).toBe(0);

    await replaceAllData(previous);
    expect(await db.tasks.count()).toBe(previous.tasks.length);
  });

  it("leaves the database untouched when the new data is rejected", async () => {
    const before = await readAllData();
    const seed = buildSeed("2026-12-14");
    const invalid = { ...seed, habitLogs: [...seed.habitLogs, seed.habitLogs[0]!] }; // duplicate id
    await expect(replaceAllData(invalid)).rejects.toThrow();
    expect(await readAllData()).toEqual(before);
  });
});
