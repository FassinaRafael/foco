import { useSyncExternalStore } from "react";
import type { ISODateTime } from "../data/types";

// Device-local (never in the backup, since it holds the GitHub key): the link to the Obsidian
// vault and how the last send went. Spec: docs/specs/2026-12-19-obsidian-vault.md.
export const VAULT_KEY = "foco_vault_v1";

export interface VaultSettings {
  /** "owner/name" of the vault's repository. */
  repo: string;
  /** Fine-grained GitHub token with Contents read and write on that repository only. */
  token: string;
  /** When the link was turned on: only notes edited after it go to the vault. */
  connectedAt: ISODateTime;
  /** Last time a file reached the vault. */
  lastSentAt?: ISODateTime;
  /** GitHub refused the key: sending stops until the key changes. */
  authError?: string;
}

const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return localStorage.getItem(VAULT_KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): VaultSettings | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<VaultSettings>;
    if (
      typeof value.repo !== "string" ||
      typeof value.token !== "string" ||
      typeof value.connectedAt !== "string"
    ) {
      return null;
    }
    return {
      repo: value.repo,
      token: value.token,
      connectedAt: value.connectedAt,
      ...(typeof value.lastSentAt === "string" ? { lastSentAt: value.lastSentAt } : {}),
      ...(typeof value.authError === "string" ? { authError: value.authError } : {}),
    };
  } catch {
    return null;
  }
}

function write(settings: VaultSettings | null): void {
  try {
    if (settings) localStorage.setItem(VAULT_KEY, JSON.stringify(settings));
    else localStorage.removeItem(VAULT_KEY);
  } catch {
    // Private mode: the link lasts until the app closes. Harmless.
    memory = settings;
  }
  for (const listener of listeners) listener();
}

// Fallback when localStorage cannot be written.
let memory: VaultSettings | null = null;

export function getVaultSettings(): VaultSettings | null {
  return parse(readRaw()) ?? memory;
}

/** Turns the link on (or changes the key). Keeps the original `connectedAt` when changing it. */
export function connectVault(repo: string, token: string, now: ISODateTime): void {
  const current = getVaultSettings();
  write({
    repo,
    token,
    connectedAt: current?.repo === repo ? current.connectedAt : now,
    ...(current?.repo === repo && current.lastSentAt ? { lastSentAt: current.lastSentAt } : {}),
  });
}

export function disconnectVault(): void {
  memory = null;
  write(null);
}

export function markVaultSent(at: ISODateTime): void {
  const current = getVaultSettings();
  if (!current) return;
  const next: VaultSettings = { ...current, lastSentAt: at };
  delete next.authError;
  write(next);
}

export function markVaultAuthError(message: string): void {
  const current = getVaultSettings();
  if (!current) return;
  write({ ...current, authError: message });
}

let cachedRaw: string | null | undefined;
let cachedMemory: VaultSettings | null = null;
let cachedState: VaultSettings | null = null;

function getSnapshot(): VaultSettings | null {
  const raw = readRaw();
  if (raw !== cachedRaw || memory !== cachedMemory) {
    cachedRaw = raw;
    cachedMemory = memory;
    cachedState = parse(raw) ?? memory;
  }
  return cachedState;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === VAULT_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The vault link on this device, kept in sync with other tabs. */
export function useVaultSettings(): VaultSettings | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
