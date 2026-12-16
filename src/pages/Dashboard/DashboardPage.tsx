import { useFocusLauncher } from "../../app/focusLauncherContext";
import {
  ActiveProjectsSection,
  type ActiveProjectCardItem,
} from "../../components/dashboard/ActiveProjectsSection";
import { DailyFocusCard } from "../../components/dashboard/DailyFocusCard";
import { BackHeader } from "../../components/ui/BackHeader";
import {
  useAreas,
  useEvents,
  useHabitLogs,
  useHabits,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import { dailyFocus, pickActiveProjects } from "../../domain/dashboard";
import { pickUpNext, type UpNext } from "../../domain/upNext";
import { toDateKey } from "../../lib/dates";
import { useFocusSession } from "../../lib/focusStore";
import { useNow } from "../../lib/useNow";
import {
  areaNames,
  formatDailyFocusHeadline,
  formatDailyFocusSubline,
  formatTodayChipLabel,
  formatTodaySubtitle,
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

      <ActiveProjectsSection items={activeProjects} />
    </div>
  );
}
