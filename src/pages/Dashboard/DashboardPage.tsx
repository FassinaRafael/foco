import { useEffect, useState } from "react";
import { CalendarRange } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { useFocusLauncher } from "../../app/focusLauncherContext";
import {
  ActiveProjectsSection,
  type ActiveProjectCardItem,
} from "../../components/dashboard/ActiveProjectsSection";
import { DailyFocusCard } from "../../components/dashboard/DailyFocusCard";
import { FocusHistoryCard } from "../../components/dashboard/FocusHistoryCard";
import { MonthCard } from "../../components/dashboard/MonthCard";
import { ProjectTimeline, type TimelineRowItem } from "../../components/dashboard/ProjectTimeline";
import { WeekChart, type WeekChartDayItem } from "../../components/dashboard/WeekChart";
import {
  DashboardMomentContext,
  dashboardMomentDue,
  markDashboardMomentShown,
} from "../../components/dashboard/dashboardMoment";
import { BackHeader } from "../../components/ui/BackHeader";
import {
  useAreas,
  useEvents,
  useFocusRecordsSince,
  useHabitLogs,
  useHabits,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import { monthGrid, shiftPeriod, startOfWeek } from "../../domain/calendar";
import {
  dailyFocus,
  monthMarks,
  pickActiveProjects,
  projectTimeline,
  timelineWindowStart,
  weekProgress,
} from "../../domain/dashboard";
import { pickUpNext, type UpNext } from "../../domain/upNext";
import { fromDateKey, toDateKey } from "../../lib/dates";
import { useFocusSession } from "../../lib/focusStore";
import { useMediaQuery } from "../../lib/useMediaQuery";
import { useNow } from "../../lib/useNow";
import {
  areaNames,
  formatActiveProjectsSubtitle,
  formatCalendarMonthTitle,
  formatDailyFocusHeadline,
  formatDailyFocusSubline,
  formatShortDate,
  formatTimelineAxisDay,
  formatTimelineRowAriaLabel,
  formatTodayChipLabel,
  formatTodaySubtitle,
  formatUndatedProjectsLabel,
  formatWeekAverage,
  formatWeekDayAriaLabel,
  formatWeekRange,
  formatWeekdayShortPt,
} from "../formatters";
import { buildFocusHistoryModel } from "./focusHistoryModel";

function focusTargetFor(item: UpNext) {
  if (item.kind === "event") {
    return {
      title: item.event.title,
      eventId: item.event.id,
      eventEnd: item.ongoing ? item.event.end : undefined,
    };
  }
  return { title: item.task.title, taskId: item.task.id };
}

function formatMonthDayLabel(
  date: string,
  flags: { isToday: boolean; hasMilestone: boolean },
): string {
  const parts = [formatShortDate(date)];
  if (flags.isToday) parts.push("hoje");
  if (flags.hasMilestone) parts.push("prazo");
  return parts.join(", ");
}

/** Dashboard overview (/painel): day focus, week progress, week focus, project timeline, active projects and month marks. */
export function DashboardPage() {
  const navigate = useNavigate();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const now = useNow();
  const today = toDateKey(now);
  const { startFocus } = useFocusLauncher();
  const session = useFocusSession();
  const [timelineOffset, setTimelineOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  // The full entrance plays on the day's first open; after that the Painel just fades in.
  const [moment] = useState(() => dashboardMomentDue(today));
  useEffect(() => {
    markDashboardMomentShown(today);
  }, [today]);
  const entrance = moment ? "moment-cascade" : "animate-fade-in";

  const tasks = useTasks();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  const projects = useProjects();
  const events = useEvents();
  const areas = useAreas();
  const focusRecords = useFocusRecordsSince(fromDateKey(startOfWeek(today)).toISOString());

  if (!tasks || !habits || !habitLogs || !projects || !events || !areas || !focusRecords) {
    // Same wrapper as the loaded page, so the header (and a tap on Voltar) survives the load.
    return (
      <DashboardMomentContext value={moment}>
        <div className="flex flex-1 flex-col gap-section">
          <BackHeader backTo="/" backLabel="Voltar para Hoje" title="Painel" />
        </div>
      </DashboardMomentContext>
    );
  }

  const areaById = areaNames(areas);
  const focus = dailyFocus(tasks, habits, habitLogs, today);
  const upNext = session ? null : pickUpNext(tasks, events, now);

  const week = weekProgress(tasks, habits, habitLogs, today);
  const weekRangeLabel = formatWeekRange(week.days.map((day) => day.day));
  const weekDaysItems: WeekChartDayItem[] = week.days.map((day) => ({
    date: day.day,
    kind: day.kind,
    percent: day.percent,
    total: day.total,
    bottomLabel:
      day.kind === "today"
        ? formatTimelineAxisDay(day.day)
        : day.kind === "past"
          ? day.total > 0
            ? formatWeekdayShortPt(day.day)
            : "—"
          : day.total > 0
            ? String(day.total)
            : "—",
    ariaLabel: formatWeekDayAriaLabel(day),
  }));

  const windowStart = timelineWindowStart(today, timelineOffset);
  const timeline = projectTimeline(projects, tasks, today, windowStart);
  const activeCount = projects.filter((project) => project.status === "active").length;
  const timelineDays = timeline.days.map((date) => ({
    date,
    label: formatTimelineAxisDay(date),
    isToday: date === today,
  }));
  const timelineRows: TimelineRowItem[] = timeline.rows.map((row) => ({
    projectId: row.projectId,
    to: `/projetos/${row.projectId}`,
    name: row.name,
    startCol: row.startCol,
    endCol: row.endCol,
    clippedStart: row.clippedStart,
    clippedEnd: row.clippedEnd,
    percent: row.percent,
    status: row.status,
    ariaLabel: formatTimelineRowAriaLabel(row),
  }));

  const activeProjects: ActiveProjectCardItem[] = pickActiveProjects(projects, tasks, today, 2).map(
    (entry) => ({
      id: entry.project.id,
      to: `/projetos/${entry.project.id}`,
      name: entry.project.name,
      areaName: areaById.get(entry.project.area),
      percent: entry.percent,
      done: entry.done,
      total: entry.total,
      status: entry.status,
      nextTaskTitle: entry.nextTask?.title,
      todayCount: entry.todayCount,
      todayChipLabel: entry.todayCount > 0 ? formatTodayChipLabel(entry.todayCount) : undefined,
    }),
  );

  const monthCursor = shiftPeriod(today, "month", monthOffset);
  const weeks = monthGrid(monthCursor);
  const marks = monthMarks(tasks, habits, habitLogs, projects, monthCursor, today);
  const monthTitle = formatCalendarMonthTitle(monthCursor);

  const dailyFocusNode = (
    <DailyFocusCard
      dateSubtitle={formatTodaySubtitle(today)}
      headline={formatDailyFocusHeadline(focus)}
      subline={formatDailyFocusSubline(focus)}
      done={focus.done}
      total={focus.total}
      percent={focus.percent}
      hasActiveSession={session !== null}
      canFocus={upNext !== null}
      onFocus={() => {
        if (upNext) startFocus(focusTargetFor(upNext));
      }}
    />
  );

  const activeProjectsNode = <ActiveProjectsSection items={activeProjects} />;

  const weekChartNode = (
    <WeekChart
      weekRangeLabel={weekRangeLabel}
      averageLabel={formatWeekAverage(week.average)}
      days={weekDaysItems}
    />
  );

  const focusHistoryNode = (
    <FocusHistoryCard {...buildFocusHistoryModel(focusRecords, projects, today)} />
  );

  const timelineNode = (
    <ProjectTimeline
      subtitle={formatActiveProjectsSubtitle(activeCount)}
      days={timelineDays}
      todayCol={timeline.todayCol}
      windowIsFuture={(timeline.days[0] ?? today) > today}
      rows={timelineRows}
      totalRowCount={timeline.rows.length}
      outsideCount={timeline.outsideCount}
      undatedCount={timeline.undatedCount}
      undatedLabel={
        timeline.undatedCount > 0 ? formatUndatedProjectsLabel(timeline.undatedCount) : undefined
      }
      canResetWindow={timelineOffset !== 0}
      onPrevWindow={() => setTimelineOffset((current) => current - 1)}
      onNextWindow={() => setTimelineOffset((current) => current + 1)}
      onResetWindow={() => setTimelineOffset(0)}
    />
  );

  const monthCardNode = (
    <MonthCard
      monthMain={monthTitle.main}
      monthYear={monthTitle.year}
      weeks={weeks}
      today={today}
      milestoneDays={marks.milestoneDays}
      formatDayAriaLabel={formatMonthDayLabel}
      onSelectDay={(date) => void navigate(`/agenda?data=${date}`)}
      onPrevMonth={() => setMonthOffset((current) => current - 1)}
      onNextMonth={() => setMonthOffset((current) => current + 1)}
    />
  );

  return (
    <DashboardMomentContext value={moment}>
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader
          backTo="/"
          backLabel="Voltar para Hoje"
          title="Painel"
          right={
            <Link
              to="/semana"
              className="min-h-touch px-2 -mr-2 inline-flex items-center gap-1.5 rounded-button text-label text-accent-text hover:bg-surface-tint transition-colors"
            >
              <CalendarRange size={16} strokeWidth={1.75} aria-hidden="true" />
              Revisão da semana
            </Link>
          }
        />

        {isDesktop ? (
          <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-start gap-section">
            <div className={`${entrance} flex flex-col gap-section`}>
              {activeProjectsNode}
              {dailyFocusNode}
              {weekChartNode}
              {focusHistoryNode}
            </div>
            <div className={`${entrance} flex flex-col gap-section`}>
              {monthCardNode}
              {timelineNode}
            </div>
          </div>
        ) : (
          // First open of the day: cards enter one after another (DESIGN.md §5).
          <div className={`${entrance} flex flex-col gap-section`}>
            {dailyFocusNode}
            {weekChartNode}
            {focusHistoryNode}
            {timelineNode}
            {activeProjectsNode}
            {monthCardNode}
          </div>
        )}
      </div>
    </DashboardMomentContext>
  );
}
