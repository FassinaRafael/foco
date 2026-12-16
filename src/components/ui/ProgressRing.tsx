import type { ReactNode } from "react";

export interface ProgressRingSegments {
  done: number;
  total: number;
}

export interface ProgressRingProps {
  value: number;
  segments?: ProgressRingSegments;
  size?: number;
  label?: string;
  children?: ReactNode;
  className?: string;
}

export function ProgressRing({
  value,
  segments,
  size = 56,
  label = "Progresso",
  children,
  className,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const useSegments = segments && segments.total > 0 && segments.total <= 20;
  // Indigo while in progress; emerald only once everything is done (DESIGN.md: positive).
  const complete = useSegments ? segments.done >= segments.total : clamped >= 100;
  const doneStroke = complete ? "stroke-positive" : "stroke-accent";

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
          {useSegments ? (
            (() => {
              const slotLength = circumference / segments.total;
              const gap = segments.total === 1 ? 0 : Math.min(3, slotLength * 0.35);
              const arcLength = Math.max(1, slotLength - gap);

              return Array.from({ length: segments.total }).map((_, index) => {
                const segmentColor =
                  index < segments.done
                    ? doneStroke
                    : index === segments.done
                      ? "stroke-accent-tint"
                      : "stroke-track";

                return (
                  <circle
                    key={index}
                    cx={28}
                    cy={28}
                    r={radius}
                    fill="none"
                    strokeWidth={7}
                    strokeLinecap="butt"
                    strokeDasharray={`${arcLength} ${circumference - arcLength}`}
                    strokeDashoffset={-(index * slotLength + gap / 2)}
                    className={[
                      segmentColor,
                      "motion-safe:transition-colors motion-safe:duration-250 ease-out",
                    ].join(" ")}
                  />
                );
              });
            })()
          ) : (
            <>
              <circle
                cx={28}
                cy={28}
                r={radius}
                fill="none"
                strokeWidth={7}
                className="stroke-track"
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
                className={[
                  doneStroke,
                  "motion-safe:transition-[stroke-dashoffset,stroke] motion-safe:duration-250 ease-out",
                ].join(" ")}
              />
            </>
          )}
        </svg>
      </div>
      {children}
    </div>
  );
}
