import type { ISODate } from "../../data/types";

export interface WeekDayStripItem {
  date: ISODate;
  weekdayLetter: string;
  dayNumber: string;
  fullAriaLabel: string;
  isToday: boolean;
  isFocused: boolean;
  hasEvents: boolean;
  hasMilestone?: boolean;
}

export interface WeekDayStripProps {
  days: ReadonlyArray<WeekDayStripItem>;
  onSelectDay: (date: ISODate) => void;
}

/** Seven-day strip (Mon–Sun) above the mobile Day view. */
export function WeekDayStrip({ days, onSelectDay }: WeekDayStripProps) {
  return (
    <div
      role="group"
      aria-label="Dias da semana"
      className="grid grid-cols-7 gap-1 bg-surface-tint rounded-section p-1.5"
    >
      {days.map((day) => (
        <button
          key={day.date}
          type="button"
          onClick={() => onSelectDay(day.date)}
          aria-label={day.fullAriaLabel}
          aria-pressed={day.isFocused}
          className={[
            "min-h-touch rounded-card py-1.5 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer active:scale-[0.98]",
            day.isFocused ? "bg-surface shadow-hairline" : "hover:bg-surface/60",
          ].join(" ")}
        >
          <span
            className={[
              "text-caption leading-none",
              day.isToday ? "text-accent-text font-semibold" : "text-secondary",
            ].join(" ")}
          >
            {day.weekdayLetter}
          </span>
          <span
            className={[
              "text-body-strong leading-tight tabular-nums",
              day.isToday ? "text-accent-text font-semibold" : "text-primary",
            ].join(" ")}
          >
            {day.dayNumber}
          </span>
          <span className="h-1.5 flex items-center justify-center gap-0.5" aria-hidden="true">
            {day.hasEvents && <span className="size-1 rounded-full bg-control-off" />}
            {day.hasMilestone && <span className="size-1.25 rounded-full bg-milestone" />}
          </span>
        </button>
      ))}
    </div>
  );
}
