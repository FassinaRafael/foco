import { Settings, Sun } from "lucide-react";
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
import type { Habit, HabitLog, Task } from "../../data/types";
import { computeProgress } from "../../domain/progress";
import {
  MOCK_NOW,
  MOCK_TODAY,
  mockEvents,
  mockHabitLogs,
  mockHabits,
  mockProjects,
  mockTasks,
} from "../../mocks/data";
import { AREA_LABELS, formatStreak, formatTimeRange, formatTodaySubtitle } from "../formatters";
import { computeHabitStats, isHabitScheduledOn } from "../../domain/habits";
import { addDaysToKey } from "../../lib/dates";

const TOMORROW_ISO = addDaysToKey(MOCK_TODAY, 1);

export function TodayPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [habits, setHabits] = useState<Habit[]>(mockHabits);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>(mockHabitLogs);
  const [captureOpen, setCaptureOpen] = useState(false);

  const projectById = new Map(mockProjects.map((project) => [project.id, project]));
  const activeProjects = mockProjects
    .filter((project) => project.status === "active")
    .map((project) => ({ id: project.id, name: project.name }));

  const overdueTasks = tasks.filter(
    (task) => !task.parentId && !task.done && task.dueDate && task.dueDate < MOCK_TODAY,
  );
  const todayTasks = tasks.filter((task) => !task.parentId && task.dueDate === MOCK_TODAY);
  const visibleTasks = [...overdueTasks, ...todayTasks];

  const todayHabits = habits.filter((habit) => isHabitScheduledOn(habit, MOCK_TODAY));
  const doneHabitIdsToday = new Set(
    habitLogs.filter((log) => log.date === MOCK_TODAY).map((log) => log.habitId),
  );

  const progress = computeProgress([
    ...visibleTasks.map((task) => ({ done: task.done })),
    ...todayHabits.map((habit) => ({ done: doneHabitIdsToday.has(habit.id) })),
  ]);

  const todayEvents = mockEvents
    .filter((event) => event.start.startsWith(MOCK_TODAY))
    .sort((a, b) => a.start.localeCompare(b.start));

  const timelineItems: AgendaItem[] = [];
  let nowInserted = false;
  for (const event of todayEvents) {
    if (!nowInserted && event.start > MOCK_NOW) {
      timelineItems.push({ kind: "now", id: "now-line", timeLabel: "10:30" });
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
    timelineItems.push({ kind: "now", id: "now-line", timeLabel: "10:30" });
  }

  const taskItems: TaskListItem[] = visibleTasks.map((task) => {
    const project = task.projectId ? projectById.get(task.projectId) : undefined;
    const isOverdue = Boolean(task.dueDate && task.dueDate < MOCK_TODAY && !task.done);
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
    setTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, done } : task)));
  }

  function handleToggleHabit(habitId: string, done: boolean) {
    setHabitLogs((prev) => {
      if (done) {
        if (prev.some((log) => log.habitId === habitId && log.date === MOCK_TODAY)) {
          return prev;
        }
        return [...prev, { id: `local-log-${habitId}-${MOCK_TODAY}`, habitId, date: MOCK_TODAY }];
      }
      return prev.filter((log) => !(log.habitId === habitId && log.date === MOCK_TODAY));
    });
  }

  const isCompletelyEmpty =
    taskItems.length === 0 && timelineItems.length === 0 && todayHabits.length === 0;

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-label text-secondary">{formatTodaySubtitle(MOCK_TODAY)}</span>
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
                  const stats = computeHabitStats(habit, habitLogs, MOCK_TODAY);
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
        projects={activeProjects}
        todayIso={MOCK_TODAY}
        tomorrowIso={TOMORROW_ISO}
        onAddTask={(payload) => {
          const newTask: Task = {
            id: `local-task-${tasks.length + 1}`,
            title: payload.title,
            dueDate: payload.dueDate,
            dueTime: payload.dueTime,
            projectId: payload.projectId,
            priority: payload.priority,
            done: false,
            createdAt: MOCK_NOW,
            updatedAt: MOCK_NOW,
          };
          setTasks((prev) => [newTask, ...prev]);
        }}
        onAddHabit={(payload) => {
          const newHabit: Habit = {
            id: `local-habit-${habits.length + 1}`,
            name: payload.name,
            schedule: { type: "daily" },
            archived: false,
            createdAt: MOCK_NOW,
          };
          setHabits((prev) => [...prev, newHabit]);
        }}
        onAddNote={() => navigate("/notas/nova")}
      />
    </div>
  );
}
