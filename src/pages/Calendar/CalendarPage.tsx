import { format, parseISO } from "date-fns";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useFocusLauncher } from "../../app/focusLauncherContext";
import { useToast } from "../../app/toastContext";
import { CalendarHeader } from "../../components/calendar/CalendarHeader";
import { DayEventList } from "../../components/calendar/DayEventList";
import { EventDetails } from "../../components/calendar/EventDetails";
import { MonthGrid, type MonthGridEventItem } from "../../components/calendar/MonthGrid";
import { QuickBlockSheet } from "../../components/calendar/QuickBlockSheet";
import {
  TimeGrid,
  type TimeGridAllDayItem,
  type TimeGridDay,
  type TimeGridTaskItem,
} from "../../components/calendar/TimeGrid";
import {
  WeekDayAgenda,
  type WeekAgendaAllDayItem,
  type WeekAgendaSection,
} from "../../components/calendar/WeekDayAgenda";
import { WeekDayStrip } from "../../components/calendar/WeekDayStrip";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { Dialog } from "../../components/ui/Dialog";
import { useEvents, useProjects, useTasks } from "../../data/hooks/useCollections";
import { createEvent } from "../../data/repositories/eventsRepo";
import type { CalendarEvent, ISODate } from "../../data/types";
import {
  timedEventFields,
  type EventTiming,
  busySlots,
  newBlockSelection,
  slotSelection,
  type MinuteRange,
} from "../../domain/blocks";
import {
  eventInterval,
  eventsByDay,
  eventsInRange,
  initialScrollMinute,
  isDayVisible,
  layoutDayEvents,
  monthGrid,
  nowLinePosition,
  shiftPeriod,
  visibleDays,
  weekDays,
  type CalendarView,
} from "../../domain/calendar";
import { formatBlockLabel, formatMinuteOfDay } from "../../domain/blocks";
import { buildDayAgenda } from "../../domain/dayAgenda";
import { layoutDayWithTasks, untimedTasksOn } from "../../domain/calendarTasks";
import { eventsOnDay, findOccurrence, isAllDay, seriesIdOf } from "../../domain/events";
import { toDateKey } from "../../lib/dates";
import { useMediaQuery } from "../../lib/useMediaQuery";
import { useNow } from "../../lib/useNow";
import {
  formatCalendarDayColumn,
  formatEventCount,
  formatCalendarDayTitle,
  formatCalendarMonthTitle,
  formatEventTime,
  formatRemaining,
  formatTimezoneOffset,
  formatWeekdayDate,
} from "../formatters";
import { useTaskToggleWithUndo } from "../useTaskToggleWithUndo";
import { CalendarSidebar } from "./CalendarSidebar";
import { formatCalendarViewParam, parseCalendarDate, parseCalendarView } from "./calendarUrl";
import {
  buildEventDetailsModel,
  buildMilestonesByDay,
  type ProjectMilestone,
} from "./calendarViewModel";
import { selectedEventActions } from "./selectedEventActions";
import { HabitMoveSheet } from "../HabitMove/HabitMoveSheet";
import { canMoveHabitDayFrom } from "../../domain/habitMoves";
import {
  habitMarkOf,
  habitStateOf,
  HABIT_BLOCKED_LABELS,
  toggleEventHabit,
  useEventHabitData,
} from "./useEventHabits";

interface QuickSheetState {
  day: ISODate;
  block: MinuteRange;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function formatMonthDayAriaLabel(date: string, eventCount: number): string {
  return `${formatCalendarDayColumn(date).fullAriaLabel}, ${formatEventCount(eventCount)}`;
}

export function CalendarPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const { startFocus, sheetOpen: focusSheetOpen } = useFocusLauncher();
  const now = useNow();
  const today = toDateKey(now);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const events = useEvents();
  const projects = useProjects();
  const tasks = useTasks();
  const toggleTask = useTaskToggleWithUndo(tasks);
  const habitData = useEventHabitData();

