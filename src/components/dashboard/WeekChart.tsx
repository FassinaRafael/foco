import { ChartColumn } from "lucide-react";
import { DashboardCard } from "./DashboardCard";

export interface WeekChartDayItem {
  date: string;
  kind: "past" | "today" | "future";
  percent: number;
  total: number;
  bottomLabel: string;
  ariaLabel: string;
}

export interface WeekChartProps {
  weekRangeLabel: string;
  averageLabel: string | null;
  days: ReadonlyArray<WeekChartDayItem>;
}

/** Monday-to-Sunday bar chart of planned items completed per day. */
export function WeekChart({ weekRangeLabel, averageLabel, days }: WeekChartProps) {
  return (
    <DashboardCard
      icon={ChartColumn}
      title="Semana"
      subtitle={weekRangeLabel}
      headingId="dashboard-week"
      right={
        averageLabel ? (
          <span className="bg-surface-tint text-secondary rounded-pill px-2.5 py-1 text-caption tabular-nums shrink-0">
            {averageLabel}
          </span>
        ) : undefined
      }
    >
      <div className="relative flex gap-3 pt-1">
        <div
          aria-hidden="true"
          className="hidden lg:flex flex-col justify-between h-week-chart-lg my-6.5 text-caption text-secondary tabular-nums w-9 text-right shrink-0"
        >
          <span>100%</span>
          <span>50%</span>
          <span>0%</span>
        </div>

        <div className="relative flex-1 min-w-0">
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute inset-x-0 top-6.5 bottom-6.5"
          >
            <div className="absolute inset-x-0 top-0 border-t border-border-subtle" />
            <div className="absolute inset-x-0 top-1/2 border-t border-border-subtle" />
            <div className="absolute inset-x-0 bottom-0 border-t border-border-subtle" />
          </div>

          <ul className="relative grid grid-cols-7 gap-1 sm:gap-2 items-end">
            {days.map((day) => {
              const showTopPill = day.kind !== "future" && day.total > 0;
              const isPast = day.kind === "past";
              const isToday = day.kind === "today";

              return (
                <li
                  key={day.date}
                  aria-label={day.ariaLabel}
                  className="flex flex-col items-center"
                >
                  <div aria-hidden="true" className="flex flex-col items-center gap-1.5 w-full">
                    <div className="h-5 flex items-center justify-center">
                      {showTopPill && isToday && (
                        <span className="bg-primary text-bg rounded-pill px-1.5 py-0.5 text-caption font-semibold tabular-nums leading-none">
                          {day.percent}%
                        </span>
                      )}
                      {showTopPill && isPast && (
                        <span
                          className={
                            day.percent > 0
                              ? "bg-positive text-white rounded-pill px-1.5 py-0.5 text-caption font-semibold tabular-nums leading-none"
                              : "bg-surface-tint text-secondary rounded-pill px-1.5 py-0.5 text-caption tabular-nums leading-none"
                          }
                        >
                          {day.percent}%
                        </span>
                      )}
                    </div>

                    <div className="w-7 sm:w-8 h-week-chart lg:h-week-chart-lg rounded-pill bg-track-striped flex items-end overflow-hidden">
                      {isPast && day.total > 0 && day.percent > 0 && (
                        <div
                          className="w-full rounded-pill bg-positive-tint ring-1 ring-inset ring-positive/30 animate-bar-grow"
                          style={{ height: `${day.percent}%` }}
                        />
                      )}
                      {isToday && day.total > 0 && day.percent > 0 && (
                        <div
                          className="w-full rounded-pill bg-primary animate-bar-grow"
                          style={{ height: `${day.percent}%` }}
                        />
                      )}
                    </div>

                    <div className="h-5 flex items-center justify-center">
                      {isToday ? (
                        <span className="bg-primary text-bg rounded-pill px-2 py-0.5 text-caption font-semibold tabular-nums leading-none">
                          {day.bottomLabel}
                        </span>
                      ) : (
                        <span className="text-caption text-secondary tabular-nums">
                          {day.bottomLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-1 text-caption text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-positive" aria-hidden="true" />
          <span>Feito</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
          <span>Hoje</span>
        </span>
      </div>
    </DashboardCard>
  );
}
