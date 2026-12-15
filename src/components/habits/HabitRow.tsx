import { Link } from "react-router";
import { Checkbox } from "../ui/Checkbox";

export interface HabitRowTrailDot {
  key: string;
  done: boolean;
  isToday?: boolean;
}

export interface HabitRowProps {
  id: string;
  name: string;
  done: boolean;
  onToggle: (done: boolean) => void;
  to?: string;
  streakLabel: string;
  trail?: ReadonlyArray<HabitRowTrailDot>;
  trailLabel?: string;
}

export function HabitRow({
  name,
  done,
  onToggle,
  to,
  streakLabel,
  trail,
  trailLabel,
}: HabitRowProps) {
  return (
    <li className="bg-surface rounded-card shadow-hairline min-h-14.5 px-row py-2 flex items-center gap-3">
      <Checkbox
        checked={done}
        onChange={onToggle}
        shape="circle"
        label={done ? `Desmarcar ${name}` : `Concluir ${name}`}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        {to ? (
          <Link
            to={to}
            className={[
              "py-0.5 text-body transition-colors",
              done ? "text-secondary line-through" : "text-primary",
            ].join(" ")}
          >
            {name}
          </Link>
        ) : (
          <span
            className={[
              "py-0.5 text-body transition-colors",
              done ? "text-secondary line-through" : "text-primary",
            ].join(" ")}
          >
            {name}
          </span>
        )}
        <span className="text-caption text-secondary">{streakLabel}</span>
      </div>
      {trail && trail.length > 0 && (
        <span role="img" aria-label={trailLabel} className="flex items-center gap-0.75 shrink-0">
          {trail.map((dot) => (
            <span
              key={dot.key}
              aria-hidden="true"
              className={[
                "size-1.5 rounded-full",
                dot.done ? "bg-accent" : "bg-track",
                dot.isToday
                  ? "ring-[1.5px] ring-accent-tint ring-offset-1 ring-offset-surface"
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
            />
          ))}
        </span>
      )}
    </li>
  );
}
