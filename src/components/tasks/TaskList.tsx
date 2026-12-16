import { useEffect, useRef, useState } from "react";
import { TaskRow, type TaskRowProps } from "./TaskRow";

export type TaskListItem = Omit<TaskRowProps, "onToggle">;

export interface TaskListProps {
  items: ReadonlyArray<TaskListItem>;
  onToggle: (id: string, done: boolean) => void;
}

/** A row ticked here stays, struck through, this long before it folds away (DESIGN.md §5). */
export const TICK_HOLD_MS = 650;
/** Length of the fold (`moment-row-leave`). */
export const TICK_LEAVE_MS = 240;
/** With reduced motion the row stays a moment, without moving, then goes. */
export const TICK_HOLD_REDUCED_MS = 300;

interface HeldRow {
  item: TaskListItem;
  /** Where the row was, so it stays in place while the list changes around it. */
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
 * Task rows. A task ticked in this list keeps its row for a moment after it leaves `items`
 * (its page moves it to Concluídas), so the check is seen, then the row folds away.
 */
export function TaskList({ items, onToggle }: TaskListProps) {
  const [held, setHeld] = useState<HeldRow[]>([]);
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

  function handleToggle(item: TaskListItem, index: number, done: boolean) {
    if (done && !item.done) hold(item, index);
    else release(item.id);
    onToggle(item.id, done);
  }

  // Rows still in `items` render as they are; held rows that left go back where they were.
  const present = new Set(items.map((item) => item.id));
  const rows: { item: TaskListItem; index: number; leaving: boolean }[] = items.map(
    (item, index) => ({ item, index, leaving: false }),
  );
  for (const row of held) {
    if (present.has(row.item.id)) continue;
    rows.splice(Math.min(row.index, rows.length), 0, row);
  }

  return (
    <ul className="flex flex-col gap-list">
      {rows.map(({ item, index, leaving }) => (
        <TaskRow
          key={item.id}
          {...item}
          leaving={leaving}
          onToggle={(done) => handleToggle(item, index, done)}
        />
      ))}
    </ul>
  );
}
