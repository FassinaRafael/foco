import { liveQuery } from "dexie";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useSyncExternalStore } from "react";
import { db } from "../db";
import type { Note } from "../types";
import { nowIso } from "../repositories/clock";
import { countPending, noteInfo, refreshVaultLink, sendVaultUpdate, syncVault } from "../vaultSync";
import { vaultNoteStatus, type VaultNoteStatus } from "../../domain/vaultExport";
import { VaultError, isRetryable } from "../../lib/githubVault";
import {
  getVaultSettings,
  markVaultAuthError,
  markVaultSent,
  useVaultSettings,
} from "../../lib/vaultStore";

/**
 * Keeps the Obsidian vault up to date (spec `docs/specs/2026-12-19-obsidian-vault.md`): a few
 * seconds after the last change, when the app opens, when the internet comes back and on
 * "Enviar agora". Without internet the notes wait and the foco tries again, waiting longer each
 * time (30 s up to 15 min).
 */

/** Wait after the last change before sending. */
export const VAULT_DEBOUNCE_MS = 4000;
const RETRY_FIRST_MS = 30_000;
const RETRY_MAX_MS = 15 * 60_000;

export interface VaultSyncStatus {
  sending: boolean;
  /** The last try could not reach GitHub (no internet, or GitHub asked to wait). */
  waiting: boolean;
  /** Something else went wrong with the last try. */
  problem?: string;
}

let status: VaultSyncStatus = { sending: false, waiting: false };
const listeners = new Set<() => void>();
let running = false;
let again = false;
let retryDelay = 0;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

function setStatus(next: VaultSyncStatus): void {
  status = next;
  for (const listener of listeners) listener();
}

function scheduleRetry(): void {
  retryDelay = retryDelay === 0 ? RETRY_FIRST_MS : Math.min(retryDelay * 2, RETRY_MAX_MS);
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => void requestVaultSync(), retryDelay);
}

/** Sends what is waiting now. Safe to call often: one round runs at a time. */
export async function requestVaultSync(): Promise<void> {
  const settings = getVaultSettings();
  if (!settings || settings.authError) return;
  if (running) {
    again = true;
    return;
  }
  running = true;
  clearTimeout(retryTimer);
  setStatus({ ...status, sending: true });
  try {
    const { sent } = await syncVault(settings, settings.connectedAt);
    if (sent > 0) markVaultSent(nowIso());
    retryDelay = 0;
    setStatus({ sending: false, waiting: false });
  } catch (error) {
    if (error instanceof VaultError && error.kind === "auth") {
      markVaultAuthError(error.message);
      setStatus({ sending: false, waiting: false });
    } else if (isRetryable(error)) {
      scheduleRetry();
      setStatus({ sending: false, waiting: true });
    } else {
      const message = error instanceof Error ? error.message : "Erro desconhecido.";
      setStatus({ sending: false, waiting: false, problem: message });
    }
  } finally {
    running = false;
    if (again) {
      again = false;
      void requestVaultSync();
    }
  }
}

/** "Enviar atualização" of one curated note. Throws when it could not be sent. */
export async function requestVaultUpdate(noteId: string): Promise<void> {
  const settings = getVaultSettings();
  if (!settings) return;
  try {
    await sendVaultUpdate(settings, noteId);
    markVaultSent(nowIso());
  } catch (error) {
    if (error instanceof VaultError && error.kind === "auth") markVaultAuthError(error.message);
    throw error;
  }
}

function subscribeStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useVaultSyncStatus(): VaultSyncStatus {
  return useSyncExternalStore(
    subscribeStatus,
    () => status,
    () => status,
  );
}

/**
 * Mounted once in the app shell while the link is on: watches the notes and the day's summary
 * (tasks, habits, focus) and sends a few seconds after the last change.
 */
export function useVaultSync(): void {
  const settings = useVaultSettings();
  const active = Boolean(settings && !settings.authError);

  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void requestVaultSync(), VAULT_DEBOUNCE_MS);
    };
    const now = () => {
      clearTimeout(timer);
      void requestVaultSync();
    };
    let first = true;
    const subscription = liveQuery(async () => {
      await Promise.all([
        db.notes.toArray(),
        db.tasks.toArray(),
        db.habitLogs.toArray(),
        db.focusSessions.toArray(),
      ]);
      return Date.now();
    }).subscribe({
      next: () => {
        // The first answer is the app opening: send right away.
        if (first) {
          first = false;
          now();
        } else {
          later();
        }
      },
      error: () => undefined,
    });
    const onVisible = () => {
      if (document.visibilityState === "visible") now();
    };
    window.addEventListener("online", now);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      subscription.unsubscribe();
      window.removeEventListener("online", now);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [active]);
}

/** How many notes wait to go to the vault, or undefined while the link is off or loading. */
export function useVaultPendingCount(): number | undefined {
  const settings = useVaultSettings();
  const connectedAt = settings?.connectedAt;
  return useLiveQuery(async () => {
    if (!connectedAt) return undefined;
    const [notes, links] = await Promise.all([db.notes.toArray(), db.vaultLinks.toArray()]);
    return countPending(notes, new Map(links.map((link) => [link.id, link])), connectedAt);
  }, [connectedAt]);
}

/**
 * What the note editor shows about this note and the vault. Opening a note that was sent checks
 * its file once, so a note curated in Obsidian shows it.
 */
export function useNoteVaultStatus(note: Note | undefined): VaultNoteStatus | undefined {
  const settings = useVaultSettings();
  const noteId = note?.id;
  const link = useLiveQuery(
    async () => (noteId ? ((await db.vaultLinks.get(noteId)) ?? null) : null),
    [noteId],
  );
  const canCheck = Boolean(settings && !settings.authError);

  useEffect(() => {
    if (!noteId || !canCheck) return;
    const current = getVaultSettings();
    if (!current) return;
    refreshVaultLink(current, noteId).catch(() => undefined);
  }, [noteId, canCheck]);

  if (!note || link === undefined || !settings || note.day) return undefined;
  return vaultNoteStatus(noteInfo(note), link ?? undefined, settings.connectedAt);
}
