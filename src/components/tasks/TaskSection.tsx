import type { ReactNode } from "react";
import { Section } from "../ui/Section";
import { TaskRows } from "./TaskList";
import { useTickHold, type TaskListItem } from "./useTickHold";

export interface TaskSectionProps {
  label: string;
  items: ReadonlyArray<TaskListItem>;
  onToggle: (id: string, done: boolean) => void;
  action?: ReactNode;
}

/**
 * A titled task list that shows while it has rows. Render it whether or not `items` is empty:
 * when its last task is ticked, the section stays until that row has folded away, so the
 * check is seen there too (an overdue task, the last task of the day).
 */
export function TaskSection({ label, items, onToggle, action }: TaskSectionProps) {
  const { rows, toggle } = useTickHold(items, onToggle);
  if (rows.length === 0) return null;
  return (
    <Section label={label} count={items.length > 0 ? items.length : undefined} action={action}>
      <TaskRows rows={rows} onToggle={toggle} />
    </Section>
  );
}
