export interface ProgressBarSegments {
  done: number;
  total: number;
}

export interface ProgressBarProps {
  value: number;
  segments?: ProgressBarSegments;
  label?: string;
  className?: string;
}

export function ProgressBar({ value, segments, label = "Progresso", className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const useSegments = segments && segments.total > 0 && segments.total <= 12;

  if (useSegments) {
    return (
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className={["flex w-full gap-0.75", className ?? ""].filter(Boolean).join(" ")}
      >
        {Array.from({ length: segments.total }).map((_, index) => (
          <span
            key={index}
            aria-hidden="true"
            className={[
              "h-progress-bar flex-1 rounded-pill transition-colors duration-200",
              index < segments.done ? "bg-accent" : "bg-track",
            ].join(" ")}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={["h-progress-bar w-full overflow-hidden rounded-pill bg-track", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className="h-full rounded-pill bg-accent transition-[width] duration-200"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
