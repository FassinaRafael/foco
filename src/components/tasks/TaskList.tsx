import { TaskRow } from "./TaskRow";
import { useTickHold, type TaskListItem, type TaskListRow } from "./useTickHold";

export type { TaskListItem } from "./useTickHold";

export interface TaskListProps {
  items: ReadonlyArray<TaskListItem>;
  onToggle: (id: string, done: boolean) => void;
}

/** Task rows; a row ticked here stays a moment, then folds away (useTickHold). */
export function TaskList({ items, onToggle }: TaskListProps) {
  const { rows, toggle } = useTickHold(items, onToggle);
  return <TaskRows rows={rows} onToggle={toggle} />;
}

export interface TaskRowsProps {
  rows: ReadonlyArray<TaskListRow>;
  onToggle: (row: TaskListRow, done: boolean) => void;
}

/** The `<ul>` of rows that useTickHold gives. */
export function TaskRows({ rows, onToggle }: TaskRowsProps) {
  return (
    <ul className="flex flex-col gap-list">
      {rows.map((row) => (
        <TaskRow
          key={row.item.id}
          {...row.item}
          leaving={row.leaving}
          onToggle={(done) => onToggle(row, done)}
        />
      ))}
    </ul>
  );
}
