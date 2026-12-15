import { useId } from "react";

export type HeatmapLevel = 0 | 1 | 2 | 3;

export interface HeatmapCell {
  key: string;
  level: HeatmapLevel;
  ariaLabel: string;
  isToday?: boolean;
  isFuture?: boolean;
}

export interface HeatmapMonthLabel {
  label: string;
  colStart: number;
}

export interface HeatmapProps {
  title?: string;
  weeks: ReadonlyArray<ReadonlyArray<HeatmapCell>>;
  monthLabels?: ReadonlyArray<HeatmapMonthLabel>;
}

const CELL_CLASSES: Record<HeatmapLevel, string> = {
  0: "bg-track",
  1: "bg-heat-1",
  2: "bg-heat-2",
  3: "bg-accent",
};

export function Heatmap({ title = "Últimas 12 semanas", weeks, monthLabels }: HeatmapProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="bg-surface rounded-section p-card shadow-hairline flex flex-col gap-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-heading text-primary">
          {title}
        </h2>
        <div className="flex items-center gap-1" aria-label="Legenda de intensidade">
          <span className="text-caption text-secondary">Menos</span>
          <span className="size-2.5 rounded-sm bg-track" aria-hidden="true" />
          <span className="size-2.5 rounded-sm bg-heat-1" aria-hidden="true" />
          <span className="size-2.5 rounded-sm bg-heat-2" aria-hidden="true" />
          <span className="size-2.5 rounded-sm bg-accent" aria-hidden="true" />
          <span className="text-caption text-secondary">Mais</span>
        </div>
      </div>

      {monthLabels && monthLabels.length > 0 && (
        <div
          aria-hidden="true"
          className="grid grid-cols-12 gap-0.75 text-[11px] leading-3.5 font-medium text-secondary"
        >
          {monthLabels.map((month) => (
            <span
              key={`${month.label}-${month.colStart}`}
              style={{ gridColumnStart: month.colStart }}
            >
              {month.label}
            </span>
          ))}
        </div>
      )}

      <div
        className="grid grid-cols-12 grid-rows-7 grid-flow-col gap-0.75"
        role="img"
        aria-label={`Mapa de atividades: ${title}`}
      >
        {weeks.flatMap((week) =>
          week.map((cell) => (
            <span
              key={cell.key}
              title={cell.ariaLabel}
              className={[
                "h-3 rounded-sm",
                cell.isFuture
                  ? "bg-transparent border border-border-subtle"
                  : CELL_CLASSES[cell.level],
                cell.isToday ? "ring-[1.5px] ring-accent ring-offset-1 ring-offset-surface" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            />
          )),
        )}
      </div>
    </section>
  );
}
