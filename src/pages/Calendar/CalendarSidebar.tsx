import { useMemo, useState } from "react";
import {
  DayEventList,
  type DayEventListItem,
  type DayMilestoneItem,
} from "../../components/calendar/DayEventList";
import { MiniMonth } from "../../components/calendar/MiniMonth";
import type { CalendarEvent, Habit, HabitLog, ISODate, Project, Task } from "../../data/types";
import { eventsByDay, monthGrid, shiftPeriod, weekDays } from "../../domain/calendar";
import { monthMarks } from "../../domain/dashboard";
import { formatCalendarMonthTitle } from "../formatters";

export interface CalendarSidebarProps {
  focusedDay: ISODate;
  today: ISODate;
  dayTitle: string;
  dayEvents: ReadonlyArray<DayEventListItem>;
  dayMilestones: ReadonlyArray<DayMilestoneItem>;
  allEvents: ReadonlyArray<CalendarEvent>;
  milestoneDays: ReadonlySet<ISODate>;
  tasks: readonly Task[];
  habits: readonly Habit[];
  habitLogs: readonly HabitLog[];
  projects: readonly Project[];
  onSelectDay: (date: ISODate) => void;
  onSelectEvent: (id: string) => void;
}

/** Desktop left sidebar: shared MiniMonth and focused day's event summary. */
export function CalendarSidebar({
  focusedDay,
  today,
  dayTitle,
  dayEvents,
  dayMilestones,
  allEvents,
  milestoneDays,
  tasks,
  habits,
  habitLogs,
  projects,
  onSelectDay,
  onSelectEvent,
}: CalendarSidebarProps) {
  const [monthCursor, setMonthCursor] = useState<ISODate>(focusedDay);
  const [prevFocusedMonth, setPrevFocusedMonth] = useState(() => focusedDay.slice(0, 7));

  const focusedMonth = focusedDay.slice(0, 7);
  if (focusedMonth !== prevFocusedMonth) {
    setPrevFocusedMonth(focusedMonth);
    setMonthCursor(focusedDay);
  }

  const weeks = useMemo(() => monthGrid(monthCursor), [monthCursor]);
  const gridDays = useMemo(() => weeks.flat().map((cell) => cell.date), [weeks]);
  const eventDays = useMemo(() => {
    const map = eventsByDay(allEvents, gridDays);
    return new Set(
      Array.from(map.entries())
        .filter(([, list]) => list.length > 0)
        .map(([day]) => day),
    );
  }, [allEvents, gridDays]);

  // On-track days in positive, by the same rule as the Painel's month.
  const onTrackDays = useMemo(
    () => monthMarks(tasks, habits, habitLogs, projects, monthCursor, today).onTrackDays,
    [tasks, habits, habitLogs, projects, monthCursor, today],
  );

  const focusedWeekDays = useMemo(() => new Set(weekDays(focusedDay)), [focusedDay]);
  const monthTitle = formatCalendarMonthTitle(monthCursor);

  return (
    <aside
      aria-label="Navegação do calendário"
      className="hidden lg:flex w-calendar-sidebar shrink-0 flex-col gap-4 bg-surface-tint rounded-section p-card self-start sticky top-4"
    >
      <MiniMonth
        monthMain={monthTitle.main}
        monthYear={monthTitle.year}
        weeks={weeks}
        focusedDay={focusedDay}
        today={today}
        focusedWeekDays={focusedWeekDays}
        eventDays={eventDays}
        milestoneDays={milestoneDays}
        positiveDays={onTrackDays}
        onSelectDay={onSelectDay}
        onPrevMonth={() => setMonthCursor((current) => shiftPeriod(current, "month", -1))}
        onNextMonth={() => setMonthCursor((current) => shiftPeriod(current, "month", 1))}
      />
      <div className="border-t border-border-subtle pt-4">
        <DayEventList
          title={dayTitle}
          events={dayEvents}
          milestones={dayMilestones}
          onSelectEvent={onSelectEvent}
        />
      </div>
    </aside>
  );
}
