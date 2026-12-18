/**
 * Items an undo just brought back, so their row can mark the return (DESIGN.md, Toast).
 * A row asks once, when it mounts again after the restore; old marks are forgotten.
 */
const RESTORED_WINDOW_MS = 1500;

const restoredAt = new Map<string, number>();

export function markRestored(ids: readonly string[]): void {
  const now = Date.now();
  for (const id of ids) restoredAt.set(id, now);
}

export function wasJustRestored(id: string): boolean {
  const at = restoredAt.get(id);
  if (at === undefined) return false;
  if (Date.now() - at > RESTORED_WINDOW_MS) {
    restoredAt.delete(id);
    return false;
  }
  return true;
}
