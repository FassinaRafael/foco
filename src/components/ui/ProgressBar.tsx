export interface ProgressBarProps {
  value: number;
  label?: string;
  className?: string;
}

export function ProgressBar({ value, label = "Progresso", className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={[
        "h-progress-bar w-full overflow-hidden rounded-pill bg-surface-tint",
        className ?? "",
      ]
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
