import type { ReactNode } from "react";

export interface ProgressRingProps {
  value: number;
  size?: number;
  label?: string;
  children?: ReactNode;
  className?: string;
}

export function ProgressRing({
  value,
  size = 56,
  label = "Progresso",
  children,
  className,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className={["flex items-center gap-4", className ?? ""].filter(Boolean).join(" ")}>
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 56 56"
          className="-rotate-90"
          role="img"
          aria-label={`${label}: ${Math.round(clamped)}%`}
        >
          <circle
            cx={28}
            cy={28}
            r={radius}
            fill="none"
            strokeWidth={7}
            className="stroke-surface-tint"
          />
          <circle
            cx={28}
            cy={28}
            r={radius}
            fill="none"
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="stroke-accent transition-all duration-200"
          />
        </svg>
      </div>
      {children}
    </div>
  );
}
