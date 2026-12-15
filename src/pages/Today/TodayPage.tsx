import { Sun } from "lucide-react";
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
import {
  AREA_LABELS,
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

  const todayEvents = eventsOnDay(events, today);
  const nextEvents = upcomingEvents(events, today, UPCOMING_DAYS);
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
      to: `/agenda/${event.id}`,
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
      <header className="flex flex-col">
        <span className="text-label text-secondary">{formatTodaySubtitle(today)}</span>
        <ScreenTitle>Hoje</ScreenTitle>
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

          <AgendaSection today={today} items={timelineItems} upcoming={upcomingItems} />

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

interface AgendaSectionProps {
  today: string;
  items: AgendaItem[];
  upcoming: AgendaItem[];
}

/** Today's timeline, the next days' events and the way to add one. */
function AgendaSection({ today, items, upcoming }: AgendaSectionProps) {
  return (
    <section aria-labelledby="agenda-heading" className="flex flex-col gap-2">
      <div className="flex items-center justify-between pl-1">
        <h2 id="agenda-heading" className="text-label text-secondary">
          Agenda
        </h2>
        <Link
          to={`/agenda/novo?data=${today}`}
          className="min-h-touch px-2 -mr-2 inline-flex items-center text-label text-accent-pressed"
        >
          Novo evento
        </Link>
      </div>
      {items.length > 0 ? (
        <Agenda items={items} />
      ) : (
        <p className="text-body text-secondary pl-1">Nenhum evento hoje.</p>
      )}
      {upcoming.length > 0 && (
        <>
          <h3 className="text-label text-secondary pl-1 pt-2">Próximos dias</h3>
          <Agenda items={upcoming} />
        </>
      )}
    </section>
  );
}