  const focusedDay = parseCalendarDate(searchParams.get("data"), today);
  // On a phone the Week view is the day's list (with the day strip above it), so there is no
  // separate Day view: a link to it opens the Week view on that day.
  const requestedView = parseCalendarView(searchParams.get("vista"), "week");
  const view: CalendarView = !isDesktop && requestedView === "day" ? "week" : requestedView;

  // Changing the day on the phone's week list: the new day comes in from its side.
  const [previousDay, setPreviousDay] = useState(focusedDay);
  const [dayEnterFrom, setDayEnterFrom] = useState<"left" | "right" | undefined>(undefined);
  if (focusedDay !== previousDay) {
    setPreviousDay(focusedDay);
    setDayEnterFrom(focusedDay > previousDay ? "right" : "left");
  }

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  // "Mover para outro dia" from an event: the habit and the day it moves.
  const [habitMove, setHabitMove] = useState<{ habitId: string; from: ISODate } | null>(null);
  const [quickSheet, setQuickSheet] = useState<QuickSheetState | null>(null);
  const detailsHeadingRef = useRef<HTMLHeadingElement>(null);
  const savingRef = useRef(false);

  function updateLocation(nextDay: ISODate, nextView: CalendarView = view) {
    setSearchParams(
      {
        data: nextDay,
        vista: formatCalendarViewParam(nextView),
      },
      { replace: true },
    );
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      // A control already used the key (e.g. ← → between Dia · Semana · Mês).
      if (event.defaultPrevented) return;
      if (selectedEventId !== null || quickSheet !== null || focusSheetOpen) return;
      if (isEditableElement(event.target)) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setSearchParams(
          {
            data: shiftPeriod(focusedDay, view, -1),
            vista: formatCalendarViewParam(view),
          },
          { replace: true },
        );
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setSearchParams(
          {
            data: shiftPeriod(focusedDay, view, 1),
            vista: formatCalendarViewParam(view),
          },
          { replace: true },
        );
      } else if (event.key === "t" || event.key === "T") {
        event.preventDefault();
        setSearchParams(
          {
            data: today,
            vista: formatCalendarViewParam(view),
          },
          { replace: true },
        );
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [focusedDay, view, today, selectedEventId, quickSheet, focusSheetOpen, setSearchParams]);

  const milestonesByDay = useMemo(
    () => (projects ? buildMilestonesByDay(projects) : new Map<ISODate, ProjectMilestone[]>()),
    [projects],
  );
  const milestoneDays = useMemo(() => new Set(milestonesByDay.keys()), [milestonesByDay]);
  const milestoneNamesByDay = useMemo(
    () =>
      new Map(
        Array.from(milestonesByDay.entries()).map(([day, list]) => [
          day,
          list.map((item) => item.name),
        ]),
      ),
    [milestonesByDay],
  );

  const periodDays = useMemo(() => visibleDays(focusedDay, view), [focusedDay, view]);
  const weekDayList = useMemo(() => weekDays(focusedDay), [focusedDay]);
  const monthWeeks = useMemo(() => monthGrid(focusedDay), [focusedDay]);

  const periodEventsMap = useMemo(() => {
    const raw = events ? eventsByDay(events, periodDays) : new Map<ISODate, CalendarEvent[]>();
    const nowMs = now.getTime();
    return new Map<ISODate, MonthGridEventItem[]>(
      Array.from(raw.entries()).map(([day, list]) => [
        day,
        list.map((event) => ({
          id: event.id,
          title: event.title,
          startTime: event.allDay ? "Dia todo" : format(parseISO(event.start), "HH:mm"),
          past: eventInterval(event).endMs <= nowMs,
        })),
      ]),
    );
  }, [events, periodDays, now]);
  const weekEventsMap = useMemo(
    () => (events ? eventsByDay(events, weekDayList) : new Map<ISODate, CalendarEvent[]>()),
    [events, weekDayList],
  );

  if (!events || !projects || !tasks || !habitData) return null;

  const title =
    view === "month" ? formatCalendarMonthTitle(focusedDay) : formatCalendarDayTitle(focusedDay);
  const todayDisabled = isDayVisible(today, focusedDay, view);
  const timezoneLabel = formatTimezoneOffset(now);

