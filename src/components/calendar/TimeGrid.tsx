import { useEffect, useRef, type MouseEvent } from "react";
import { DAY_MINUTES, type DayBlock } from "../../domain/calendar";
import {
  AllDayChip,
  TaskBlock,
  type TaskActions,
  type TimeGridAllDayItem,
  type TimeGridTaskItem,
} from "./CalendarTaskItems";
import { CalendarNowLine } from "./CalendarNowLine";
import { EventBlock } from "./EventBlock";

export type { TimeGridAllDayItem, TimeGridTaskItem } from "./CalendarTaskItems";

export interface TimeGridDay {
  date: string;
  weekdayShort: string;
  weekdayLetter: string;
  dayNumber: string;
  fullAriaLabel: string;
  ariaLabel: string;
  isToday: boolean;
  hasMilestone?: boolean;
  blocks: ReadonlyArray<{ block: DayBlock; timeLabel: string }>;
  /** Tasks with a time, laid out with the events. */
  tasks?: ReadonlyArray<TimeGridTaskItem>;
  /** Deadlines and tasks without a time, shown in the "Dia todo" row. */
  allDay?: ReadonlyArray<TimeGridAllDayItem>;
}

export interface TimeGridProps {
  days: ReadonlyArray<TimeGridDay>;
  timezoneLabel: string;
  nowLine: { dayIndex: number; minute: number; timeLabel: string } | null;
  initialScrollMinute: number;
  scrollKey: string;
  onBlockClick: (id: string) => void;
  onSlotClick: (date: string, minute: number) => void;
  onDayHeaderClick?: (date: string) => void;
  onTaskOpen?: TaskActions["onTaskOpen"];
  onTaskToggle?: TaskActions["onTaskToggle"];
  onDeadlineOpen?: TaskActions["onDeadlineOpen"];
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const STEP_MINUTES = 15;
/** The Week view shows this many items per day in "Dia todo", then "+N". */
const WEEK_ALL_DAY_ITEMS = 2;
const noop = () => {};

function formatHourTick(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

/** Scrollable 24-hour grid supporting 1 (Day) or 7 (Week) day columns with sticky header. */
export function TimeGrid({
  days,
  timezoneLabel,
  nowLine,
  initialScrollMinute,
  scrollKey,
  onBlockClick,
  onSlotClick,
  onDayHeaderClick,
  onTaskOpen = noop,
  onTaskToggle = noop,
  onDeadlineOpen = noop,
}: TimeGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridBodyRef = useRef<HTMLDivElement>(null);
  const isWeek = days.length > 1;
  const hasAllDay = days.some((day) => (day.allDay?.length ?? 0) > 0);
  const taskActions: TaskActions = { onTaskOpen, onTaskToggle, onDeadlineOpen };
  // The minute changes every minute on today ("now - 1 h") and when an earlier event appears,
  // but the grid only scrolls by itself once per view and period (`scrollKey`).
  const scrolledKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (scrolledKeyRef.current === scrollKey) return;
    const scroller = scrollRef.current;
    const body = gridBodyRef.current;
    if (!scroller || !body) return;
    const height = body.getBoundingClientRect().height;
    if (height <= 0) return;
    scroller.scrollTop = Math.max(0, (initialScrollMinute / DAY_MINUTES) * height);
    scrolledKeyRef.current = scrollKey;
  }, [scrollKey, initialScrollMinute]);

