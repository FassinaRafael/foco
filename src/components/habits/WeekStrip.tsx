import { Check } from "lucide-react";

export type WeekDayStatus = "done" | "today" | "missed" | "future";

export interface WeekStripDay {
  key: string;
  shortLabel: string;
  ariaLabel: string;
  status: WeekDayStatus;
}

export interface WeekStripProps {
  days: ReadonlyArray<WeekStripDay>;
}

const CIRCLE_STATUS_CLASSES: Record<WeekDayStatus, string> = {
  done: "bg-positive text-white",
  today: "border-2 border-accent bg-transparent",
  missed: "bg-surface-tint",
  future: "bg-surface-tint",
};

export function WeekStrip({ days }: WeekStripProps) {
  return (
    <section
      aria-label="Progresso da semana"
      className="bg-surface rounded-section px-3.5 py-3 shadow-hairline"
    >
      <div className="grid grid-cols-7 gap-2 justify-items-center">
        {days.map((day) => (
          <div key={day.key} className="flex flex-col items-center gap-1.5">
            <span
              aria-hidden="true"
              className={[
                "text-caption",
                day.status === "today"
                  ? "font-semibold text-accent-text"
                  : "font-medium text-secondary",
              ].join(" ")}
            >
              {day.shortLabel}
            </span>
            <span
              role="img"
              aria-label={day.ariaLabel}
              className={[
                "size-8.5 rounded-full flex items-center justify-center",
                CIRCLE_STATUS_CLASSES[day.status],
              ].join(" ")}
            >
              {day.status === "done" && <Check size={15} strokeWidth={2.5} aria-hidden="true" />}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
