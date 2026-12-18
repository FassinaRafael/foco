import { ChartColumn } from "lucide-react";
import { DashboardCard } from "./DashboardCard";
import { useDashboardMoment } from "./dashboardMoment";
import { CountUp } from "../ui/CountUp";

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

/** Monday-to-Sunday bars of planned items completed per day: past in accent-tint, today in accent. */
export function WeekChart({ weekRangeLabel, averageLabel, days }: WeekChartProps) {
  const moment = useDashboardMoment();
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
            {days.map((day, index) => {
              const isToday = day.kind === "today";
              const showPercent = day.kind !== "future" && day.total > 0;
              const showFill = showPercent && day.percent > 0;

              return (
                <li
                  key={day.date}
                  aria-label={day.ariaLabel}
                  className="flex flex-col items-center"
                >
                  <div aria-hidden="true" className="flex flex-col items-center gap-1.5 w-full">
                    <span
                      className={[
                        "h-5 flex items-center text-caption tabular-nums",
                        isToday ? "text-accent-text font-semibold" : "text-secondary",
                      ].join(" ")}
                    >
                      {showPercent ? (
                        <>
                          <CountUp value={day.percent} enabled={moment} />%
                        </>
                      ) : (
                        ""
                      )}
                    </span>

                    <div className="w-7 sm:w-8 h-week-chart lg:h-week-chart-lg rounded-pill bg-track flex items-end overflow-hidden">
                      {showFill && (
                        <div
                          className={[
                            "w-full rounded-pill",
                            moment ? "moment-bar-pop" : "",
                            isToday ? "bg-accent" : "bg-accent-tint",
                          ].join(" ")}
                          style={{
                            height: `${day.percent}%`,
                            animationDelay: `${260 + index * 40}ms`,
                          }}
                        />
                      )}
                    </div>

                    <span
                      className={[
                        "h-5 flex items-center text-caption tabular-nums",
                        isToday ? "text-accent-text font-semibold" : "text-secondary",
                      ].join(" ")}
                    >
                      {day.bottomLabel}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </DashboardCard>
  );
}
