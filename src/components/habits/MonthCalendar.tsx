import { useId } from "react";

export interface MonthCalendarDay {
  day: number;
  done: boolean;
  isToday: boolean;
}

export interface MonthCalendarProps {
  monthLabel: string;
  leadingEmptyDays: number;
  days: ReadonlyArray<MonthCalendarDay>;
}

const WEEKDAY_HEADERS = ["S", "T", "Q", "Q", "S", "S", "D"];

export function MonthCalendar({ monthLabel, leadingEmptyDays, days }: MonthCalendarProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="bg-surface rounded-section p-card shadow-hairline flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-heading text-primary">
          {monthLabel}
        </h2>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-caption text-secondary">
            <span className="size-2 rounded-full bg-positive" aria-hidden="true" />
            Feito
          </span>
          <span className="inline-flex items-center gap-1 text-caption text-secondary">
            <span className="size-2 rounded-full border-2 border-accent" aria-hidden="true" />
            Hoje
          </span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center" aria-hidden="true">
        {WEEKDAY_HEADERS.map((letter, idx) => (
          <span key={`${letter}-${idx}`} className="text-caption text-secondary">
            {letter}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 justify-items-center">
        {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
          <span key={`empty-${idx}`} className="size-9" aria-hidden="true" />
        ))}
        {days.map((item) => {
          const stateClass = item.done
            ? "bg-positive text-white"
            : item.isToday
              ? "border-2 border-accent text-accent-text"
              : "text-secondary";

          return (
            <span
              key={item.day}
              className={[
                "size-9 rounded-full flex items-center justify-center text-label",
                stateClass,
              ].join(" ")}
            >
              <span aria-hidden="true">{item.day}</span>
              <span className="sr-only">
                {`Dia ${item.day}${item.isToday ? " (hoje)" : ""}${item.done ? ": feito" : ""}`}
              </span>
            </span>
          );
        })}
      </div>
    </section>
  );
}
