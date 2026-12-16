import { useState } from "react";
import { useFocusLauncher } from "../../app/focusLauncherContext";
import {
  ActiveProjectsSection,
  type ActiveProjectCardItem,
} from "../../components/dashboard/ActiveProjectsSection";
import { DailyFocusCard } from "../../components/dashboard/DailyFocusCard";
import { ProjectTimeline, type TimelineRowItem } from "../../components/dashboard/ProjectTimeline";
import { WeekChart, type WeekChartDayItem } from "../../components/dashboard/WeekChart";
import { BackHeader } from "../../components/ui/BackHeader";
import {
  useAreas,
  useEvents,
  useHabitLogs,
  useHabits,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import {
  dailyFocus,
  pickActiveProjects,
  projectTimeline,
  timelineWindowStart,
  weekProgress,
} from "../../domain/dashboard";
import { pickUpNext, type UpNext } from "../../domain/upNext";
import { toDateKey } from "../../lib/dates";
import { useFocusSession } from "../../lib/focusStore";
import { useNow } from "../../lib/useNow";
import {
  areaNames,
  formatActiveProjectsSubtitle,
  formatDailyFocusHeadline,
  formatDailyFocusSubline,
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

/** Dashboard overview (/painel): day focus, week progress, project timeline, active projects and month marks. */
export function DashboardPage() {
  const now = useNow();
  const today = toDateKey(now);
  const { startFocus } = useFocusLauncher();
  const session = useFocusSession();
  const [timelineOffset, setTimelineOffset] = useState(0);

  const tasks = useTasks();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  const projects = useProjects();
  const events = useEvents();
  const areas = useAreas();

  if (!tasks || !habits || !habitLogs || !projects || !events || !areas) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/" backLabel="Voltar para Hoje" title="Painel" />
      </div>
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

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader backTo="/" backLabel="Voltar para Hoje" title="Painel" />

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

      <WeekChart
        weekRangeLabel={weekRangeLabel}
        averageLabel={formatWeekAverage(week.average)}
        days={weekDaysItems}
      />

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

      <ActiveProjectsSection items={activeProjects} />
    </div>
  );
}
