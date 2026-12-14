import { Link } from "react-router";
import { Checkbox } from "../ui/Checkbox";

export interface HabitRowProps {
  id: string;
  name: string;
  done: boolean;
  onToggle: (done: boolean) => void;
  to?: string;
  streakLabel: string;
}

export function HabitRow({ name, done, onToggle, to, streakLabel }: HabitRowProps) {
  return (
    <li className="bg-surface rounded-card px-row py-2.5 min-h-row-min flex items-center gap-3">
      <Checkbox
        checked={done}
        onChange={onToggle}
        shape="circle"
        label={done ? `Desmarcar ${name}` : `Concluir ${name}`}
      />
      {to ? (
        <Link
          to={to}
          className={[
            "flex-1 min-w-0 py-1 text-body transition-colors",
            done ? "text-secondary line-through" : "text-primary",
          ].join(" ")}
        >
          {name}
        </Link>
      ) : (
        <span
          className={[
            "flex-1 min-w-0 py-1 text-body transition-colors",
            done ? "text-secondary line-through" : "text-primary",
          ].join(" ")}
        >
          {name}
        </span>
      )}
      <span className="text-label text-secondary shrink-0">{streakLabel}</span>
    </li>
  );
}
