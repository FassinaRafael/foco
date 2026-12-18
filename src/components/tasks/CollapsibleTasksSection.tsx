import { useId, useState } from "react";
import { TaskRows } from "./TaskList";
import { useTickHold, type TaskListItem } from "./useTickHold";
import { Section } from "../ui/Section";

interface CollapsibleTasksSectionProps {
  label: string;
  items: TaskListItem[];
  onToggle: (taskId: string, done: boolean) => void;
  /** Starts open (read once, on mount). */
  defaultExpanded?: boolean;
}

/** A secondary task list ("Sem data", "Concluídas"), collapsed so it does not crowd the main one. */
export function CollapsibleTasksSection({
  label,
  items,
  onToggle,
  defaultExpanded = false,
}: CollapsibleTasksSectionProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  // Opened by a tap (not already open on arrival): the rows come in like new rows.
  const [opened, setOpened] = useState(false);
  const listId = useId();
  // Ticking the last task here keeps the section until its row has folded away.
  const { rows, toggle } = useTickHold(items, onToggle);
  if (rows.length === 0) return null;

  return (
    <Section
      label={label}
      count={items.length}
      action={
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => {
            setOpened(!expanded);
            setExpanded(!expanded);
          }}
          className="min-h-touch px-2 -my-2 inline-flex items-center text-label text-accent-text hover:text-accent-pressed transition-colors cursor-pointer"
        >
          {expanded ? "Ocultar" : "Mostrar"}{" "}
          {/* Two sections share this toggle: name the section for screen readers. */}
          <span className="sr-only">
            {label.toLowerCase()}
            {!expanded && ` (${items.length})`}
          </span>
        </button>
      }
    >
      <div id={listId} hidden={!expanded} className={opened ? "animate-row-in" : undefined}>
        {expanded && <TaskRows rows={rows} onToggle={toggle} />}
      </div>
    </Section>
  );
}
