import { Clock } from "lucide-react";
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
}

export function TaskRow({
  title,
  done,
  onToggle,
  to,
  projectLabel,
  dueLabel,
  urgentLabel,
}: TaskRowProps) {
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
      {(urgentLabel || projectLabel || dueLabel) && (
        <div className="flex items-center gap-2 shrink-0">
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
    </li>
  );
}