  function handleColumnClick(event: MouseEvent<HTMLElement>, date: string) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratio = (event.clientY - rect.top) / rect.height;
    const snapped = Math.floor((ratio * DAY_MINUTES) / STEP_MINUTES) * STEP_MINUTES;
    const minute = Math.min(DAY_MINUTES - STEP_MINUTES, Math.max(0, snapped));
    onSlotClick(date, minute);
  }

  return (
    <div
      ref={scrollRef}
      className="flex-1 min-h-60 overflow-y-auto overscroll-contain rounded-section border border-border-subtle bg-bg shadow-hairline"
    >
      <div className="sticky top-0 z-30 bg-surface-glass backdrop-blur-md border-b border-border-subtle">
        <div className="flex items-center">
          <div className="w-time-gutter shrink-0 py-2 pr-2 flex items-center justify-end">
            <span className="text-caption text-secondary tabular-nums">{timezoneLabel}</span>
          </div>
          {isWeek ? (
            <div className="flex-1 grid grid-cols-7">
              {days.map((day) => (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => onDayHeaderClick?.(day.date)}
                  aria-label={day.fullAriaLabel}
                  className="min-h-touch px-0.5 py-1.5 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 border-l first:border-l-0 border-border-subtle hover:bg-surface-tint/70 transition-colors cursor-pointer"
                >
                  <span
                    className={[
                      "text-caption sm:hidden",
                      day.isToday ? "text-accent-text font-semibold" : "text-secondary",
                    ].join(" ")}
                  >
                    {day.weekdayLetter}
                  </span>
                  <span
                    className={[
                      "text-label hidden sm:inline",
                      day.isToday ? "text-accent-text font-semibold" : "text-secondary",
                    ].join(" ")}
                  >
                    {day.weekdayShort}
                  </span>
                  <span
                    className={[
                      "text-caption sm:text-label tabular-nums px-1.5 py-0.5 leading-none",
                      day.isToday ? "text-accent-text font-semibold" : "text-secondary",
                    ].join(" ")}
                  >
                    {day.dayNumber}
                  </span>
                  {day.hasMilestone && (
                    <span
                      className="size-1.25 rounded-full bg-milestone shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex-1 px-3 py-2 flex items-center justify-between min-h-touch">
              <span className="text-label text-secondary">{days[0]?.fullAriaLabel}</span>
              {nowLine && (
                <span className="text-caption text-accent-text font-semibold tabular-nums">
                  Agora · {nowLine.timeLabel}
                </span>
              )}
            </div>
          )}
        </div>
        {hasAllDay && (
          <div className="flex border-t border-border-subtle">
            <div className="w-time-gutter shrink-0 py-1.5 pr-2 flex items-start justify-end">
              <span className="text-caption text-secondary leading-6">Dia todo</span>
            </div>
            <div
              className={["flex-1 grid min-w-0", isWeek ? "grid-cols-7" : "grid-cols-1"].join(" ")}
            >
              {days.map((day) => {
                const items = day.allDay ?? [];
                const shown = isWeek ? items.slice(0, WEEK_ALL_DAY_ITEMS) : items;
                const hidden = items.length - shown.length;
                return (
                  <ul
                    key={day.date}
                    aria-label={`Dia todo, ${day.fullAriaLabel}`}
                    className={[
                      "min-w-0 p-1 flex gap-1 border-l first:border-l-0 border-border-subtle",
                      isWeek ? "flex-col" : "flex-wrap max-h-24 overflow-y-auto",
                    ].join(" ")}
                  >
                    {shown.map((item) => (
                      <li
                        key={item.kind === "deadline" ? `p-${item.projectId}` : `t-${item.taskId}`}
                        className="min-w-0 flex"
                      >
                        <AllDayChip
                          item={item}
                          dayAriaLabel={day.fullAriaLabel}
                          isDayView={!isWeek}
                          {...taskActions}
                        />
                      </li>
                    ))}
                    {hidden > 0 && (
                      <li className="flex">
                        <button
                          type="button"
                          onClick={() => onDayHeaderClick?.(day.date)}
                          aria-label={`Mais ${hidden} no dia todo de ${day.fullAriaLabel}`}
                          className="relative min-h-6 px-1.5 rounded-tag text-caption font-medium text-secondary hover:bg-surface-tint cursor-pointer before:content-[''] before:absolute before:-inset-y-2.5 before:inset-x-0"
                        >
                          +{hidden}
                        </button>
                      </li>
                    )}
                  </ul>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div
        ref={gridBodyRef}
        className="relative flex h-[calc(var(--spacing-hour)*24)] md:h-[calc(var(--spacing-hour-lg)*24)]"
      >
        <div
          aria-hidden="true"
          className="w-time-gutter shrink-0 relative bg-surface border-r border-border-subtle select-none"
        >
          {HOURS.map((hour) => (
            <span
              key={hour}
              className={[
                "absolute right-2 text-caption text-secondary tabular-nums leading-none",
                hour === 0 ? "top-1" : "-translate-y-1/2",
              ].join(" ")}
              style={hour === 0 ? undefined : { top: `${(hour / 24) * 100}%` }}
            >
              {formatHourTick(hour)}
            </span>
          ))}
        </div>

        <div className={["relative flex-1 grid", isWeek ? "grid-cols-7" : "grid-cols-1"].join(" ")}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {HOURS.slice(1).map((hour) => (
              <div
                key={hour}
                className="absolute inset-x-0 border-t border-border-subtle"
                style={{ top: `${(hour / 24) * 100}%` }}
              />
            ))}
          </div>

          {days.map((day) => (
            <section
              key={day.date}
              aria-label={day.ariaLabel}
              onClick={(event) => handleColumnClick(event, day.date)}
              className={[
                "relative h-full border-l first:border-l-0 border-border-subtle",
                day.isToday ? "bg-surface" : "bg-bg",
              ].join(" ")}
            >
              {day.blocks.map(({ block, timeLabel }) => (
                <EventBlock
                  key={block.id}
                  block={block}
                  timeLabel={timeLabel}
                  dayAriaLabel={day.fullAriaLabel}
                  compact={isWeek}
                  isDayView={!isWeek}
                  onClick={onBlockClick}
                />
              ))}
              {day.tasks?.map((item) => (
                <TaskBlock
                  key={`task-${item.taskId}`}
                  item={item}
                  dayAriaLabel={day.fullAriaLabel}
                  isDayView={!isWeek}
                  onTaskOpen={onTaskOpen}
                  onTaskToggle={onTaskToggle}
                />
              ))}
            </section>
          ))}
        </div>

        {nowLine && (
          <CalendarNowLine
            minute={nowLine.minute}
            timeLabel={nowLine.timeLabel}
            dayIndex={nowLine.dayIndex}
            dayCount={days.length}
          />
        )}
      </div>
    </div>
  );
}
