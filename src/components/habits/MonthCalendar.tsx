import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useState } from "react";

/** Same states as `HabitDayStatus` in domain/habits (components do not import domain types). */
export type MonthCalendarDayStatus = "done" | "future" | "off" | "missed" | "open" | "moved";

export interface MonthCalendarDay {
  day: number;
  /** Local date key, passed back to `onToggleDay`. */
  date: string;
  status: MonthCalendarDayStatus;
  isToday: boolean;
  /** "12 de dezembro", used in the button and screen-reader labels. */
  label: string;
}

export interface MonthCalendarProps {
  monthLabel: string;
  leadingEmptyDays: number;
  days: ReadonlyArray<MonthCalendarDay>;
  /** Makes every day up to today a toggle (mark / unmark that day). */
  onToggleDay?: (date: string, done: boolean) => void;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
}

const WEEKDAY_HEADERS = ["S", "T", "Q", "Q", "S", "S", "D"];

const STATUS_CLASSES: Record<MonthCalendarDayStatus, string> = {
  done: "bg-accent text-white",
  missed: "bg-surface-tint text-secondary",
  off: "text-secondary opacity-40",
  open: "text-primary",
  future: "text-secondary",
  moved: "border border-dashed border-secondary text-secondary",
};

const STATUS_TEXT: Record<MonthCalendarDayStatus, string> = {
  done: "feito",
  missed: "não feito",
  off: "fora da agenda",
  open: "pendente",
  future: "futuro",
  moved: "movido para outro dia",
};

const NAV_BUTTON =
  "size-touch rounded-button text-primary hover:bg-surface-tint inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-default disabled:hover:bg-transparent";

export function MonthCalendar({
  monthLabel,
  leadingEmptyDays,
  days,
  onToggleDay,
  onPrevMonth,
  onNextMonth,
  prevDisabled,
  nextDisabled,
}: MonthCalendarProps) {
  const headingId = useId();
  const hasNav = Boolean(onPrevMonth ?? onNextMonth);
  // The next month comes in from the side of its arrow; a day just marked pops like a checkbox.
  const [slide, setSlide] = useState("");
  const [justMarked, setJustMarked] = useState<string | null>(null);

  return (
    <section
      aria-labelledby={headingId}
      className="bg-surface rounded-section p-card shadow-hairline flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2 min-h-touch">
        <h2 id={headingId} className="text-heading text-primary" aria-live="polite">
          {monthLabel}
        </h2>
        {hasNav && (
          <div className="flex items-center -mr-2">
            <button
              type="button"
              onClick={() => {
                setSlide("animate-slide-from-left");
                onPrevMonth?.();
              }}
              disabled={prevDisabled}
              aria-label="Mês anterior"
              className={NAV_BUTTON}
            >
              <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSlide("animate-slide-from-right");
                onNextMonth?.();
              }}
              disabled={nextDisabled}
              aria-label="Próximo mês"
              className={NAV_BUTTON}
            >
              <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-7 text-center" aria-hidden="true">
        {WEEKDAY_HEADERS.map((letter, idx) => (
          <span key={`${letter}-${idx}`} className="text-caption text-secondary">
            {letter}
          </span>
        ))}
      </div>

      <div
        key={monthLabel}
        data-month-days
        className={`grid grid-cols-7 gap-y-1 justify-items-center ${slide}`}
      >
        {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
          <span key={`empty-${idx}`} className="size-touch" aria-hidden="true" />
        ))}
        {days.map((item) => {
          const done = item.status === "done";
          const circle = (
            <span
              // A new element when the day flips, so the pop plays again on every mark.
              key={done ? "done" : "not-done"}
              className={[
                "size-9 rounded-full flex items-center justify-center text-label transition-colors",
                STATUS_CLASSES[item.status],
                done && justMarked === item.date ? "moment-pop" : "",
                item.isToday && !done
                  ? "border-2 border-accent text-accent-text font-semibold"
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span aria-hidden="true">{item.day}</span>
            </span>
          );

          if (onToggleDay && item.status !== "future" && item.status !== "moved") {
            return (
              <button
                key={item.day}
                type="button"
                aria-pressed={done}
                aria-label={`${item.label}${item.isToday ? " (hoje)" : ""}: ${STATUS_TEXT[item.status]}`}
                onClick={() => {
                  setJustMarked(done ? null : item.date);
                  onToggleDay(item.date, !done);
                }}
                className="size-touch flex items-center justify-center rounded-full cursor-pointer active:scale-95 transition-transform"
              >
                {circle}
              </button>
            );
          }

          return (
            <span key={item.day} className="size-touch flex items-center justify-center">
              {circle}
              <span className="sr-only">
                {`${item.label}${item.isToday ? " (hoje)" : ""}: ${STATUS_TEXT[item.status]}`}
              </span>
            </span>
          );
        })}
      </div>

      {onToggleDay && (
        <p className="text-caption text-secondary">Toque num dia para marcar ou desmarcar.</p>
      )}
    </section>
  );
}
