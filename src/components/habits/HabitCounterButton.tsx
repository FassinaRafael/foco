import { Check } from "lucide-react";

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
 * count inside while below the goal; a filled accent circle with a check once reached.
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

  return (
    <button
      type="button"
      aria-label={label}
      onClick={onTap}
      className={[
        "size-touch -m-1.5 flex items-center justify-center shrink-0 rounded-full cursor-pointer",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="relative size-8 flex items-center justify-center rounded-full transition-transform active:scale-90">
        {reached ? (
          <span className="size-8 rounded-full bg-accent text-white flex items-center justify-center">
            <Check size={16} strokeWidth={2.25} aria-hidden="true" />
          </span>
        ) : (
          <>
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
            <span aria-hidden="true" className="relative text-caption font-semibold text-primary">
              {count}
            </span>
          </>
        )}
      </span>
    </button>
  );
}
