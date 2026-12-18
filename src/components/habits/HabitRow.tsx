import { useState } from "react";
import { Link } from "react-router";
import { Checkbox } from "../ui/Checkbox";
import { HabitCounterButton } from "./HabitCounterButton";
import { useJustRestored } from "../../lib/recentlyRestored";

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
  /** Habit with a daily goal: a counter replaces the checkbox and `onToggle` is not used. */
  counter?: { count: number; goal: number; label: string; onTap: () => void };
}

export function HabitRow({
  id,
  name,
  done,
  onToggle,
  to,
  streakLabel,
  trail,
  trailLabel,
  counter,
}: HabitRowProps) {
  // Done here: the row holds the accent tint, today's dot pops and the streak comes back with
  // its new value (DESIGN.md §5).
  const [previousDone, setPreviousDone] = useState(done);
  const [doneHere, setDoneHere] = useState(false);
  if (done !== previousDone) {
    setPreviousDone(done);
    setDoneHere(done);
  }

  const restored = useJustRestored(id);

  // The strike is drawn across when the habit is done here.
  const title = (
    <span className={done ? "moment-strike moment-strike-on" : "moment-strike"}>{name}</span>
  );

  return (
    <li
      className={[
        "relative bg-surface rounded-card shadow-hairline min-h-14.5 px-row py-2 flex items-center gap-3",
        doneHere ? "moment-flash" : "",
        restored ? "animate-restored" : "",
      ].join(" ")}
    >
      {counter ? (
        <HabitCounterButton
          count={counter.count}
          goal={counter.goal}
          label={counter.label}
          onTap={counter.onTap}
          className="relative z-10"
        />
      ) : (
        <Checkbox
          checked={done}
          onChange={onToggle}
          shape="circle"
          label={done ? `Desmarcar ${name}` : `Concluir ${name}`}
          className="relative z-10"
        />
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        {to ? (
          <Link
            to={to}
            className={[
              "py-0.5 text-body break-words transition-colors after:absolute after:inset-0 after:rounded-card",
              done ? "text-secondary" : "text-primary",
            ].join(" ")}
          >
            {title}
          </Link>
        ) : (
          <span
            className={[
              "py-0.5 text-body break-words transition-colors",
              done ? "text-secondary" : "text-primary",
            ].join(" ")}
          >
            {title}
          </span>
        )}
        <span
          key={doneHere ? streakLabel : "streak"}
          className={["text-caption text-secondary", doneHere ? "moment-streak-in" : ""].join(" ")}
        >
          {streakLabel}
        </span>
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
                dot.isToday && doneHere ? "moment-dot-pop" : "",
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
