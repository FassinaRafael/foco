export interface ProgressBarSegments {
  done: number;
  total: number;
}

/** `urgent` marks an overdue project; otherwise the bar is `accent`, and `positive` once complete. */
export type ProgressBarTone = "accent" | "urgent";

export interface ProgressBarProps {
  value: number;
  segments?: ProgressBarSegments;
  tone?: ProgressBarTone;
  label?: string;
  className?: string;
  /** Fill from the left when it first shows (dashboard cascade, DESIGN.md §5). */
  animateIn?: boolean;
}

export function ProgressBar({
  value,
  segments,
  tone = "accent",
  label = "Progresso",
  className,
  animateIn = false,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const useSegments = segments && segments.total > 0 && segments.total <= 12;
  // Same rule as ProgressRing: indigo while in progress, emerald only once everything is done.
  const complete =
    segments && segments.total > 0 ? segments.done >= segments.total : clamped >= 100;
  const fillClass = tone === "urgent" ? "bg-urgent-text" : complete ? "bg-positive" : "bg-accent";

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
              index < segments.done ? fillClass : "bg-track",
              animateIn && index < segments.done ? "moment-grow-x" : "",
            ].join(" ")}
            style={animateIn ? { animationDelay: `${180 + index * 60}ms` } : undefined}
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
        className={[
          "h-full rounded-pill transition-[width] duration-200",
          fillClass,
          animateIn ? "moment-grow-x" : "",
        ].join(" ")}
        style={{ width: `${clamped}%`, animationDelay: animateIn ? "360ms" : undefined }}
      />
    </div>
  );
}
