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

const STATUS_CLASSES: Record<WeekDayStatus, string> = {
  done: "bg-accent text-white",
  today: "border-2 border-accent text-accent-pressed",
  missed: "bg-surface-tint text-secondary",
  future: "bg-surface-tint text-secondary",
};

export function WeekStrip({ days }: WeekStripProps) {
  return (
    <section aria-label="Progresso da semana" className="bg-surface rounded-card p-card">
      <div className="grid grid-cols-7 gap-2 justify-items-center">
        {days.map((day) => (
          <span
            key={day.key}
            aria-label={day.ariaLabel}
            className={[
              "size-9 rounded-full flex items-center justify-center text-label",
              STATUS_CLASSES[day.status],
            ].join(" ")}
          >
            {day.shortLabel}
          </span>
        ))}
      </div>
    </section>
  );
}