  const gridTaskActions = {
    onTaskOpen: (taskId: string) => void navigate(`/tarefas/${taskId}`),
    onTaskToggle: toggleTask,
    onDeadlineOpen: (projectId: string) => void navigate(`/projetos/${projectId}`),
  };

  function allDayEventsOn(day: ISODate): CalendarEvent[] {
    return eventsOnDay(events ?? [], day).filter(isAllDay);
  }

  function allDayItems(day: ISODate): TimeGridAllDayItem[] {
    return [
      ...allDayEventsOn(day).map((event) => ({
        kind: "event" as const,
        eventId: event.id,
        title: event.title,
        past: eventInterval(event).endMs <= now.getTime(),
      })),
      ...(milestonesByDay.get(day) ?? []).map((milestone) => ({
        kind: "deadline" as const,
        projectId: milestone.id,
        name: milestone.name,
      })),
      ...untimedTasksOn(tasks ?? [], day).map((task) => ({
        kind: "task" as const,
        taskId: task.id,
        title: task.title,
        done: task.done,
      })),
    ];
  }

  const gridDaysList = view === "week" ? weekDayList : [focusedDay];
  const gridDays: TimeGridDay[] = gridDaysList.map((day) => {
    const col = formatCalendarDayColumn(day);
    const layout = layoutDayWithTasks(events, tasks, day, { now });
    const blocks = layout.events.map((block) => ({
      block,
      timeLabel: formatEventTime(block.event),
      habit: habitMarkOf(habitData, block.event, today),
    }));
    const dayTasks: TimeGridTaskItem[] = layout.tasks.map(({ task, block }) => ({
      taskId: task.id,
      title: task.title,
      done: task.done,
      timeLabel: task.dueTime ?? "",
      block,
    }));
    const allDay = allDayItems(day);
    const countLabel = formatEventCount(blocks.length);
    return {
      date: day,
      weekdayShort: col.weekdayShort,
      weekdayLetter: col.weekdayLetter,
      dayNumber: col.dayNumber,
      fullAriaLabel: col.fullAriaLabel,
      ariaLabel: `${col.fullAriaLabel}, ${countLabel}`,
      isToday: day === today,
      hasMilestone: milestoneDays.has(day),
      blocks,
      tasks: dayTasks,
      allDay,
    };
  });

  const nowPos = nowLinePosition(now, gridDaysList);
  const nowLine = nowPos
    ? {
        dayIndex: nowPos.dayIndex,
        minute: nowPos.minute,
        timeLabel: formatMinuteOfDay(nowPos.minute),
      }
    : null;
  const scrollMin = initialScrollMinute(
    view === "week" && todayDisabled ? today : focusedDay,
    events,
    now,
  );
  const scrollKey = `${view}-${gridDaysList[0] ?? focusedDay}`;

  const weekStripItems = weekDayList.map((day) => {
    const col = formatCalendarDayColumn(day);
    return {
      date: day,
      weekdayLetter: col.weekdayLetter,
      dayNumber: col.dayNumber,
      fullAriaLabel: col.fullAriaLabel,
      isToday: day === today,
      isFocused: day === focusedDay,
      hasEvents: (weekEventsMap.get(day)?.length ?? 0) > 0,
      hasMilestone: milestoneDays.has(day),
    };
  });

