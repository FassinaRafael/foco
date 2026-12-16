import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { celebrateFeedback } from "../../lib/haptics";

export interface HabitCounterButtonProps {
  count: number;
  goal: number;
  /** Full action label, e.g. "Adicionar 1 em Água (3 de 8 copos)". */
  label: string;
  onTap: () => void;
  className?: string;
}

// 32px ring (size-8): stroke 3 centered on the edge minus half of it.
const SIZE = 32;
const RADIUS = 14.5;
const LENGTH = 2 * Math.PI * RADIUS;

/**
 * Round control of a habit with a daily goal, in place of the checkbox: an accent arc with the
 * count inside while below the goal; a filled accent circle with a check once reached (drawn
 * over the full arc).
 */
export function HabitCounterButton({
  count,
  goal,
  label,
  onTap,
  className,
}: HabitCounterButtonProps) {
  const reached = count >= goal;
  const fraction = goal > 0 ? Math.min(1, count / goal) : 0;

  // Counted up here: a squeeze per tap (two class names so each tap restarts it) and the new
  // number rises in; reaching the goal fills the circle and draws the check (DESIGN.md §5).
  const [previousCount, setPreviousCount] = useState(count);
  const [taps, setTaps] = useState(0);
  const [reachedHere, setReachedHere] = useState(false);
  if (count !== previousCount) {
    const grew = count > previousCount;
    setPreviousCount(count);
    setTaps(grew ? taps + 1 : 0);
    setReachedHere(grew && reached && previousCount < goal);
  }

  useEffect(() => {
    if (reachedHere) celebrateFeedback();
  }, [reachedHere]);

  const motionClass = reachedHere
    ? "moment-reach"
    : taps > 0
      ? taps % 2 === 1
        ? "moment-tap"
        : "moment-tap-alt"
      : "";

  return (
    <button
      type="button"
      aria-label={label}
      onClick={onTap}
      className={[
        "relative size-touch -m-1.5 flex items-center justify-center shrink-0 rounded-full cursor-pointer",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {reachedHere && (
        <span
          aria-hidden="true"
          className="moment-ripple-late absolute size-8 rounded-full bg-accent"
        />
      )}
      <span
        className={[
          "relative size-8 flex items-center justify-center rounded-full transition-transform active:scale-90",
          motionClass,
        ].join(" ")}
      >
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="absolute inset-0 -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            strokeWidth={3}
            className="stroke-track"
          />
          {count > 0 && (
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray={LENGTH}
              strokeDashoffset={LENGTH * (1 - fraction)}
              className="stroke-accent motion-safe:transition-[stroke-dashoffset] motion-safe:duration-250"
            />
          )}
        </svg>
        {reached ? (
          <span
            className={[
              "absolute inset-0 rounded-full bg-accent text-white flex items-center justify-center",
              reachedHere ? "moment-fill-in" : "",
            ].join(" ")}
          >
            <Check
              size={16}
              strokeWidth={2.25}
              aria-hidden="true"
              className={reachedHere ? "moment-check-late" : undefined}
            />
          </span>
        ) : (
          <span
            key={count}
            aria-hidden="true"
            className={[
              "relative text-caption font-semibold text-primary",
              taps > 0 ? "moment-count-in" : "",
            ].join(" ")}
          >
            {count}
          </span>
        )}
      </span>
    </button>
  );
}
