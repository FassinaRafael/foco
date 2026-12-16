import { Settings, Sun } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { AgendaSection } from "./AgendaSection";
import { CollapsibleTasksSection } from "./CollapsibleTasksSection";
import { QuickCapture } from "../../components/tasks/QuickCapture";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { dayPlan } from "../../domain/dashboard";
import { splitTodayTasks } from "../../domain/todayTasks";
import { areaNames, formatGreeting, formatOverdueLabel, formatTodaySubtitle } from "../formatters";
import { eventsOnDay, upcomingEvents } from "../../domain/events";
import { buildTodayTimeline, buildUpcomingItems } from "./buildTimeline";
import { TodayHabitsSection } from "./TodayHabitsSection";
import type { Task } from "../../data/types";
import { ProgressCard } from "./ProgressCard";
import { UpNextSection } from "./UpNextSection";
import { isHabitDueOn, sortHabitsForDay } from "../../domain/habits";
import { addDaysToKey, toDateKey } from "../../lib/dates";
import { useNow, useToday } from "../../lib/useNow";
import {
  useAreas,
  useEvents,
  useIsDatabaseEmpty,
  useHabitCounts,
  useHabitLogs,
  useHabits,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import { setHabitCount, setHabitDone } from "../../data/repositories/habitsRepo";
import { setTaskDone, undoTaskDone } from "../../data/repositories/tasksRepo";
import { useToast } from "../../app/toastContext";
import { tapFeedback } from "../../lib/haptics";
import { habitCountsOn } from "../habitRows";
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
  const habitCounts = useHabitCounts();
  const projects = useProjects();
  const events = useEvents();
  const areas = useAreas();
  const [captureOpen, setCaptureOpen] = useState(false);
  // The toggled row leaves its list at once: say where it went.
  const [announcement, setAnnouncement] = useState("");
  const capture = useQuickCaptureActions(projects ?? []);
  const showToast = useToast();

  if (!tasks || !habits || !habitLogs || !habitCounts || !projects || !events || !areas)
    return null;
  const areaNameById = areaNames(areas);

  const projectById = new Map(projects.map((project) => [project.id, project]));
  const subtaskCounts = new Map<string, { done: number; total: number }>();
  for (const task of tasks) {
    if (!task.parentId) continue;
    const counts = subtaskCounts.get(task.parentId) ?? { done: 0, total: 0 };
    counts.total += 1;
    if (task.done) counts.done += 1;
    subtaskCounts.set(task.parentId, counts);
  }

  const { open: openTasks, doneToday, undated: undatedTasks } = splitTodayTasks(tasks, today);

  const doneHabitIdsToday = new Set(
    habitLogs.filter((log) => log.date === today).map((log) => log.habitId),
  );
  const todayHabits = sortHabitsForDay(
    habits.filter((habit) => isHabitDueOn(habit, habitLogs, today)),
    doneHabitIdsToday,
  );

  // Same numbers as the Painel's "Foco do dia": one rule for both screens.
  const plan = dayPlan(tasks, habits, habitLogs, today, today);
  const progress = { done: plan.done, total: plan.total, percent: plan.percent };
  const remaining = Math.max(0, progress.total - progress.done);
  const progressSubtitle =
    progress.total === 0
      ? "Dia livre por enquanto"
      : progress.done >= progress.total
        ? "Tudo feito por hoje"
        : remaining === 1
          ? "Falta 1 para fechar o dia"
          : `Faltam ${remaining} para fechar o dia`;

  const timelineItems = buildTodayTimeline(events, now);
  const agendaProps = {
    today,
    now,
    items: timelineItems,
    upcoming: buildUpcomingItems(upcomingEvents(events, today, UPCOMING_DAYS)),
    dayEvents: eventsOnDay(events, today),
    suggestions: openTasks
      .filter((task) => task.dueDate === today)
      .slice(0, 3)
      .map((task) => task.title),
  };

  function toTaskItem(task: Task): TaskListItem {
    const project = task.projectId ? projectById.get(task.projectId) : undefined;
    const isOverdue = Boolean(task.dueDate && task.dueDate < today && !task.done);
    return {
      id: task.id,
      title: task.title,
      done: task.done,
      to: `/tarefas/${task.id}`,
      urgentLabel: isOverdue && task.dueDate ? formatOverdueLabel(task.dueDate, today) : undefined,
      projectLabel: project ? areaNameById.get(project.area) : undefined,
      dueLabel: task.dueTime,
      highPriority: task.priority === "high" && !task.done,
      repeating: Boolean(task.repeat),
      subtasks: subtaskCounts.get(task.id),
    };
  }
  const taskItems = openTasks.map(toTaskItem);
  const doneItems = doneToday.map(toTaskItem);
  const undatedItems = undatedTasks.map(toTaskItem);

  function handleToggleTask(taskId: string, done: boolean) {
    const title = tasks?.find((task) => task.id === taskId)?.title ?? "Tarefa";
    setAnnouncement(done ? `${title} concluída. Está em Concluídas hoje.` : `${title} reaberta.`);
    void toggleTask(taskId, done);
  }

  async function toggleTask(taskId: string, done: boolean) {
    try {
      const result = await setTaskDone(taskId, done);
      if (!done) return;
      // The row leaves the list at once: a mistaken tap needs a way back.
      showToast({
        message: "Tarefa concluída.",
        actionLabel: "Desfazer",
        onAction: async () => {
          try {
            await undoTaskDone(taskId, result);
          } catch {
            showToast({ message: "Não foi possível desfazer." });
          }
        },
      });
    } catch {
      showToast({ message: "Não foi possível salvar a tarefa." });
    }
  }

  function handleToggleHabit(habitId: string, done: boolean) {
    tapFeedback();
    void setHabitDone(habitId, today, done);
  }

  function handleCountHabit(habitId: string, count: number) {
    tapFeedback();
    void setHabitCount(habitId, today, count);
  }

  const isCompletelyEmpty =
    taskItems.length === 0 &&
    doneItems.length === 0 &&
    timelineItems.length === 0 &&
    todayHabits.length === 0;

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex items-end justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-label text-secondary">{formatTodaySubtitle(today)}</span>
          <ScreenTitle>Hoje</ScreenTitle>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-label text-secondary">{formatGreeting(now)}</span>
          <Link
            to="/ajustes"
            aria-label="Ajustes"
            className="size-touch rounded-button bg-surface shadow-hairline hover:bg-surface-tint text-primary inline-flex items-center justify-center shrink-0 transition-[transform,background-color] active:scale-[0.98]"
          >
            <Settings size={20} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {!isCompletelyEmpty && (
        <ProgressCard
          progress={progress}
          subtitle={progressSubtitle}
          taskDone={plan.taskDone}
          taskTotal={plan.taskTotal}
          habitDone={plan.habitDone}
          habitTotal={plan.habitTotal}
        />
      )}
      {/* One position for both layouts, so a running session never remounts. */}
      <UpNextSection tasks={tasks} events={events} now={now} />

      {isCompletelyEmpty ? (
        <>
          <EmptyState
            icon={Sun}
            message="Nada para hoje. Aproveite ou planeje o amanhã."
            actionLabel="Ver projetos"
            onAction={() => navigate("/projetos")}
          />
          <AgendaSection key="agenda" {...agendaProps} />
        </>
      ) : (
        <>
          {taskItems.length > 0 && (
            <Section label="Tarefas" count={taskItems.length}>
              <TaskList items={taskItems} onToggle={handleToggleTask} />
            </Section>
          )}

          <CollapsibleTasksSection
            label="Concluídas hoje"
            items={doneItems}
            onToggle={handleToggleTask}
          />

          <AgendaSection key="agenda" {...agendaProps} />

          <TodayHabitsSection
            habits={todayHabits}
            habitLogs={habitLogs}
            countsToday={habitCountsOn(habitCounts, today)}
            today={today}
            onToggle={handleToggleHabit}
            onCount={handleCountHabit}
          />
        </>
      )}

      <CollapsibleTasksSection label="Sem data" items={undatedItems} onToggle={handleToggleTask} />

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <Fab
        onClick={() => setCaptureOpen(true)}
        label="Adicionar item rápido"
        expanded={captureOpen}
      />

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
