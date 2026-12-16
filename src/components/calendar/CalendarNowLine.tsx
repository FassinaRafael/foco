import { DAY_MINUTES } from "../../domain/calendar";

export interface CalendarNowLineProps {
  minute: number;
  dayIndex: number;
  dayCount: number;
}

/**
 * Current-time line ("agora", `accent-text`) across the day columns. The time itself is drawn
 * by `CalendarNowLabel` in the hour gutter, which stays put when the Week view scrolls sideways.
 */
export function CalendarNowLine({ minute, dayIndex, dayCount }: CalendarNowLineProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 z-20 flex items-center h-3 -translate-y-1/2"
      style={{ top: `${(minute / DAY_MINUTES) * 100}%` }}
    >
      {dayCount > 1 && <div className="w-full h-px bg-accent-text opacity-40" />}
      <div
        className="absolute inset-y-0 flex items-center"
        style={{
          left: `${(dayIndex / dayCount) * 100}%`,
          width: `${(1 / dayCount) * 100}%`,
        }}
      >
        <span className="size-2 rounded-full bg-accent-text -ml-1 shrink-0" />
        <div className="h-[1.5px] flex-1 bg-accent-text" />
      </div>
    </div>
  );
}

/** The current time in the hour gutter, level with `CalendarNowLine`. */
export function CalendarNowLabel({ minute, timeLabel }: { minute: number; timeLabel: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 z-10 pr-1.5 flex justify-end -translate-y-1/2"
      style={{ top: `${(minute / DAY_MINUTES) * 100}%` }}
    >
      {/* bg-surface only masks the hour label underneath; it is not a pill. */}
      <span className="bg-surface px-1 text-caption font-semibold text-accent-text tabular-nums">
        {timeLabel}
      </span>
    </div>
  );
}
