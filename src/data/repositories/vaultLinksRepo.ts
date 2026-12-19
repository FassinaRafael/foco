import { db } from "../db";
import type { ID, VaultLink } from "../types";

/** Where each note went in the Obsidian vault (spec `docs/specs/2026-12-19-obsidian-vault.md`). */

export function getVaultLink(noteId: ID): Promise<VaultLink | undefined> {
  return db.vaultLinks.get(noteId);
}

export function getVaultLinks(): Promise<VaultLink[]> {
  return db.vaultLinks.toArray();
}

export async function saveVaultLink(link: VaultLink): Promise<void> {
  await db.vaultLinks.put(link);
}

/** Forgets every link (the vault link was turned off): turning it on again starts fresh. */
export async function clearVaultLinks(): Promise<void> {
  await db.vaultLinks.clear();
}
