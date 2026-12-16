import { Clock, Flag, ListChecks, Repeat, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { Checkbox } from "../ui/Checkbox";
import { Tag } from "../ui/Tag";

export interface TaskRowProps {
  id: string;
  title: string;
  done: boolean;
  onToggle: (done: boolean) => void;
  to?: string;
  projectLabel?: string;
  dueLabel?: string;
  urgentLabel?: string;
  /** Only high priority is shown; medium and low stay quiet. */
  highPriority?: boolean;
  repeating?: boolean;
  /** Subtask progress, shown when the task has subtasks. */
  subtasks?: { done: number; total: number };
  /** A quick action at the end of the row (an icon button with its own label). */
  action?: TaskRowAction;
}

export interface TaskRowAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

export function TaskRow({
  title,
  done,
  onToggle,
  to,
  projectLabel,
  dueLabel,
  urgentLabel,
  highPriority = false,
  repeating = false,
  subtasks,
  action,
}: TaskRowProps) {
  const hasSubtasks = subtasks !== undefined && subtasks.total > 0;
  const hasMeta =
    Boolean(urgentLabel || projectLabel || dueLabel) || highPriority || repeating || hasSubtasks;
  return (
    <li
      className={[
        "rounded-card px-row py-2.5 min-h-row-min flex items-center gap-3 transition-colors",
        done ? "bg-transparent border border-border-subtle" : "bg-surface shadow-hairline",
      ].join(" ")}
    >
      <Checkbox
        checked={done}
        onChange={onToggle}
        shape="square"
        label={done ? `Desmarcar ${title}` : `Concluir ${title}`}
      />
      {to ? (
        <Link
          to={to}
          className={[
            "flex-1 min-w-0 min-h-touch -my-2.5 py-2.5 flex items-center text-body transition-colors",
            done ? "text-secondary line-through" : "text-primary",
          ].join(" ")}
        >
          <span className="min-w-0 break-words">{title}</span>
        </Link>
      ) : (
        <span
          className={[
            "flex-1 min-w-0 py-1 text-body break-words transition-colors",
            done ? "text-secondary line-through" : "text-primary",
          ].join(" ")}
        >
          {title}
        </span>
      )}
      {hasMeta && (
        <div className="flex items-center gap-2 shrink-0">
          {highPriority && (
            <span className="text-secondary inline-flex">
              <Flag size={13} strokeWidth={2} aria-hidden="true" />
              <span className="sr-only">Prioridade alta</span>
            </span>
          )}
          {repeating && (
            <span className="text-secondary inline-flex">
              <Repeat size={13} strokeWidth={2} aria-hidden="true" />
              <span className="sr-only">Repete</span>
            </span>
          )}
          {hasSubtasks && (
            <span className="flex items-center gap-1 text-label text-secondary tabular-nums">
              <ListChecks size={13} strokeWidth={2} aria-hidden="true" />
              <span>
                {subtasks.done}/{subtasks.total}
                <span className="sr-only"> subtarefas feitas</span>
              </span>
            </span>
          )}
          {urgentLabel && (
            <Tag tone="urgent" dot>
              {urgentLabel}
            </Tag>
          )}
          {projectLabel && <Tag tone="project">{projectLabel}</Tag>}
          {dueLabel && (
            <span className="flex items-center gap-1 text-label text-secondary">
              <Clock size={13} strokeWidth={2} aria-hidden="true" />
              <span>{dueLabel}</span>
            </span>
          )}
        </div>
      )}
      {action && (
        <button
          type="button"
          aria-label={action.label}
          onClick={action.onClick}
          className="size-touch -my-2 -mr-2 shrink-0 rounded-button inline-flex items-center justify-center text-secondary hover:text-primary hover:bg-surface-tint transition-colors cursor-pointer"
        >
          <action.icon size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </li>
  );
}
