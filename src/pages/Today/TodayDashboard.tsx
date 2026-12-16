import { CalendarArrowRight, Settings, Sun } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { AgendaSection } from "./AgendaSection";
import { CollapsibleTasksSection } from "./CollapsibleTasksSection";
import { QuickCapture } from "../../components/tasks/QuickCapture";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import type { TaskRowAction } from "../../components/tasks/TaskRow";
import { tomorrowPreview } from "../../domain/tomorrowPreview";
import { TomorrowCard } from "./TomorrowCard";
import { useTodayTaskActions } from "./useTodayTaskActions";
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
import { useNow } from "../../lib/useNow";
import {
  useAreas,
  useEvents,
  useHabitCounts,
  useHabitLogs,
  useHabits,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import { setHabitCount, setHabitDone } from "../../data/repositories/habitsRepo";
import { tapFeedback } from "../../lib/haptics";
import { habitCountsOn } from "../habitRows";
import { useQuickCaptureActions } from "../useQuickCaptureActions";

const UPCOMING_DAYS = 7;

/** Hoje with data: progress, focus, the day's lists, agenda and habits. */
export function TodayDashboard() {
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
  const capture = useQuickCaptureActions(projects ?? []);
  const actions = useTodayTaskActions(tasks, today);

  if (!tasks || !habits || !habitLogs || !habitCounts || !projects || !events || !areas)
    return null;
  const areaNameById = areaNames(areas);
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const subtaskCounts = countSubtasks(tasks);

  const { overdue, dueToday, doneToday, undated } = splitTodayTasks(tasks, today);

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
  const allDone = progress.total > 0 && progress.done >= progress.total;
  const remaining = Math.max(0, progress.total - progress.done);
  const progressSubtitle =
    progress.total === 0
      ? "Dia livre por enquanto"
      : allDone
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
    suggestions: dueToday.slice(0, 3).map((task) => task.title),
  };

  function toTaskItem(task: Task, action?: TaskRowAction): TaskListItem {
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
      action,
    };
  }
  const overdueItems = overdue.map((task) =>
    toTaskItem(task, {
      label: `Adiar ${task.title} para amanhã`,
      icon: CalendarArrowRight,
      onClick: () => actions.postpone(task.id),
    }),
  );
  const taskItems = dueToday.map((task) => toTaskItem(task));
  const doneItems = doneToday.map((task) => toTaskItem(task));
  const undatedItems = undated.map((task) =>
    toTaskItem(task, {
      label: `Fazer ${task.title} hoje`,
      icon: Sun,
      onClick: () => actions.moveToToday([task.id]),
    }),
  );

  function handleToggleHabit(habitId: string, done: boolean) {
    tapFeedback();
    void setHabitDone(habitId, today, done);
  }

  function handleCountHabit(habitId: string, count: number) {
    tapFeedback();
    void setHabitCount(habitId, today, count);
  }

  const isCompletelyEmpty =
    overdueItems.length === 0 &&
    taskItems.length === 0 &&
    doneItems.length === 0 &&
    timelineItems.length === 0 &&
    todayHabits.length === 0;
  const tomorrow =
    progress.total === 0 || allDone
      ? tomorrowPreview(tasks, habits, habitLogs, events, today)
      : null;

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex items-end justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-label text-secondary">
            {formatTodaySubtitle(today)} · {formatGreeting(now)}
          </span>
          <ScreenTitle>Hoje</ScreenTitle>
        </div>
        <Link
          to="/ajustes"
          aria-label="Ajustes"
          className="size-touch rounded-button bg-surface shadow-hairline hover:bg-surface-tint text-primary inline-flex items-center justify-center shrink-0 transition-[transform,background-color] active:scale-[0.98]"
        >
          <Settings size={20} strokeWidth={1.75} aria-hidden="true" />
        </Link>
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
            message={
              undatedItems.length > 0
                ? "Nada para hoje. Puxe uma tarefa de Sem data ou crie uma nova."
                : "Nada para hoje. Aproveite ou planeje o amanhã."
            }
            actionLabel="Adicionar tarefa"
            onAction={() => setCaptureOpen(true)}
          />
          {tomorrow && <TomorrowCard preview={tomorrow} />}
          <AgendaSection key="agenda" {...agendaProps} />
        </>
      ) : (
        <>
          {tomorrow && <TomorrowCard preview={tomorrow} />}

          {overdueItems.length > 0 && (
            <Section
              label="Atrasadas"
              count={overdueItems.length}
              action={
                <button
                  type="button"
                  onClick={() => actions.moveToToday(overdue.map((task) => task.id))}
                  className="min-h-touch px-2 -my-2 inline-flex items-center text-label text-accent-text hover:text-accent-pressed transition-colors cursor-pointer"
                >
                  Mover para hoje
                </button>
              }
            >
              <TaskList items={overdueItems} onToggle={actions.toggle} />
            </Section>
          )}

          {taskItems.length > 0 && (
            <Section label="Tarefas" count={taskItems.length}>
              <TaskList items={taskItems} onToggle={actions.toggle} />
            </Section>
          )}

          <CollapsibleTasksSection
            label="Concluídas hoje"
            items={doneItems}
            onToggle={actions.toggle}
          />

          <TodayHabitsSection
            habits={todayHabits}
            habitLogs={habitLogs}
            countsToday={habitCountsOn(habitCounts, today)}
            today={today}
            onToggle={handleToggleHabit}
            onCount={handleCountHabit}
          />

          <AgendaSection key="agenda" {...agendaProps} />
        </>
      )}

      <CollapsibleTasksSection
        label="Sem data"
        items={undatedItems}
        onToggle={actions.toggle}
        defaultExpanded={isCompletelyEmpty}
      />

      <p role="status" aria-live="polite" className="sr-only">
        {actions.announcement}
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

/** Subtask progress per parent task. */
function countSubtasks(tasks: readonly Task[]): Map<string, { done: number; total: number }> {
  const counts = new Map<string, { done: number; total: number }>();
  for (const task of tasks) {
    if (!task.parentId) continue;
    const entry = counts.get(task.parentId) ?? { done: 0, total: 0 };
    entry.total += 1;
    if (task.done) entry.done += 1;
    counts.set(task.parentId, entry);
  }
  return counts;
}
