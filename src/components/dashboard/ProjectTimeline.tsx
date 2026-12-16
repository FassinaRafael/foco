import { ChartGantt, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { DashboardCard } from "./DashboardCard";

export interface TimelineAxisDayItem {
  date: string;
  label: string;
  isToday: boolean;
}

export interface TimelineRowItem {
  projectId: string;
  to: string;
  name: string;
  startCol: number;
  endCol: number;
  clippedStart: boolean;
  clippedEnd: boolean;
  percent: number;
  status: "active" | "done" | "overdue";
  ariaLabel: string;
}

export interface ProjectTimelineProps {
  subtitle: string;
  days: ReadonlyArray<TimelineAxisDayItem>;
  todayCol: number | null;
  windowIsFuture: boolean;
  rows: ReadonlyArray<TimelineRowItem>;
  totalRowCount: number;
  outsideCount: number;
  undatedCount: number;
  undatedLabel?: string;
  canResetWindow: boolean;
  onPrevWindow: () => void;
  onNextWindow: () => void;
  onResetWindow: () => void;
}

const MAX_TIMELINE_ROWS = 6;

/** 14-day timeline of active dated projects with the shared "agora" line (`accent-text`). */
export function ProjectTimeline({
  subtitle,
  days,
  todayCol,
  windowIsFuture,
  rows,
  totalRowCount,
  outsideCount,
  undatedCount,
  undatedLabel,
  canResetWindow,
  onPrevWindow,
  onNextWindow,
  onResetWindow,
}: ProjectTimelineProps) {
  const hasAnyDatedProject = totalRowCount > 0 || outsideCount > 0;
  const visibleRows = rows.slice(0, MAX_TIMELINE_ROWS);
  const dayCount = Math.max(1, days.length);

  return (
    <DashboardCard
      icon={ChartGantt}
      title="Projetos no tempo"
      subtitle={subtitle}
      headingId="dashboard-timeline"
      right={
        hasAnyDatedProject ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrevWindow}
              aria-label="Janela anterior"
              className="size-touch rounded-button bg-surface-tint text-secondary hover:text-primary hover:bg-track inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onNextWindow}
              aria-label="Próxima janela"
              className="size-touch rounded-button bg-surface-tint text-secondary hover:text-primary hover:bg-track inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        ) : undefined
      }
    >
      {!hasAnyDatedProject ? (
        <div className="flex flex-col gap-3">
          <p className="text-body text-secondary">Nenhum projeto com prazo.</p>
          <Link
            to="/projetos"
            className="min-h-touch self-start px-4 rounded-button bg-surface border border-border-subtle text-primary text-body-strong inline-flex items-center hover:bg-surface-tint transition-colors"
          >
            Ver projetos
          </Link>
          {undatedCount > 0 && undatedLabel && (
            <Link
              to="/projetos"
              className="text-label text-secondary hover:text-primary min-h-touch self-start inline-flex items-center -my-2"
            >
              {undatedLabel}
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="relative flex flex-col gap-1">
            {todayCol !== null && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 z-10 flex flex-col items-center -translate-x-1/2"
                style={{ left: `${((todayCol + 0.5) / dayCount) * 100}%` }}
              >
                {/* A thin surface outline keeps the line visible over indigo bars. */}
                <span className="size-2 rounded-full bg-accent-text ring-2 ring-surface shrink-0" />
                <span className="w-0.5 flex-1 bg-accent-text ring-1 ring-surface" />
              </div>
            )}

            {visibleRows.length === 0 ? (
              <div className="rounded-card bg-surface-tint px-3 py-4 flex items-center justify-between gap-2">
                <span className="text-label text-secondary">Nenhum projeto nesta janela.</span>
                {canResetWindow && (
                  <button
                    type="button"
                    onClick={onResetWindow}
                    className="min-h-touch px-2 text-label text-accent-text hover:underline shrink-0 cursor-pointer"
                  >
                    Voltar para hoje
                  </button>
                )}
              </div>
            ) : (
              visibleRows.map((row) => {
                const leftPct = (row.startCol / dayCount) * 100;
                const spanCols = Math.max(1, row.endCol - row.startCol + 1);
                const widthPct = (spanCols / dayCount) * 100;
                const radiusClass = `${row.clippedStart ? "rounded-l-none" : "rounded-l-pill"} ${
                  row.clippedEnd ? "rounded-r-none" : "rounded-r-pill"
                }`;

                const elapsedPct =
                  todayCol !== null
                    ? (Math.max(0, Math.min(spanCols, todayCol + 0.5 - row.startCol)) / spanCols) *
                      100
                    : windowIsFuture
                      ? 0
                      : 100;

                const rowContent = (
                  <>
                    <span className="truncate min-w-0 text-label font-semibold">{row.name}</span>
                    <span className="flex items-center gap-1 shrink-0 text-label font-semibold tabular-nums">
                      {row.status === "overdue" && (
                        <span className="size-1.5 rounded-full bg-urgent-text shrink-0" />
                      )}
                      <span>{row.percent}%</span>
                      {row.status === "done" && <Check size={14} strokeWidth={2.25} />}
                      {!row.clippedEnd && (
                        <span className="size-2 rounded-full bg-milestone ring-2 ring-milestone-tint shrink-0" />
                      )}
                    </span>
                  </>
                );

                return (
                  <Link
                    key={row.projectId}
                    to={row.to}
                    aria-label={row.ariaLabel}
                    className="relative min-h-touch flex items-center group focus-visible:rounded-pill"
                  >
                    <div className="relative h-9 w-full rounded-pill bg-track-striped overflow-hidden">
                      <div
                        className={["absolute inset-y-0 overflow-hidden", radiusClass].join(" ")}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      >
                        {row.status === "active" ? (
                          <>
                            <div className="absolute inset-0 bg-accent-tint text-accent-text px-2.5 flex items-center justify-between gap-1.5">
                              {rowContent}
                            </div>
                            {elapsedPct > 0 && (
                              <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-accent text-white px-2.5 flex items-center justify-between gap-1.5"
                                style={{ clipPath: `inset(0 ${100 - elapsedPct}% 0 0)` }}
                              >
                                {rowContent}
                              </div>
                            )}
                          </>
                        ) : row.status === "done" ? (
                          <div className="absolute inset-0 bg-positive text-white px-2.5 flex items-center justify-between gap-1.5">
                            {rowContent}
                          </div>
                        ) : (
                          <div className="absolute inset-0 bg-urgent-bg text-urgent-text px-2.5 flex items-center justify-between gap-1.5">
                            {rowContent}
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>

          <div
            className="grid items-center text-center pt-1"
            style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}
          >
            {days.map((day) => (
              <span
                key={day.date}
                className={
                  day.isToday
                    ? "text-caption bg-primary text-bg rounded-pill py-0.5 font-semibold tabular-nums"
                    : "text-caption text-secondary tabular-nums"
                }
              >
                {day.label}
              </span>
            ))}
          </div>

          {(undatedCount > 0 || totalRowCount > MAX_TIMELINE_ROWS) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {undatedCount > 0 && undatedLabel ? (
                <Link
                  to="/projetos"
                  className="text-label text-secondary hover:text-primary min-h-touch inline-flex items-center -my-2"
                >
                  {undatedLabel}
                </Link>
              ) : (
                <span />
              )}
              {totalRowCount > MAX_TIMELINE_ROWS && (
                <Link
                  to="/projetos"
                  className="text-label text-accent-text hover:underline min-h-touch inline-flex items-center -my-2"
                >
                  Ver todos
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </DashboardCard>
  );
}
