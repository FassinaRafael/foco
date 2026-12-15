import { CheckSquare, Repeat, Sun } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { AgendaItem } from "../../components/calendar/Agenda";
import { AgendaSection } from "./AgendaSection";
import { UndatedTasksSection } from "./UndatedTasksSection";
import { HabitRow } from "../../components/habits/HabitRow";
import { QuickCapture } from "../../components/tasks/QuickCapture";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ProgressRing } from "../../components/ui/ProgressRing";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { computeProgress } from "../../domain/progress";
import {
  areaNames,
  formatDurationMinutes,
  formatGreeting,
  formatRelativeCountdown,
  formatStreak,
  formatTimeRange,
  formatTodaySubtitle,
  formatWeekdayDate,
} from "../formatters";
import { eventsOnDay, localParts, upcomingEvents } from "../../domain/events";
import { computeHabitStats, isHabitScheduledOn } from "../../domain/habits";
import { addDaysToKey, toDateKey } from "../../lib/dates";
import { useNow, useToday } from "../../lib/useNow";
import {
  useAreas,
  useEvents,
  useIsDatabaseEmpty,
  useHabitLogs,
  useHabits,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import { setHabitDone } from "../../data/repositories/habitsRepo";
import { setTaskDone } from "../../data/repositories/tasksRepo";
import { useQuickCaptureActions } from "../useQuickCaptureActions";
import { Welcome } from "../../components/onboarding/Welcome";
import { loadSeed } from "../../data/seed";
import { hasSeenWelcome, markWelcomeSeen } from "../../lib/welcome";

const UPCOMING_DAYS = 7;

/** Hoje, or the welcome screen on a first open (empty database, never dismissed here). */
export function TodayPage() {
  const navigate = useNavigate();
  const isEmpty = useIsDatabaseEmpty();
  const today = useToday();
  const [welcomeSeen, setWelcomeSeen] = useState(hasSeenWelcome);
  const [loadingExamples, setLoadingExamples] = useState(false);

  if (isEmpty === undefined) return null;
  if (!isEmpty || welcomeSeen) return <TodayDashboard />;

  function dismiss() {
    markWelcomeSeen();
    setWelcomeSeen(true);
  }

  async function handleLoadExamples() {
    setLoadingExamples(true);
    try {
      await loadSeed(today);
    } finally {
      setLoadingExamples(false);
      dismiss();
    }
  }

  return (
    <Welcome
      busy={loadingExamples}
      onStart={dismiss}
      onLoadExamples={() => void handleLoadExamples()}
      onRestore={() => {
        dismiss();
        void navigate("/ajustes");
      }}
    />
  );
}

function TodayDashboard() {
  const navigate = useNavigate();
  const now = useNow();
  const today = toDateKey(now);
  const tasks = useTasks();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  const projects = useProjects();
  const events = useEvents();
  const areas = useAreas();
  const [captureOpen, setCaptureOpen] = useState(false);
  const capture = useQuickCaptureActions(projects ?? []);

  if (!tasks || !habits || !habitLogs || !projects || !events || !areas) return null;
  const areaNameById = areaNames(areas);

  const projectById = new Map(projects.map((project) => [project.id, project]));

  const overdueTasks = tasks.filter(
    (task) => !task.parentId && !task.done && task.dueDate && task.dueDate < today,
  );
  const todayTasks = tasks.filter((task) => !task.parentId && task.dueDate === today);
  const visibleTasks = [...overdueTasks, ...todayTasks];
  const undatedTasks = tasks.filter((task) => !task.parentId && !task.done && !task.dueDate);

  const todayHabits = habits.filter((habit) => isHabitScheduledOn(habit, today));
  const doneHabitIdsToday = new Set(
    habitLogs.filter((log) => log.date === today).map((log) => log.habitId),
  );

  const progress = computeProgress([
    ...visibleTasks.map((task) => ({ done: task.done })),
    ...todayHabits.map((habit) => ({ done: doneHabitIdsToday.has(habit.id) })),
  ]);

  const taskDone = visibleTasks.filter((task) => task.done).length;
  const habitDone = todayHabits.filter((habit) => doneHabitIdsToday.has(habit.id)).length;
  const remaining = Math.max(0, progress.total - progress.done);
  const progressSubtitle =
    progress.total === 0
      ? "Dia livre por enquanto"
      : progress.done >= progress.total
        ? "Tudo feito por hoje"
        : remaining === 1
          ? "Falta 1 para fechar o dia"
          : `Faltam ${remaining} para fechar o dia`;

  const todayEvents = eventsOnDay(events, today);
  const nextEvents = upcomingEvents(events, today, UPCOMING_DAYS);
  const nowLabel = format(now, "HH:mm");

  const timelineItems: AgendaItem[] = [];
  let nowInserted = false;
  let nextCountdownAssigned = false;
  for (const event of todayEvents) {
    if (!nowInserted && new Date(event.start) > now) {
      timelineItems.push({ kind: "now", id: "now-line", timeLabel: nowLabel });
      nowInserted = true;
    }
    const past = (event.end ? new Date(event.end) : new Date(event.start)) <= now;
    const durationLabel =
      past && event.end ? formatDurationMinutes(event.start, event.end) : undefined;
    let countdownLabel: string | undefined;
    if (!past && !nextCountdownAssigned) {
      countdownLabel = formatRelativeCountdown(event.start, now);
      nextCountdownAssigned = true;
    }
    timelineItems.push({
      kind: "event",
      id: event.id,
      timeLabel: formatTimeRange(event.start, event.end),
      title: event.title,
      to: `/agenda/${event.id}`,
      past,
      durationLabel,
      countdownLabel,
    });
  }
  if (!nowInserted && todayEvents.length > 0) {
    timelineItems.push({ kind: "now", id: "now-line", timeLabel: nowLabel });
  }

  const taskItems: TaskListItem[] = visibleTasks.map((task) => {
    const project = task.projectId ? projectById.get(task.projectId) : undefined;
    const isOverdue = Boolean(task.dueDate && task.dueDate < today && !task.done);
    return {
      id: task.id,
      title: task.title,
      done: task.done,
      to: `/tarefas/${task.id}`,
      urgentLabel: isOverdue ? "atrasada" : undefined,
      projectLabel: project ? areaNameById.get(project.area) : undefined,
      dueLabel: task.dueTime,
    };
  });

  const undatedItems: TaskListItem[] = undatedTasks.map((task) => {
    const project = task.projectId ? projectById.get(task.projectId) : undefined;
    return {
      id: task.id,
      title: task.title,
      done: task.done,
      to: `/tarefas/${task.id}`,
      projectLabel: project ? areaNameById.get(project.area) : undefined,
    };
  });

  function handleToggleTask(taskId: string, done: boolean) {
    void setTaskDone(taskId, done);
  }

  function handleToggleHabit(habitId: string, done: boolean) {
    void setHabitDone(habitId, today, done);
  }

  const upcomingItems: AgendaItem[] = nextEvents.map((event) => ({
    kind: "event",
    id: event.id,
    dateLabel: formatWeekdayDate(localParts(event.start).date),
    timeLabel: formatTimeRange(event.start, event.end),
    title: event.title,
    to: `/agenda/${event.id}`,
  }));

  const isCompletelyEmpty =
    taskItems.length === 0 && timelineItems.length === 0 && todayHabits.length === 0;

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex items-end justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-label text-secondary">{formatTodaySubtitle(today)}</span>
          <ScreenTitle>Hoje</ScreenTitle>
        </div>
        <span className="text-label text-secondary pb-1">{formatGreeting(now)}</span>
      </header>

      {isCompletelyEmpty ? (
        <>
          <EmptyState
            icon={Sun}
            message="Nada para hoje. Aproveite ou planeje o amanhã."
            actionLabel="Ver projetos"
            onAction={() => navigate("/projetos")}
          />
          <AgendaSection today={today} items={timelineItems} upcoming={upcomingItems} />
        </>
      ) : (
        <>
          <Card as="article" className="rounded-section flex flex-col gap-3.5">
            <ProgressRing
              value={progress.percent}
              size={64}
              segments={{ done: progress.done, total: progress.total }}
              label="Progresso de hoje"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-section-number text-primary">
                  {progress.done} de {progress.total} feitos
                </span>
                <span className="text-label text-secondary">{progressSubtitle}</span>
              </div>
            </ProgressRing>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-surface-tint rounded-card px-2.5 py-2 flex items-center gap-2 text-label text-primary">
                <CheckSquare
                  size={16}
                  strokeWidth={1.75}
                  className="text-secondary shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {taskDone} de {visibleTasks.length}{" "}
                  {visibleTasks.length === 1 ? "tarefa" : "tarefas"}
                </span>
              </div>
              <div className="bg-surface-tint rounded-card px-2.5 py-2 flex items-center gap-2 text-label text-primary">
                <Repeat
                  size={16}
                  strokeWidth={1.75}
                  className="text-secondary shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {habitDone} de {todayHabits.length}{" "}
                  {todayHabits.length === 1 ? "hábito" : "hábitos"}
                </span>
              </div>
            </div>
          </Card>

          {taskItems.length > 0 && (
            <Section label="Tarefas" count={taskItems.length}>
              <TaskList items={taskItems} onToggle={handleToggleTask} />
            </Section>
          )}

          <AgendaSection today={today} items={timelineItems} upcoming={upcomingItems} />

          {todayHabits.length > 0 && (
            <Section
              label="Hábitos"
              count={todayHabits.length}
              action={
                <Link to="/habitos" className="text-label text-accent-text">
                  Ver tudo
                </Link>
              }
            >
              <ul className="flex flex-col gap-list">
                {todayHabits.map((habit) => {
                  const done = doneHabitIdsToday.has(habit.id);
                  const stats = computeHabitStats(habit, habitLogs, today);
                  return (
                    <HabitRow
                      key={habit.id}
                      id={habit.id}
                      name={habit.name}
                      done={done}
                      to={`/habitos/${habit.id}`}
                      streakLabel={formatStreak(stats.currentStreak, stats.streakUnit)}
                      onToggle={(next) => handleToggleHabit(habit.id, next)}
                    />
                  );
                })}
              </ul>
            </Section>
          )}
        </>
      )}

      <UndatedTasksSection items={undatedItems} onToggle={handleToggleTask} />

      <Fab onClick={() => setCaptureOpen(true)} label="Adicionar item rápido" />

      <QuickCapture
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        todayIso={today}
        tomorrowIso={addDaysToKey(today, 1)}
        {...capture}
      />
    </div>
  );
}
