import { ChevronLeft, ChevronRight } from "lucide-react";
import type { MonthGridDay } from "../../domain/calendar";

export interface MiniMonthProps {
  monthMain: string;
  monthYear: string;
  weeks: ReadonlyArray<ReadonlyArray<MonthGridDay>>;
  focusedDay?: string;
  today: string;
  focusedWeekDays?: ReadonlySet<string>;
  eventDays?: ReadonlySet<string>;
  milestoneDays?: ReadonlySet<string>;
  positiveDays?: ReadonlySet<string>;
  hideHeader?: boolean;
  todayStyle?: "accent" | "solid";
  alwaysShowLegend?: boolean;
  touchCells?: boolean;
  formatDayAriaLabel?: (
    date: string,
    flags: { isToday: boolean; isPositive: boolean; hasMilestone: boolean },
  ) => string;
  onSelectDay: (date: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

const WEEKDAY_LETTERS = ["S", "T", "Q", "Q", "S", "S", "D"] as const;

function dayNumberOf(dateKey: string): string {
  return String(Number(dateKey.slice(8, 10)));
}

/**
 * Compact month calendar shared between the desktop /agenda sidebar and /painel.
 * Highlights the focused week as a soft pill strip and marks focused, today, milestone, and on-track days.
 */
export function MiniMonth({
  monthMain,
  monthYear,
  weeks,
  focusedDay,
  today,
  focusedWeekDays,
  eventDays,
  milestoneDays,
  positiveDays,
  hideHeader = false,
  todayStyle = "accent",
  alwaysShowLegend = false,
  touchCells = false,
  formatDayAriaLabel,
  onSelectDay,
  onPrevMonth,
  onNextMonth,
}: MiniMonthProps) {
  const showLegend =
    alwaysShowLegend || (positiveDays?.size ?? 0) > 0 || (milestoneDays?.size ?? 0) > 0;

  return (
    <div className="flex flex-col gap-2">
      {!hideHeader && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-body-strong text-primary min-w-0 truncate">
            {monthMain} <span className="text-secondary font-normal">{monthYear}</span>
          </p>
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onPrevMonth}
              aria-label="Mês anterior"
              className="size-touch -my-2 inline-flex items-center justify-center rounded-button text-secondary hover:text-primary hover:bg-surface transition-colors cursor-pointer"
            >
              <ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onNextMonth}
              aria-label="Próximo mês"
              className="size-touch -my-2 -mr-2 inline-flex items-center justify-center rounded-button text-secondary hover:text-primary hover:bg-surface transition-colors cursor-pointer"
            >
              <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-7 text-center" aria-hidden="true">
        {WEEKDAY_LETTERS.map((letter, index) => (
          <span key={index} className="py-1 text-caption text-secondary">
            {letter}
          </span>
        ))}
      </div>

      <div className="flex flex-col gap-0.5" role="grid" aria-label={`${monthMain} ${monthYear}`}>
        {weeks.map((week, weekIndex) => {
          const inFocusedWeek = focusedWeekDays
            ? week.some((cell) => focusedWeekDays.has(cell.date))
            : false;
          return (
            <div
              key={week[0]?.date ?? weekIndex}
              role="row"
              className={[
                "grid grid-cols-7 items-center",
                inFocusedWeek ? "rounded-pill bg-surface/80" : "",
              ].join(" ")}
            >
              {week.map((cell) => {
                const isFocused = focusedDay !== undefined && cell.date === focusedDay;
                const isToday = cell.date === today;
                const isPositive = positiveDays?.has(cell.date) ?? false;
                const hasMilestone = milestoneDays?.has(cell.date) ?? false;
                const hasEvent = eventDays?.has(cell.date) ?? false;
                const ariaLabel = formatDayAriaLabel
                  ? formatDayAriaLabel(cell.date, { isToday, isPositive, hasMilestone })
                  : cell.date;

                if (touchCells) {
                  const circleClasses =
                    isToday && todayStyle === "solid" && !isFocused
                      ? "bg-primary text-bg font-semibold"
                      : isFocused
                        ? "bg-surface shadow-hairline ring-1 ring-border-subtle font-semibold text-primary"
                        : isPositive
                          ? "bg-positive-tint text-positive-text font-medium"
                          : !cell.inMonth
                            ? "text-secondary/50"
                            : isToday
                              ? "text-accent-text font-semibold"
                              : "text-primary";

                  return (
                    <button
                      key={cell.date}
                      type="button"
                      role="gridcell"
                      aria-label={ariaLabel}
                      aria-pressed={focusedDay !== undefined ? isFocused : undefined}
                      onClick={() => onSelectDay(cell.date)}
                      className="relative min-h-touch w-full flex flex-col items-center justify-center rounded-card hover:bg-surface-tint/60 transition-colors cursor-pointer"
                    >
                      <span
                        className={[
                          "size-8 rounded-pill flex items-center justify-center text-label tabular-nums leading-none",
                          circleClasses,
                        ].join(" ")}
                      >
                        {dayNumberOf(cell.date)}
                      </span>
                      <span
                        className="mt-0.5 h-1.5 flex items-center justify-center gap-0.5"
                        aria-hidden="true"
                      >
                        {hasMilestone && <span className="size-1.5 rounded-full bg-milestone" />}
                        {hasEvent && !isFocused && !hasMilestone && (
                          <span className="size-1.5 rounded-full bg-control-off" />
                        )}
                      </span>
                    </button>
                  );
                }

                return (
                  <button
                    key={cell.date}
                    type="button"
                    role="gridcell"
                    aria-label={ariaLabel}
                    aria-pressed={isFocused}
                    onClick={() => onSelectDay(cell.date)}
                    className={[
                      "relative min-h-8 py-0.5 rounded-pill flex flex-col items-center justify-center text-caption tabular-nums transition-colors cursor-pointer",
                      isFocused
                        ? "bg-surface shadow-hairline ring-1 ring-border-subtle font-semibold"
                        : isToday && todayStyle === "solid"
                          ? "bg-primary text-bg font-semibold"
                          : isPositive
                            ? "bg-positive-tint text-positive-text font-medium"
                            : "hover:bg-surface/60",
                      isToday && todayStyle !== "solid"
                        ? "text-accent-text font-semibold"
                        : !isPositive && !cell.inMonth && !(isToday && todayStyle === "solid")
                          ? "text-secondary/50"
                          : !isPositive && !(isToday && todayStyle === "solid")
                            ? "text-primary"
                            : "",
                    ].join(" ")}
                  >
                    <span className="leading-none">{dayNumberOf(cell.date)}</span>
                    <span
                      className="mt-0.5 h-1 flex items-center justify-center gap-0.5"
                      aria-hidden="true"
                    >
                      {hasMilestone && <span className="size-1 rounded-full bg-milestone" />}
                      {hasEvent && !isFocused && !hasMilestone && (
                        <span className="size-1 rounded-full bg-control-off" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {showLegend && (
        <div className="flex flex-wrap items-center gap-3 pt-1 text-caption text-secondary">
          {(alwaysShowLegend || (positiveDays?.size ?? 0) > 0) && (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-positive" aria-hidden="true" />
              <span>Em dia</span>
            </span>
          )}
          {(alwaysShowLegend || (milestoneDays?.size ?? 0) > 0) && (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-milestone" aria-hidden="true" />
              <span>Prazo</span>
            </span>
          )}
          {alwaysShowLegend && (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              <span>Hoje</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
