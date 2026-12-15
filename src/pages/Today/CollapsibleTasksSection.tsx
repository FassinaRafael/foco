import { useId, useState } from "react";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { Section } from "../../components/ui/Section";

interface CollapsibleTasksSectionProps {
  label: string;
  items: TaskListItem[];
  onToggle: (taskId: string, done: boolean) => void;
}

/** A secondary task list in Hoje ("Sem data", "Concluídas hoje"), collapsed so it does not crowd the day. */
export function CollapsibleTasksSection({ label, items, onToggle }: CollapsibleTasksSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  if (items.length === 0) return null;

  return (
    <Section
      label={label}
      action={
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((prev) => !prev)}
          className="min-h-touch px-2 -my-2 inline-flex items-center text-label text-accent-text hover:text-accent-pressed transition-colors cursor-pointer"
        >
          {expanded ? "Ocultar" : `Mostrar (${items.length})`}
        </button>
      }
    >
      <div id={listId} hidden={!expanded}>
        {expanded && <TaskList items={items} onToggle={onToggle} />}
      </div>
    </Section>
  );
}
