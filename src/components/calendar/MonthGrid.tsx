import type { MonthGridDay } from "../../domain/calendar";

export interface MonthGridEventItem {
  id: string;
  title: string;
  startTime: string;
  past: boolean;
}

export interface MonthGridProps {
  weeks: ReadonlyArray<ReadonlyArray<MonthGridDay>>;
  focusedDay: string;
  today: string;
  eventsByDayMap: ReadonlyMap<string, ReadonlyArray<MonthGridEventItem>>;
  milestoneNamesByDay?: ReadonlyMap<string, ReadonlyArray<string>>;
  onSelectDay: (date: string) => void;
  onSelectEvent: (id: string) => void;
  /** Screen-reader label for a day cell, e.g. "Quarta, 16 de dezembro, 1 evento". */
  formatDayAriaLabel: (date: string, eventCount: number) => string;
}

const WEEKDAY_LETTERS = ["S", "T", "Q", "Q", "S", "S", "D"] as const;
const WEEKDAY_SHORT = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;
const MAX_DESKTOP_EVENTS = 2;
const MAX_MOBILE_DOTS = 3;

function dayNumberOf(dateKey: string): string {
  return String(Number(dateKey.slice(8, 10)));
}

/** Month view grid: event lines on desktop and compact dots on mobile. */
export function MonthGrid({
  weeks,
  focusedDay,
  today,
  eventsByDayMap,
  milestoneNamesByDay,
  onSelectDay,
  onSelectEvent,
  formatDayAriaLabel,
}: MonthGridProps) {
  return (
    <div className="bg-surface rounded-section border border-border-subtle shadow-hairline overflow-hidden">
      <div className="grid grid-cols-7 border-b border-border-subtle bg-surface-tint/60">
        {WEEKDAY_LETTERS.map((letter, index) => (
          <div
            key={index}
            className="py-2 text-center text-caption font-semibold text-secondary"
            aria-hidden="true"
          >
            <span className="sm:hidden">{letter}</span>
            <span className="hidden sm:inline">{WEEKDAY_SHORT[index]}</span>
          </div>
        ))}
      </div>

      <div role="grid" aria-label="Calendário do mês" className="flex flex-col">
        {weeks.map((week, weekIndex) => (
          <div
            key={week[0]?.date ?? weekIndex}
            role="row"
            className="grid grid-cols-7 border-b last:border-b-0 border-border-subtle"
          >
            {week.map((cell) => {
              const dayEvents = eventsByDayMap.get(cell.date) ?? [];
              const milestones = milestoneNamesByDay?.get(cell.date) ?? [];
              const isToday = cell.date === today;
              const isFocused = cell.date === focusedDay;
              const visibleDesktop = dayEvents.slice(0, MAX_DESKTOP_EVENTS);
              const overflowCount = Math.max(0, dayEvents.length - MAX_DESKTOP_EVENTS);
              const mobileDots = dayEvents.slice(0, MAX_MOBILE_DOTS);

              return (
                <div
                  key={cell.date}
                  role="gridcell"
                  className={[
                    "min-h-14 lg:min-h-28 p-1 lg:p-1.5 border-r last:border-r-0 border-border-subtle flex flex-col gap-1 transition-colors",
                    isFocused ? "bg-surface-tint/70 ring-1 ring-inset ring-border-subtle" : "",
                  ].join(" ")}
                >
                  <button
                    type="button"
                    onClick={() => onSelectDay(cell.date)}
                    aria-label={formatDayAriaLabel(cell.date, dayEvents.length)}
                    aria-pressed={isFocused}
                    className="min-h-touch lg:min-h-7 w-full flex flex-col lg:flex-row items-center lg:justify-between gap-1 rounded-tag px-1 hover:bg-surface-tint/70 transition-colors cursor-pointer"
                  >
                    <span
                      className={[
                        "size-6.5 rounded-pill inline-flex items-center justify-center text-caption tabular-nums",
                        isToday
                          ? "text-accent-text font-semibold"
                          : !cell.inMonth
                            ? "text-secondary/50"
                            : isFocused
                              ? "text-primary font-semibold"
                              : "text-primary",
                      ].join(" ")}
                    >
                      {dayNumberOf(cell.date)}
                    </span>

                    {milestones.length > 0 && (
                      <span
                        className="hidden lg:inline-flex items-center gap-1 rounded-tag bg-surface-tint px-1.5 py-0.5 text-caption font-semibold text-secondary"
                        title={milestones.join(", ")}
                      >
                        <span className="size-1.25 rounded-full bg-milestone" aria-hidden="true" />
                        <span>Prazo</span>
                      </span>
                    )}

                    <span
                      className="lg:hidden flex items-center justify-center gap-0.5 h-1.5"
                      aria-hidden="true"
                    >
                      {mobileDots.map((event) => (
                        <span
                          key={event.id}
                          className={[
                            "size-1.25 rounded-full",
                            event.past ? "bg-control-off" : "bg-accent",
                          ].join(" ")}
                        />
                      ))}
                      {milestones.length > 0 && (
                        <span className="size-1.25 rounded-full bg-milestone" />
                      )}
                    </span>
                  </button>

                  <div className="hidden lg:flex flex-col gap-0.5 min-w-0">
                    {visibleDesktop.map((event) => (
                      <button
                        key={event.id}
                        type="button"
                        onClick={() => onSelectEvent(event.id)}
                        className={[
                          "w-full rounded-tag px-1.5 py-0.5 text-left text-caption truncate cursor-pointer transition-opacity hover:opacity-85",
                          event.past
                            ? "bg-surface-dim text-secondary line-through"
                            : "bg-accent-tint text-accent-text",
                        ].join(" ")}
                      >
                        <span className="tabular-nums font-medium">{event.startTime}</span>{" "}
                        <span>{event.title}</span>
                      </button>
                    ))}
                    {overflowCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onSelectDay(cell.date)}
                        className="px-1 text-left text-caption text-secondary hover:text-primary cursor-pointer"
                      >
                        +{overflowCount}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
