import { Settings, Sun } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Agenda, type AgendaItem } from "../../components/calendar/Agenda";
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
import { AREA_LABELS, formatStreak, formatTimeRange, formatTodaySubtitle } from "../formatters";
import { computeHabitStats, isHabitScheduledOn } from "../../domain/habits";
import { addDaysToKey, toDateKey } from "../../lib/dates";
import { useNow } from "../../lib/useNow";
import {
  useEvents,
  useHabitLogs,
  useHabits,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import { setHabitDone } from "../../data/repositories/habitsRepo";
import { setTaskDone } from "../../data/repositories/tasksRepo";
import { useQuickCaptureActions } from "../useQuickCaptureActions";

export function TodayPage() {
  const navigate = useNavigate();
  const now = useNow();
  const today = toDateKey(now);
  const tasks = useTasks();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  const projects = useProjects();
  const events = useEvents();
  const [captureOpen, setCaptureOpen] = useState(false);
  const capture = useQuickCaptureActions(projects ?? []);

  if (!tasks || !habits || !habitLogs || !projects || !events) return null;

  const projectById = new Map(projects.map((project) => [project.id, project]));

  const overdueTasks = tasks.filter(
    (task) => !task.parentId && !task.done && task.dueDate && task.dueDate < today,
  );
  const todayTasks = tasks.filter((task) => !task.parentId && task.dueDate === today);
  const visibleTasks = [...overdueTasks, ...todayTasks];

  const todayHabits = habits.filter((habit) => isHabitScheduledOn(habit, today));
  const doneHabitIdsToday = new Set(
    habitLogs.filter((log) => log.date === today).map((log) => log.habitId),
  );

  const progress = computeProgress([
    ...visibleTasks.map((task) => ({ done: task.done })),
    ...todayHabits.map((habit) => ({ done: doneHabitIdsToday.has(habit.id) })),
  ]);

  const todayEvents = events.filter((event) => toDateKey(new Date(event.start)) === today);
  const nowLabel = format(now, "HH:mm");

  const timelineItems: AgendaItem[] = [];
  let nowInserted = false;
  for (const event of todayEvents) {
    if (!nowInserted && new Date(event.start) > now) {
      timelineItems.push({ kind: "now", id: "now-line", timeLabel: nowLabel });
      nowInserted = true;
    }
    timelineItems.push({
      kind: "event",
      id: event.id,
      timeLabel: formatTimeRange(event.start, event.end),
      title: event.title,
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
      projectLabel: project ? AREA_LABELS[project.area] : undefined,
      dueLabel: task.dueTime,
    };
  });

  function handleToggleTask(taskId: string, done: boolean) {
    void setTaskDone(taskId, done);
  }

  function handleToggleHabit(habitId: string, done: boolean) {
    void setHabitDone(habitId, today, done);
  }

  const isCompletelyEmpty =
    taskItems.length === 0 && timelineItems.length === 0 && todayHabits.length === 0;

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-label text-secondary">{formatTodaySubtitle(today)}</span>
          <ScreenTitle>Hoje</ScreenTitle>
        </div>
        <Link
          to="/ajustes"
          aria-label="Ajustes"
          className="size-touch rounded-button bg-surface border border-border-subtle text-secondary hover:text-primary hover:bg-surface-tint inline-flex items-center justify-center transition-colors shrink-0"
        >
          <Settings size={20} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </header>

      {isCompletelyEmpty ? (
        <EmptyState
          icon={Sun}
          message="Nada para hoje. Aproveite ou planeje o amanhã."
          actionLabel="Ver projetos"
          onAction={() => navigate("/projetos")}
        />
      ) : (
        <>
          <Card as="article">
            <ProgressRing value={progress.percent} label="Progresso de hoje">
              <div className="flex flex-col">
                <span className="text-section-number text-primary">
                  {progress.done} de {progress.total} feitos
                </span>
                <span className="text-label text-secondary">Tarefas e hábitos de hoje</span>
              </div>
            </ProgressRing>
          </Card>

          {taskItems.length > 0 && (
            <Section label="Tarefas">
              <TaskList items={taskItems} onToggle={handleToggleTask} />
            </Section>
          )}

          {timelineItems.length > 0 && (
            <section aria-labelledby="agenda-heading" className="flex flex-col gap-2">
              <h2 id="agenda-heading" className="text-label text-secondary pl-1">
                Agenda
              </h2>
              <Agenda items={timelineItems} />
            </section>
          )}

          {todayHabits.length > 0 && (
            <Section
              label="Hábitos"
              action={
                <Link to="/habitos" className="text-label text-accent-pressed">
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
