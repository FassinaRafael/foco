import { DAY_MINUTES } from "../../domain/calendar";

export interface CalendarNowLineProps {
  minute: number;
  timeLabel: string;
  dayIndex: number;
  dayCount: number;
}

/** Current-time marker ("agora", `accent-text`) across the hour grid when today is visible. */
export function CalendarNowLine({ minute, timeLabel, dayIndex, dayCount }: CalendarNowLineProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 z-20 flex items-center -translate-y-1/2"
      style={{ top: `${(minute / DAY_MINUTES) * 100}%` }}
    >
      <div className="w-time-gutter shrink-0 pr-1.5 flex justify-end">
        {/* bg-surface only masks the hour label underneath; it is not a pill. */}
        <span className="bg-surface px-1 text-caption font-semibold text-accent-text tabular-nums">
          {timeLabel}
        </span>
      </div>
      <div className="relative flex-1 flex items-center h-3">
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
    </div>
  );
}
