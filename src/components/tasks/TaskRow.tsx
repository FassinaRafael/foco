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
    <li className="bg-surface rounded-card px-row py-2.5 min-h-row-min flex items-center gap-3">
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
            "flex-1 min-w-0 py-1 text-body transition-colors",
            done ? "text-secondary line-through" : "text-primary",
          ].join(" ")}
        >
          {title}
        </Link>
      ) : (
        <span
          className={[
            "flex-1 min-w-0 py-1 text-body transition-colors",
            done ? "text-secondary line-through" : "text-primary",
          ].join(" ")}
        >
          {title}
        </span>
      )}
      {(urgentLabel || projectLabel || dueLabel) && (
        <div className="flex items-center gap-2 shrink-0">
          {urgentLabel && <Tag tone="urgent">{urgentLabel}</Tag>}
          {projectLabel && <Tag tone="project">{projectLabel}</Tag>}
          {dueLabel && <span className="text-label text-secondary">{dueLabel}</span>}
        </div>
      )}
    </li>
  );
}
