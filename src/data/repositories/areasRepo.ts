import { db } from "../db";
import type { Area, ID } from "../types";
import { newId } from "../../lib/ids";
import { nowIso } from "./clock";
import { markRestored } from "../../lib/recentlyRestored";

/**
 * Creates an area, or returns the existing one with the same name (case and spaces ignored),
 * so the same area is never listed twice.
 */
export async function createArea(name: string): Promise<Area> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Area name is required");
  return db.transaction("rw", db.areas, async () => {
    const key = trimmed.toLocaleLowerCase("pt-BR");
    const existing = (await db.areas.toArray()).find(
      (area) => area.name.trim().toLocaleLowerCase("pt-BR") === key,
    );
    if (existing) return existing;
    const area: Area = { id: newId(), name: trimmed, createdAt: nowIso() };
    await db.areas.add(area);
    return area;
  });
}

export async function renameArea(id: ID, name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed) return;
  await db.areas.update(id, { name: trimmed });
}

export type DeleteAreaResult =
  { ok: true; area: Area } | { ok: false; reason: "inUse" | "missing" };

/** Deletes an area that no project uses. Returns it so the deletion can be undone. */
export async function deleteArea(id: ID): Promise<DeleteAreaResult> {
  return db.transaction("rw", db.areas, db.projects, async () => {
    const area = await db.areas.get(id);
    if (!area) return { ok: false, reason: "missing" };
    if ((await db.projects.where("area").equals(id).count()) > 0) {
      return { ok: false, reason: "inUse" };
    }
    await db.areas.delete(id);
    return { ok: true, area };
  });
}

export async function restoreArea(area: Area): Promise<void> {
  markRestored([area.id]);
  await db.areas.put(area);
}
