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
  type VaultSettings,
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
let currentRound: Promise<VaultSyncOutcome> | undefined;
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

/** How a round ended, so "Enviar agora" can say what happened. */
export type VaultSyncOutcome =
  /** The link is off or waits for a new key. */
  | { kind: "off" }
  /** A round was already running; it runs again when it ends. */
  | { kind: "busy" }
  | { kind: "sent"; count: number }
  /** Nothing changed since the last send (or since linking). */
  | { kind: "nothing" }
  | { kind: "waiting" }
  | { kind: "auth"; message: string }
  | { kind: "problem"; message: string };

function failureMessage(failed: number, failure: string | undefined): string {
  const notes = failed === 1 ? "1 nota não foi" : `${failed} notas não foram`;
  return failure ? `${notes} (${failure.replace(/\.$/, "")}).` : `${notes}.`;
}

/** Sends what is waiting now. Safe to call often: one round runs at a time. */
export function requestVaultSync(): Promise<VaultSyncOutcome> {
  const settings = getVaultSettings();
  if (!settings || settings.authError) return Promise.resolve({ kind: "off" });
  if (running) {
    again = true;
    return Promise.resolve({ kind: "busy" });
  }
  running = true;
  currentRound = runRound(settings);
  return currentRound;
}

/**
 * "Enviar agora": waits for a round that is already running (the automatic one a few seconds
 * after an edit), then runs its own, so the answer is about what is in the vault now.
 */
export async function sendVaultNow(): Promise<VaultSyncOutcome> {
  while (running && currentRound) await currentRound;
  return requestVaultSync();
}

async function runRound(settings: VaultSettings): Promise<VaultSyncOutcome> {
  clearTimeout(retryTimer);
  setStatus({ ...status, sending: true });
  let outcome: VaultSyncOutcome;
  try {
    const { sent, failed, failure } = await syncVault(settings, settings.connectedAt);
    if (sent > 0) markVaultSent(nowIso());
    retryDelay = 0;
    if (failed > 0) {
      const message = failureMessage(failed, failure);
      setStatus({ sending: false, waiting: false, problem: message });
      outcome = { kind: "problem", message };
    } else {
      setStatus({ sending: false, waiting: false });
      outcome = sent > 0 ? { kind: "sent", count: sent } : { kind: "nothing" };
    }
  } catch (error) {
    if (error instanceof VaultError && error.kind === "auth") {
      markVaultAuthError(error.message);
      setStatus({ sending: false, waiting: false });
      outcome = { kind: "auth", message: error.message };
    } else if (isRetryable(error)) {
      scheduleRetry();
      setStatus({ sending: false, waiting: true });
      outcome = { kind: "waiting" };
    } else {
      const message = error instanceof Error ? error.message : "Erro desconhecido.";
      setStatus({ sending: false, waiting: false, problem: message });
      outcome = { kind: "problem", message };
    }
  } finally {
    running = false;
    if (again) {
      again = false;
      void requestVaultSync();
    }
  }
  return outcome;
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
