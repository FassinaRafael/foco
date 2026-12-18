import { Timer } from "lucide-react";
import { DashboardCard } from "./DashboardCard";
import { useDashboardMoment } from "./dashboardMoment";

export interface FocusHistoryDayItem {
  date: string;
  /** Height of the bar, 0–100 against the week's longest day. */
  percent: number;
  label: string;
  ariaLabel: string;
  isToday: boolean;
}

export interface FocusHistoryProjectItem {
  key: string;
  name: string;
  minutesLabel: string;
  /** Share of the week's focus, 0–100. */
  percent: number;
}

export interface FocusHistoryCardProps {
  weekRangeLabel: string;
  /** "3 h 20"; absent when nothing was focused this week. */
  totalLabel?: string;
  days: ReadonlyArray<FocusHistoryDayItem>;
  projects: ReadonlyArray<FocusHistoryProjectItem>;
}

/** The week's focus: total, minutes per day (Monday to Sunday) and the projects with most focus. */
export function FocusHistoryCard({
  weekRangeLabel,
  totalLabel,
  days,
  projects,
}: FocusHistoryCardProps) {
  const moment = useDashboardMoment();
  return (
    <DashboardCard
      icon={Timer}
      title="Foco"
      subtitle={weekRangeLabel}
      headingId="dashboard-focus-history"
      right={
        totalLabel ? (
          <span className="bg-accent-tint text-accent-text rounded-pill px-2.5 py-1 text-caption font-semibold tabular-nums shrink-0">
            {totalLabel}
          </span>
        ) : undefined
      }
    >
      {totalLabel ? (
        <>
          <ul className="grid grid-cols-7 gap-1 sm:gap-2 items-end pt-1">
            {days.map((day) => (
              <li
                key={day.date}
                aria-label={day.ariaLabel}
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  aria-hidden="true"
                  className="w-6 sm:w-7 h-focus-chart rounded-pill bg-track flex items-end overflow-hidden"
                >
                  {day.percent > 0 && (
                    <div
                      className={[
                        "w-full rounded-pill",
                        moment ? "moment-bar-pop" : "",
                        day.isToday ? "bg-accent" : "bg-accent-tint",
                      ].join(" ")}
                      style={{ height: `${Math.max(day.percent, 8)}%` }}
                    />
                  )}
                </div>
                <span
                  aria-hidden="true"
                  className={[
                    "text-caption tabular-nums",
                    day.isToday ? "text-accent-text font-semibold" : "text-secondary",
                  ].join(" ")}
                >
                  {day.label}
                </span>
              </li>
            ))}
          </ul>

          {projects.length > 0 && (
            <ul className="flex flex-col gap-2.5 border-t border-border-subtle pt-3">
              {projects.map((project) => (
                <li key={project.key} className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-body text-primary truncate">{project.name}</span>
                    <span className="text-label text-secondary tabular-nums shrink-0">
                      {project.minutesLabel}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-progress-bar rounded-pill bg-track overflow-hidden"
                  >
                    <div
                      className="h-full rounded-pill bg-accent"
                      style={{ width: `${project.percent}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <p className="text-body text-secondary">
          Nenhum foco nesta semana ainda. Cada sessão que você terminar aparece aqui.
        </p>
      )}
    </DashboardCard>
  );
}