  // Week view on a phone: the focused day as a list (MedFlow style) instead of the hour grid.
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  function projectNameOf(projectId: string | undefined): string | undefined {
    return projectId ? projectNames.get(projectId) : undefined;
  }
  const weekAgendaAllDay: WeekAgendaAllDayItem[] = allDayItems(focusedDay).map((item) =>
    item.kind === "task"
      ? {
          ...item,
          projectName: projectNameOf(tasks.find((task) => task.id === item.taskId)?.projectId),
        }
      : item,
  );
  const weekAgendaSections: WeekAgendaSection[] = buildDayAgenda(
    events,
    tasks,
    focusedDay,
    now,
    today,
  ).map((section) => ({
    period: section.period,
    rows: section.items.map((item) => {
      if (item.kind === "event") {
        return {
          kind: "event" as const,
          key: `event-${item.block.id}`,
          id: item.block.id,
          title: item.block.event.title,
          timeLabel: formatEventTime(item.block.event),
          past: item.block.past,
          current: item.block.current,
          ...(item.progress && {
            progress: item.progress.fraction,
            remainingLabel: formatRemaining(item.progress.remainingMinutes),
          }),
          habit: habitMarkOf(habitData, item.block.event, today),
        };
      }
      if (item.kind === "task") {
        return {
          kind: "task" as const,
          key: `task-${item.task.id}`,
          id: item.task.id,
          title: item.task.title,
          timeLabel: item.task.dueTime ?? "",
          done: item.task.done,
          projectName: projectNameOf(item.task.projectId),
        };
      }
      if (item.kind === "free") {
        return {
          kind: "free" as const,
          key: `free-${item.range.startMin}`,
          startMin: item.range.startMin,
          label: formatBlockLabel(item.range),
        };
      }
      return { kind: "now" as const, key: "now", timeLabel: formatMinuteOfDay(item.startMin) };
    }),
  }));

  const focusedDayBlocks = layoutDayEvents(events, focusedDay, { now });
  const focusedDayListItems = [
    ...allDayEventsOn(focusedDay).map((event) => ({
      id: event.id,
      title: event.title,
      timeLabel: "Dia todo",
      past: eventInterval(event).endMs <= now.getTime(),
      current: false,
    })),
    ...focusedDayBlocks.map((block) => ({
      id: block.id,
      title: block.event.title,
      timeLabel: formatEventTime(block.event),
      past: block.past,
      current: block.current,
    })),
  ];
  // Month view on a phone: the day's tasks are listed under its events, titles in full.
  const focusedDayTasks = [
    ...layoutDayWithTasks(events, tasks, focusedDay, { now }).tasks.map(({ task }) => ({
      id: task.id,
      title: task.title,
      time: task.dueTime,
      done: task.done,
    })),
    ...untimedTasksOn(tasks, focusedDay).map((task) => ({
      id: task.id,
      title: task.title,
      done: task.done,
    })),
  ];
  const focusedDayTitle = focusedDay === today ? "Hoje" : formatWeekdayDate(focusedDay);
  const focusedDayMilestones = milestonesByDay.get(focusedDay) ?? [];

  const selectedEvent = selectedEventId ? findOccurrence(events, selectedEventId) : undefined;
  const detailsModel = selectedEvent ? buildEventDetailsModel(selectedEvent, today, now) : null;
  const selectedHabit = selectedEvent ? habitStateOf(habitData, selectedEvent, today) : undefined;
  const selectedHabitRecord = selectedHabit
    ? habitData.habits.find((habit) => habit.id === selectedHabit.habitId)
    : undefined;
  const canMoveSelectedHabit =
    selectedHabitRecord !== undefined &&
    selectedHabit !== undefined &&
    canMoveHabitDayFrom(selectedHabitRecord, habitData.logs, selectedHabit.day, today);
  const movingHabit = habitMove
    ? habitData.habits.find((habit) => habit.id === habitMove.habitId)
    : undefined;

  const sheetDay = quickSheet?.day ?? focusedDay;
  const taskSuggestions = tasks
    .filter((task) => !task.done && task.parentId === undefined && task.dueDate === sheetDay)
    .slice(0, 3)
    .map((task) => task.title);

