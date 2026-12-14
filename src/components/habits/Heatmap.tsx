import { useId } from "react";

export type HeatmapLevel = 0 | 1 | 2 | 3;

export interface HeatmapCell {
  key: string;
  level: HeatmapLevel;
  ariaLabel: string;
}

export interface HeatmapProps {
  title?: string;
  weeks: ReadonlyArray<ReadonlyArray<HeatmapCell>>;
}

const CELL_CLASSES: Record<HeatmapLevel, string> = {
  0: "bg-surface",
  1: "bg-accent-tint",
  2: "bg-accent/60",
  3: "bg-accent",
};

export function Heatmap({ title = "Últimas 12 semanas", weeks }: HeatmapProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="bg-surface rounded-card p-card flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-heading text-primary">
          {title}
        </h2>
        <div className="flex items-center gap-1" aria-label="Legenda de intensidade">
          <span className="text-caption text-secondary">Menos</span>
          <span className="size-3 rounded-sm bg-surface-tint" aria-hidden="true" />
          <span className="size-3 rounded-sm bg-accent-tint" aria-hidden="true" />
          <span className="size-3 rounded-sm bg-accent/60" aria-hidden="true" />
          <span className="size-3 rounded-sm bg-accent" aria-hidden="true" />
          <span className="text-caption text-secondary">Mais</span>
        </div>
      </div>

      <div className="bg-surface-tint rounded-card p-3 overflow-x-auto">
        <div
          className="grid grid-flow-col auto-cols-max gap-0.75 w-fit mx-auto"
          role="img"
          aria-label={`Mapa de atividades: ${title}`}
        >
          {weeks.map((week, weekIdx) => (
            <div key={week[0]?.key ?? String(weekIdx)} className="flex flex-col gap-0.75">
              {week.map((cell) => (
                <span
                  key={cell.key}
                  title={cell.ariaLabel}
                  className={["size-3 rounded-sm", CELL_CLASSES[cell.level]].join(" ")}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
