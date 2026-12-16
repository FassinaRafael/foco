export interface ProgressBarSegments {
  done: number;
  total: number;
}

export type ProgressBarTone = "accent" | "positive" | "urgent";

export interface ProgressBarProps {
  value: number;
  segments?: ProgressBarSegments;
  tone?: ProgressBarTone;
  striped?: boolean;
  label?: string;
  className?: string;
}

const FILL_CLASSES: Record<ProgressBarTone, string> = {
  accent: "bg-accent",
  positive: "bg-positive",
  urgent: "bg-urgent-text",
};

export function ProgressBar({
  value,
  segments,
  tone = "accent",
  striped = false,
  label = "Progresso",
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const useSegments = segments && segments.total > 0 && segments.total <= 12;
  const fillClass = FILL_CLASSES[tone];
  const trackClass = striped ? "bg-track-striped" : "bg-track";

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
              index < segments.done ? fillClass : trackClass,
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
      className={["h-progress-bar w-full overflow-hidden rounded-pill", trackClass, className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className={["h-full rounded-pill transition-[width] duration-200", fillClass].join(" ")}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