  async function handleQuickBlockSubmit(input: {
    title: string;
    block: MinuteRange;
    day: ISODate;
    timing: EventTiming;
  }) {
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      await createEvent({
        title: input.title,
        ...timedEventFields(input.day, input.block, input.timing),
      });
      setQuickSheet(null);
    } catch {
      showToast({ message: "Não foi possível criar o evento." });
    } finally {
      savingRef.current = false;
    }
  }

  async function handleDuplicateSelected(days: 1 | 7) {
    const copyDay = await selectedEventActions(selectedEvent, {
      close: () => setSelectedEventId(null),
      showToast,
    }).duplicate(days);
    if (copyDay) updateLocation(copyDay, view);
  }

  async function handleDeleteSelected(onlyThisDay: boolean) {
    const actions = selectedEventActions(selectedEvent, {
      close: () => setSelectedEventId(null),
      showToast,
    });
    await (onlyThisDay ? actions.deleteDay() : actions.deleteAll());
  }

  const detailsContent =
    selectedEvent && detailsModel ? (
      <EventDetails
        title={detailsModel.title}
        dateLabel={detailsModel.dateLabel}
        timeLabel={detailsModel.timeLabel}
        durationLabel={detailsModel.durationLabel}
        statusLabel={detailsModel.statusLabel}
        statusTone={detailsModel.statusTone}
        repeatLabel={detailsModel.repeatLabel}
        habit={
          selectedHabit && {
            name: selectedHabit.name,
            done: selectedHabit.done,
            onToggle: selectedHabit.canMark ? () => toggleEventHabit(selectedHabit) : undefined,
            unavailableLabel:
              selectedHabit.blockedBy && HABIT_BLOCKED_LABELS[selectedHabit.blockedBy],
            onOpen: () => {
              setSelectedEventId(null);
              void navigate(`/habitos/${selectedHabit.habitId}`);
            },
          }
        }
        canFocus={detailsModel.canFocus}
        headingRef={detailsHeadingRef}
        onClose={isDesktop ? () => setSelectedEventId(null) : undefined}
        onFocus={() => {
          setSelectedEventId(null);
          startFocus({
            title: selectedEvent.title,
            eventId: selectedEvent.id,
            eventEnd: selectedEvent.end,
          });
        }}
        onEdit={() => {
          setSelectedEventId(null);
          void navigate(`/agenda/${seriesIdOf(selectedEvent)}`);
        }}
        onMoveDay={
          canMoveSelectedHabit && selectedHabit
            ? () => {
                setSelectedEventId(null);
                setHabitMove({ habitId: selectedHabit.habitId, from: selectedHabit.day });
              }
            : undefined
        }
        onDuplicate={(days) => void handleDuplicateSelected(days)}
        onDelete={() => void handleDeleteSelected(false)}
        onDeleteDay={selectedEvent.repeat ? () => void handleDeleteSelected(true) : undefined}
      />
    ) : null;

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 lg:gap-6">
      <CalendarSidebar
        focusedDay={focusedDay}
        today={today}
        dayTitle={focusedDayTitle}
        dayEvents={focusedDayListItems}
        dayMilestones={focusedDayMilestones}
        allEvents={events}
        milestoneDays={milestoneDays}
        onSelectDay={(day) => updateLocation(day, view)}
        onSelectEvent={(id) => setSelectedEventId(id)}
      />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-4">
        <CalendarHeader
          titleMain={title.main}
          titleYear={title.year}
          view={view}
          showDayView={isDesktop}
          onViewChange={(nextView) => updateLocation(focusedDay, nextView)}
          onPrev={() => updateLocation(shiftPeriod(focusedDay, view, -1), view)}
          onNext={() => updateLocation(shiftPeriod(focusedDay, view, 1), view)}
          onToday={() => updateLocation(today, view)}
          todayDisabled={todayDisabled}
          onNewEvent={() =>
            setQuickSheet({ day: focusedDay, block: newBlockSelection(focusedDay, today, now) })
          }
        />

        <div
          key={`${view}-${focusedDay.slice(0, 7)}`}
          className="flex-1 min-h-0 flex flex-col gap-3 motion-safe:animate-row-in"
        >
          {view === "day" && (
            <TimeGrid
              days={gridDays}
              timezoneLabel={timezoneLabel}
              nowLine={nowLine}
              initialScrollMinute={scrollMin}
              scrollKey={scrollKey}
              onBlockClick={(id) => setSelectedEventId(id)}
              {...gridTaskActions}
              onSlotClick={(day, minute) => {
                setQuickSheet({ day, block: slotSelection(minute) });
              }}
            />
          )}

          {view === "week" && !isDesktop && (
            <>
              <div className="shrink-0">
                <WeekDayStrip
                  days={weekStripItems}
                  onSelectDay={(day) => updateLocation(day, "week")}
                />
              </div>
              <WeekDayAgenda
                key={focusedDay}
                dayAriaLabel={formatCalendarDayColumn(focusedDay).fullAriaLabel}
                allDay={weekAgendaAllDay}
                sections={weekAgendaSections}
                onSelectEvent={(id) => setSelectedEventId(id)}
                onCreateAt={(startMin) =>
                  setQuickSheet({ day: focusedDay, block: slotSelection(startMin) })
                }
                onPrevDay={() => updateLocation(shiftPeriod(focusedDay, "day", -1), "week")}
                onNextDay={() => updateLocation(shiftPeriod(focusedDay, "day", 1), "week")}
                enterFrom={dayEnterFrom}
                {...gridTaskActions}
              />
            </>
          )}

          {view === "week" && isDesktop && (
            <TimeGrid
              days={gridDays}
              timezoneLabel={timezoneLabel}
              nowLine={nowLine}
              initialScrollMinute={scrollMin}
              initialDayIndex={Math.max(0, weekDayList.indexOf(focusedDay))}
              scrollKey={scrollKey}
              onBlockClick={(id) => setSelectedEventId(id)}
              {...gridTaskActions}
              onSlotClick={(day, minute) => {
                setQuickSheet({ day, block: slotSelection(minute) });
              }}
              onDayHeaderClick={(day) => updateLocation(day, "day")}
            />
          )}

          {view === "month" && (
            // The month and the day list keep their full height and scroll together (a flex
            // column would otherwise squeeze the month and cut its last week).
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain -m-1 p-1 flex flex-col gap-4 *:shrink-0">
              <MonthGrid
                weeks={monthWeeks}
                focusedDay={focusedDay}
                today={today}
                eventsByDayMap={periodEventsMap}
                milestoneNamesByDay={milestoneNamesByDay}
                onSelectDay={(day) => updateLocation(day, "month")}
                onSelectEvent={(id) => setSelectedEventId(id)}
                formatDayAriaLabel={formatMonthDayAriaLabel}
              />
              <div className="lg:hidden bg-surface-tint rounded-section p-card">
                <DayEventList
                  title={focusedDayTitle}
                  events={focusedDayListItems}
                  milestones={focusedDayMilestones}
                  tasks={focusedDayTasks}
                  onSelectEvent={(id) => setSelectedEventId(id)}
                  onSelectTask={gridTaskActions.onTaskOpen}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {isDesktop ? (
        <Dialog
          open={Boolean(detailsContent)}
          onClose={() => setSelectedEventId(null)}
          title={selectedEvent?.title ?? "Detalhes do evento"}
          initialFocusRef={detailsHeadingRef}
        >
          {detailsContent}
        </Dialog>
      ) : (
        <BottomSheet
          open={Boolean(detailsContent)}
          onClose={() => setSelectedEventId(null)}
          title={selectedEvent?.title ?? "Detalhes do evento"}
          initialFocusRef={detailsHeadingRef}
        >
          {detailsContent}
        </BottomSheet>
      )}

      {movingHabit && habitMove && (
        <HabitMoveSheet
          open
          onClose={() => setHabitMove(null)}
          habit={movingHabit}
          logs={habitData.logs}
          events={events}
          today={today}
          fixedFrom={habitMove.from}
        />
      )}

      <QuickBlockSheet
        key={`${quickSheet?.day ?? "closed"}-${quickSheet?.block.startMin ?? "now"}`}
        open={quickSheet !== null}
        onClose={() => setQuickSheet(null)}
        now={now}
        today={today}
        initialDay={sheetDay}
        busyOn={(day) => busySlots(eventsInRange(events, day, day))}
        describeDay={(day) => (day === today ? "Hoje" : formatWeekdayDate(day))}
        suggestions={taskSuggestions}
        initialBlock={quickSheet?.block}
        onSubmit={(input) => void handleQuickBlockSubmit(input)}
      />
    </div>
  );
}
