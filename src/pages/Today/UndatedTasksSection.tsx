import { useId, useState } from "react";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { Section } from "../../components/ui/Section";

interface UndatedTasksSectionProps {
  items: TaskListItem[];
  onToggle: (taskId: string, done: boolean) => void;
}

/** Open tasks without a date ("a definir"). Collapsed by default so they do not crowd Hoje. */
export function UndatedTasksSection({ items, onToggle }: UndatedTasksSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  if (items.length === 0) return null;

  return (
    <Section
      label="Sem data"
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
