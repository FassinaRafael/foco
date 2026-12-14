import { TaskRow, type TaskRowProps } from "./TaskRow";

export type TaskListItem = Omit<TaskRowProps, "onToggle">;

export interface TaskListProps {
  items: ReadonlyArray<TaskListItem>;
  onToggle: (id: string, done: boolean) => void;
}

export function TaskList({ items, onToggle }: TaskListProps) {
  return (
    <ul className="flex flex-col gap-list">
      {items.map((item) => (
        <TaskRow key={item.id} {...item} onToggle={(done) => onToggle(item.id, done)} />
      ))}
    </ul>
  );
}
