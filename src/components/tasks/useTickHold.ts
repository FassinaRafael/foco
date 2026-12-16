import { useEffect, useRef, useState } from "react";
import type { TaskRowProps } from "./TaskRow";

export type TaskListItem = Omit<TaskRowProps, "onToggle">;

/** A row ticked here stays, struck through, this long before it folds away (DESIGN.md §5). */
export const TICK_HOLD_MS = 650;
/** Length of the fold (`moment-row-leave`). */
export const TICK_LEAVE_MS = 240;
/** With reduced motion the row stays a moment, without moving, then goes. */
export const TICK_HOLD_REDUCED_MS = 300;

export interface TaskListRow {
  item: TaskListItem;
  /** Where the row was, so a held row stays in place while the list changes around it. */
  index: number;
  leaving: boolean;
}

function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * The rows of a task list. A task ticked here keeps its row for a moment after it leaves
 * `items` (its page moves it to Concluídas), so the check is seen, then the row folds away.
 * Whoever calls this owns the held rows, so a section can stay on screen while its last row
 * is still leaving (TaskSection).
 */
export function useTickHold(
  items: ReadonlyArray<TaskListItem>,
  onToggle: (id: string, done: boolean) => void,
): { rows: TaskListRow[]; toggle: (row: TaskListRow, done: boolean) => void } {
  const [held, setHeld] = useState<TaskListRow[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>[]>());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const list of pending.values()) list.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  function release(id: string) {
    timers.current.get(id)?.forEach(clearTimeout);
    timers.current.delete(id);
    setHeld((rows) => rows.filter((row) => row.item.id !== id));
  }

  function hold(item: TaskListItem, index: number) {
    release(item.id);
    setHeld((rows) => [...rows, { item: { ...item, done: true }, index, leaving: false }]);
    const reduced = reducedMotion();
    const leaveAt = reduced ? TICK_HOLD_REDUCED_MS : TICK_HOLD_MS;
    const goneAt = reduced ? TICK_HOLD_REDUCED_MS : TICK_HOLD_MS + TICK_LEAVE_MS;
    const list: ReturnType<typeof setTimeout>[] = [];
    if (!reduced) {
      list.push(
        setTimeout(() => {
          setHeld((rows) =>
            rows.map((row) => (row.item.id === item.id ? { ...row, leaving: true } : row)),
          );
        }, leaveAt),
      );
    }
    list.push(setTimeout(() => release(item.id), goneAt));
    timers.current.set(item.id, list);
  }

  function toggle({ item, index }: TaskListRow, done: boolean) {
    if (done && !item.done) hold(item, index);
    else release(item.id);
    onToggle(item.id, done);
  }

  // Rows still in `items` render as they are; held rows that left go back where they were.
  const present = new Set(items.map((item) => item.id));
  const rows: TaskListRow[] = items.map((item, index) => ({ item, index, leaving: false }));
  for (const row of held) {
    if (present.has(row.item.id)) continue;
    rows.splice(Math.min(row.index, rows.length), 0, row);
  }
  return { rows, toggle };
}
