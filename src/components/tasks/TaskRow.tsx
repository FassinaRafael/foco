import { Clock, Flag, ListChecks, Paperclip, Repeat, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Checkbox } from "../ui/Checkbox";
import { Tag } from "../ui/Tag";
import { wasJustRestored } from "../../lib/recentlyRestored";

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
  /** Files attached to the task and its subtasks. */
  attachments?: number;
  /** A quick action at the end of the row (an icon button with its own label). */
  action?: TaskRowAction;
  /** The box shows the state but cannot be changed (an archived project). */
  readOnly?: boolean;
  /** Ticked a moment ago and leaving its list: the row folds away (TaskList). */
  leaving?: boolean;
}

export interface TaskRowAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

const TITLE_COLUMN = "flex-1 min-w-0 flex flex-col justify-center gap-1";

export function TaskRow({
  id,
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
  attachments = 0,
  action,
  readOnly = false,
  leaving = false,
}: TaskRowProps) {
  // Ticked here: the row holds the accent tint like a habit row (DESIGN.md §5).
  const [previousDone, setPreviousDone] = useState(done);
  const [doneHere, setDoneHere] = useState(false);
  if (done !== previousDone) {
    setPreviousDone(done);
    setDoneHere(done);
  }
  // Brought back by Desfazer a moment ago: the row comes in tinted (DESIGN.md, Toast).
  const [restored] = useState(() => wasJustRestored(id));
  const hasSubtasks = subtasks !== undefined && subtasks.total > 0;
  const hasMeta =
    Boolean(urgentLabel || projectLabel || dueLabel) ||
    highPriority ||
    repeating ||
    hasSubtasks ||
    attachments > 0;
  // Metadata sits under the title, so a busy row never squeezes the title away.
  const body = (
    <>
      <span
        className={[
          "min-w-0 text-body break-words transition-colors",
          done ? "text-secondary" : "text-primary",
        ].join(" ")}
      >
        {/* The strike is drawn across when the task is done here (DESIGN.md §5). */}
        <span className={done ? "moment-strike moment-strike-on" : "moment-strike"}>{title}</span>
      </span>
      {hasMeta && (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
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
          {hasSubtasks && (
            <span className="flex items-center gap-1 text-label text-secondary tabular-nums">
              <ListChecks size={13} strokeWidth={2} aria-hidden="true" />
              <span>
                {subtasks.done}/{subtasks.total}
                <span className="sr-only"> subtarefas feitas</span>
              </span>
            </span>
          )}
          {attachments > 0 && (
            <span className="flex items-center gap-1 text-label text-secondary tabular-nums">
              <Paperclip size={13} strokeWidth={2} aria-hidden="true" />
              <span>
                {attachments}
                <span className="sr-only">{attachments === 1 ? " anexo" : " anexos"}</span>
              </span>
            </span>
          )}
          {repeating && (
            <span className="text-secondary inline-flex">
              <Repeat size={13} strokeWidth={2} aria-hidden="true" />
              <span className="sr-only">Repete</span>
            </span>
          )}
          {highPriority && (
            <span className="text-secondary inline-flex">
              <Flag size={13} strokeWidth={2} aria-hidden="true" />
              <span className="sr-only">Prioridade alta</span>
            </span>
          )}
        </span>
      )}
    </>
  );
  return (
    <li
      className={[
        "rounded-card px-row py-2.5 min-h-row-min flex items-center gap-3 transition-colors",
        done ? "bg-transparent border border-border-subtle" : "bg-surface shadow-hairline",
        doneHere ? "moment-flash" : "",
        leaving ? "moment-row-leave" : "",
        restored ? "animate-restored" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden={leaving || undefined}
    >
      <Checkbox
        checked={done}
        onChange={onToggle}
        shape="square"
        label={done ? `Desmarcar ${title}` : `Concluir ${title}`}
        disabled={readOnly}
      />
      {to ? (
        <Link to={to} className={`${TITLE_COLUMN} min-h-touch -my-2.5 py-2.5`}>
          {body}
        </Link>
      ) : (
        <div className={`${TITLE_COLUMN} py-1`}>{body}</div>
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
