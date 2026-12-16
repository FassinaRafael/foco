import { Check } from "lucide-react";

/**
 * - `done`: every habit of the day done;
 * - `partial`: some done (`fraction` drawn as an arc);
 * - `missed`: none done on a past day;
 * - `today`: nothing done yet today;
 * - `future` / `empty` (no habits that day).
 */
export type WeekDayStatus = "done" | "partial" | "missed" | "today" | "future" | "empty";

export interface WeekStripDay {
  key: string;
  shortLabel: string;
  ariaLabel: string;
  status: WeekDayStatus;
  isToday?: boolean;
  /** 0–1, used by `partial`. */
  fraction?: number;
}

export interface WeekStripProps {
  days: ReadonlyArray<WeekStripDay>;
}

const CIRCLE_STATUS_CLASSES: Record<WeekDayStatus, string> = {
  done: "bg-accent text-white",
  partial: "bg-transparent",
  today: "border-2 border-accent bg-transparent",
  missed: "bg-surface-tint",
  future: "bg-surface-tint",
  empty: "bg-surface-tint",
};

// Ring geometry in the 34px circle (size-8.5): stroke 3, centered on the edge minus half of it.
const RING_SIZE = 34;
const RING_RADIUS = 15.5;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

export function WeekStrip({ days }: WeekStripProps) {
  return (
    <section
      aria-label="Progresso da semana"
      className="bg-surface rounded-section px-3.5 py-3 shadow-hairline"
    >
      <div className="grid grid-cols-7 gap-2 justify-items-center">
        {days.map((day) => {
          const isToday = day.isToday ?? day.status === "today";
          return (
            <div key={day.key} className="flex flex-col items-center gap-1.5">
              <span
                aria-hidden="true"
                className={[
                  "text-caption",
                  isToday ? "font-semibold text-accent-text" : "font-medium text-secondary",
                ].join(" ")}
              >
                {day.shortLabel}
              </span>
              <span
                role="img"
                aria-label={day.ariaLabel}
                className={[
                  "size-8.5 rounded-full flex items-center justify-center",
                  CIRCLE_STATUS_CLASSES[day.status],
                ].join(" ")}
              >
                {day.status === "done" && <Check size={15} strokeWidth={2.5} aria-hidden="true" />}
                {day.status === "partial" && <PartialRing fraction={day.fraction ?? 0} />}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function PartialRing({ fraction }: { fraction: number }) {
  const clamped = Math.max(0, Math.min(1, fraction));
  return (
    <svg
      width={RING_SIZE}
      height={RING_SIZE}
      viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
      className="-rotate-90"
      aria-hidden="true"
    >
      <circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RING_RADIUS}
        fill="none"
        strokeWidth={3}
        className="stroke-track"
      />
      <circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RING_RADIUS}
        fill="none"
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={RING_LENGTH}
        strokeDashoffset={RING_LENGTH * (1 - clamped)}
        className="stroke-accent"
      />
    </svg>
  );
}
