import { useEffect, useRef, type MouseEvent } from "react";
import { DAY_MINUTES, type DayBlock } from "../../domain/calendar";
import {
  AllDayChip,
  TaskBlock,
  type TaskActions,
  type TimeGridAllDayItem,
  type TimeGridTaskItem,
} from "./CalendarTaskItems";
import { CalendarNowLabel, CalendarNowLine } from "./CalendarNowLine";
import { EventBlock } from "./EventBlock";
import type { HabitMarkState } from "./habitMarkText";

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
  /** `habit`: the block is reserved for a habit, done or not on this day. */
  blocks: ReadonlyArray<{ block: DayBlock; timeLabel: string; habit?: HabitMarkState }>;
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
  /** Week view on a phone: the day that comes into view first when it scrolls sideways. */
  initialDayIndex?: number;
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
/**
 * Week view width: seven days of at least a third of the grid (capped at 120px), so a phone
 * shows about three readable days and scrolls sideways; a wide screen shows all seven.
 */
const WEEK_DAY_SPACE = "(100cqw - var(--spacing-time-gutter))";
const WEEK_WIDTH = `calc(var(--spacing-time-gutter) + 7 * max(${WEEK_DAY_SPACE} / 7, min(${WEEK_DAY_SPACE} / 3, 7.5rem)))`;
/** Room left above the first hour shown, so its label clears the sticky header. */
const SCROLL_TOP_GAP_PX = 12;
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
  initialDayIndex = 0,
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
  const columnsRef = useRef<HTMLDivElement>(null);
  const isWeek = days.length > 1;
  const hasAllDay = days.some((day) => (day.allDay?.length ?? 0) > 0);
  const taskActions: TaskActions = {
    onTaskOpen,
    onTaskToggle,
    onDeadlineOpen,
    onEventOpen: onBlockClick,
  };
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
    // Start on a whole hour, a little below the sticky header, so its label reads in full.
    const hourMinute = Math.floor(initialScrollMinute / 60) * 60;
    scroller.scrollTop = Math.max(0, (hourMinute / DAY_MINUTES) * height - SCROLL_TOP_GAP_PX);
    // On a phone the Week view shows about three days and scrolls sideways: bring the chosen
    // day in, with the day before it for context. Wide screens show all seven and do not scroll.
    const columns = columnsRef.current;
    if (isWeek && columns) {
      const columnWidth = columns.getBoundingClientRect().width / days.length;
      scroller.scrollLeft = Math.max(0, initialDayIndex - 1) * columnWidth;
    }
    scrolledKeyRef.current = scrollKey;
  }, [scrollKey, initialScrollMinute, initialDayIndex, isWeek, days.length]);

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
      className={[
        "@container flex-1 min-h-60 overflow-auto overscroll-contain rounded-section border border-border-subtle bg-bg shadow-hairline",
        isWeek ? "snap-x snap-mandatory scroll-pl-time-gutter" : "",
      ].join(" ")}
    >
      <div className="relative min-w-full" style={isWeek ? { width: WEEK_WIDTH } : undefined}>
        <div className="sticky top-0 z-30 bg-surface-glass backdrop-blur-md border-b border-border-subtle">
          <div className="flex items-center">
            <div
              className={[
                "w-time-gutter shrink-0 self-stretch py-2 pr-2 flex items-center justify-end",
                isWeek ? "sticky left-0 z-10 bg-surface" : "",
              ].join(" ")}
            >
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
                    className="min-h-touch px-0.5 py-1.5 flex flex-row items-center justify-center gap-1 border-l first:border-l-0 border-border-subtle hover:bg-surface-tint/70 transition-colors cursor-pointer"
                  >
                    <span
                      className={[
                        "text-label",
                        day.isToday ? "text-accent-text font-semibold" : "text-secondary",
                      ].join(" ")}
                    >
                      {day.weekdayShort}
                    </span>
                    <span
                      className={[
                        "text-label tabular-nums leading-none",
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
              // On a phone the date is already in the title and the week strip right above.
              <div className="flex-1 px-3 py-2 flex items-center justify-between gap-2 min-h-9 lg:min-h-touch">
                <span className="text-label text-secondary truncate max-lg:sr-only">
                  {days[0]?.fullAriaLabel}
                </span>
                {nowLine && (
                  <span className="ml-auto text-caption text-accent-text font-semibold tabular-nums">
                    Agora · {nowLine.timeLabel}
                  </span>
                )}
              </div>
            )}
          </div>
          {hasAllDay && (
            <div className="flex border-t border-border-subtle">
              <div
                className={[
                  "w-time-gutter shrink-0 py-1.5 pr-1.5 flex items-start justify-end",
                  isWeek ? "sticky left-0 z-10 bg-surface" : "",
                ].join(" ")}
              >
                <span className="text-caption text-secondary leading-6 whitespace-nowrap">
                  Dia todo
                </span>
              </div>
              <div
                className={["flex-1 grid min-w-0", isWeek ? "grid-cols-7" : "grid-cols-1"].join(
                  " ",
                )}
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
                          key={
                            item.kind === "event"
                              ? `e-${item.eventId}`
                              : item.kind === "deadline"
                                ? `p-${item.projectId}`
                                : `t-${item.taskId}`
                          }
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
            className={[
              "w-time-gutter shrink-0 relative bg-surface border-r border-border-subtle select-none",
              isWeek ? "sticky left-0 z-25" : "",
            ].join(" ")}
          >
            {HOURS.map((hour) => (
              <span
                key={hour}
                aria-hidden="true"
                className={[
                  "absolute right-2 text-caption text-secondary tabular-nums leading-none",
                  hour === 0 ? "top-1" : "-translate-y-1/2",
                ].join(" ")}
                style={hour === 0 ? undefined : { top: `${(hour / 24) * 100}%` }}
              >
                {formatHourTick(hour)}
              </span>
            ))}
            {nowLine && <CalendarNowLabel minute={nowLine.minute} timeLabel={nowLine.timeLabel} />}
          </div>

          <div
            ref={columnsRef}
            className={["relative flex-1 grid", isWeek ? "grid-cols-7" : "grid-cols-1"].join(" ")}
          >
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
                  "relative h-full border-l first:border-l-0 border-border-subtle snap-start",
                  day.isToday ? "bg-surface" : "bg-bg",
                ].join(" ")}
              >
                {day.blocks.map(({ block, timeLabel, habit }) => (
                  <EventBlock
                    key={block.id}
                    block={block}
                    timeLabel={timeLabel}
                    dayAriaLabel={day.fullAriaLabel}
                    compact={isWeek}
                    isDayView={!isWeek}
                    habit={habit}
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

            {nowLine && (
              <CalendarNowLine
                minute={nowLine.minute}
                dayIndex={nowLine.dayIndex}
                dayCount={days.length}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
