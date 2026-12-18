import {
  CalendarArrowRight,
  CalendarCheck,
  ChevronRight,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { AgendaSection } from "./AgendaSection";
import { TodayNotice } from "./TodayNotice";
import { CollapsibleTasksSection } from "../../components/tasks/CollapsibleTasksSection";
import { QuickCapture } from "../../components/tasks/QuickCapture";
import type { TaskListItem } from "../../components/tasks/TaskList";
import { TaskSection } from "../../components/tasks/TaskSection";
import type { TaskRowAction } from "../../components/tasks/TaskRow";
import { tomorrowPreview } from "../../domain/tomorrowPreview";
import { TomorrowCard } from "./TomorrowCard";
import { DayNoteSlot } from "./DayNoteSlot";
import { dayNoteSlot } from "../../domain/dayNote";
import { useDayNote } from "../../data/hooks/useEntity";
import { notePlainText } from "../../lib/noteText";
import { useTodayTaskActions } from "./useTodayTaskActions";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { dayPlan } from "../../domain/dashboard";
import { splitTodayTasks } from "../../domain/todayTasks";
import { countSubtasks } from "../../domain/projectView";
import { countAttachments } from "../../domain/attachments";
import { useAttachments } from "../../data/hooks/useAttachments";
import {
  areaNames,
  formatGreeting,
  formatOverdueLabel,
  formatTimeRange,
  formatTodaySubtitle,
} from "../formatters";
import { upcomingEvents } from "../../domain/events";
import { buildTodayTimeline } from "./buildTimeline";
import { TodayHabitsSection } from "./TodayHabitsSection";
import type { Task } from "../../data/types";
import { ProgressSummary } from "./ProgressSummary";
import { UpNextSection } from "./UpNextSection";
import { Card } from "../../components/ui/Card";
import { pickUpNext } from "../../domain/upNext";
import { useFocusSession } from "../../lib/focusStore";
import { isHabitDueOn, sortHabitsForDay } from "../../domain/habits";
import { habitsMovedAwayOn } from "../../domain/habitMoves";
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
import { useTodayShortcuts } from "./useTodayShortcuts";

const UPCOMING_DAYS = 7;

const HEADER_BUTTON =
  "size-touch rounded-button bg-surface shadow-hairline hover:bg-surface-tint text-primary inline-flex items-center justify-center shrink-0 transition-[transform,background-color] active:scale-[0.98]";

/** Hoje with data: one notice, the day card (progress and focus), the day's lists, habits and agenda. */
export function TodayDashboard() {
  const now = useNow();
  const today = toDateKey(now);
  const tasks = useTasks();
  const attachments = useAttachments();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  const habitCounts = useHabitCounts();
  const projects = useProjects();
  const events = useEvents();
  const areas = useAreas();
  const [captureOpen, setCaptureOpen] = useState(false);
  const capture = useQuickCaptureActions(projects ?? []);
  const actions = useTodayTaskActions(tasks, today);
  const shortcuts = useTodayShortcuts(tasks, events, now);
  const focusSession = useFocusSession();
  const dayNote = useDayNote(today);

  if (
    !tasks ||
    !habits ||
    !habitLogs ||
    !habitCounts ||
    !projects ||
    !events ||
    !areas ||
    dayNote === undefined
  )
    return null;
  const areaNameById = areaNames(areas);
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const subtaskCounts = countSubtasks(tasks);
  // Counts show once they load; the rows don't wait for them.
  const attachmentCounts = countAttachments(attachments ?? [], tasks);

  const { overdue, dueToday, doneToday, undated } = splitTodayTasks(tasks, today);

  const doneHabitIdsToday = new Set(
    habitLogs.filter((log) => log.date === today).map((log) => log.habitId),
  );
  const todayHabits = sortHabitsForDay(
    habits.filter((habit) => isHabitDueOn(habit, habitLogs, today)),
    doneHabitIdsToday,
  );

  // Habits whose day today went to another day: listed apart, not counted.
  const movedAwayHabits = habitsMovedAwayOn(habits, today);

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
    upcomingCount: upcomingEvents(events, today, UPCOMING_DAYS).length,
    events,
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
      attachments: attachmentCounts.get(task.id),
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
    todayHabits.length === 0 &&
    movedAwayHabits.length === 0;
  const showProgress = !isCompletelyEmpty;
  const dayNoteText = dayNote ? notePlainText(dayNote).replace(/\s+/g, " ").trim() : "";
  const noteSlot = dayNoteSlot({
    hasText: dayNoteText !== "",
    allDone,
    focusRunning: focusSession !== null,
    hour: now.getHours(),
  });
  // A closed day invites to write the day note in the place of "A seguir".
  const showUpNext =
    noteSlot !== "closed-prompt" &&
    (focusSession !== null || pickUpNext(tasks, events, now) !== null);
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
        <div className="flex items-center gap-2">
          <Link to="/busca" aria-label="Buscar" className={HEADER_BUTTON}>
            <Search size={20} strokeWidth={1.75} aria-hidden="true" />
          </Link>
          <Link to="/planejar" aria-label="Planejar o dia" className={HEADER_BUTTON}>
            <CalendarCheck size={20} strokeWidth={1.75} aria-hidden="true" />
          </Link>
          <Link to="/ajustes" aria-label="Ajustes" className={HEADER_BUTTON}>
            <Settings size={20} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <TodayNotice tasks={tasks} projects={projects} events={events} now={now} today={today} />

      <Card as="article" className="rounded-section flex flex-col gap-3.5">
        {showProgress && (
          <ProgressSummary
            progress={progress}
            subtitle={progressSubtitle}
            taskDone={plan.taskDone}
            taskTotal={plan.taskTotal}
            habitDone={plan.habitDone}
            habitTotal={plan.habitTotal}
          />
        )}
        {showProgress && <div className="h-px bg-border-subtle" aria-hidden="true" />}
        {/* One slot for both layouts, so a running session never remounts. */}
        {noteSlot !== "closed-prompt" && (
          <UpNextSection tasks={tasks} events={events} now={now} embedded />
        )}
        {showUpNext && <div className="h-px bg-border-subtle" aria-hidden="true" />}
        <DayNoteSlot
          slot={noteSlot}
          to={dayNote ? `/notas/${dayNote.id}` : `/notas/nova?dia=${today}`}
          timeLabel={dayNote ? formatTimeRange(dayNote.updatedAt) : undefined}
          preview={dayNoteText}
        />
      </Card>

      {isCompletelyEmpty ? (
        <>
          <EmptyState
            icon={Sun}
            message={
              undated.length > 0
                ? "Nada para hoje. Puxe uma tarefa em Planejar o dia ou crie uma nova."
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

          <TaskSection
            label="Atrasadas"
            items={overdueItems}
            onToggle={actions.toggle}
            action={
              overdueItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => actions.moveToToday(overdue.map((task) => task.id))}
                  className="min-h-touch px-2 -my-2 inline-flex items-center text-label text-accent-text hover:text-accent-pressed transition-colors cursor-pointer"
                >
                  Mover para hoje
                </button>
              )
            }
          />

          <TaskSection label="Tarefas" items={taskItems} onToggle={actions.toggle} />

          <CollapsibleTasksSection
            label="Concluídas hoje"
            items={doneItems}
            onToggle={actions.toggle}
          />

          <TodayHabitsSection
            habits={todayHabits}
            habitLogs={habitLogs}
            movedAway={movedAwayHabits}
            countsToday={habitCountsOn(habitCounts, today)}
            today={today}
            onToggle={handleToggleHabit}
            onCount={handleCountHabit}
          />

          <AgendaSection key="agenda" {...agendaProps} />
        </>
      )}

      {undated.length > 0 && (
        <Link
          to="/planejar"
          aria-label={`${undated.length} ${undated.length === 1 ? "tarefa" : "tarefas"} sem data. Abrir Planejar o dia`}
          className="min-h-touch flex items-center justify-between gap-2 rounded-card bg-surface px-3 shadow-hairline text-label text-secondary hover:text-primary transition-colors"
        >
          <span>
            Sem data · {undated.length} {undated.length === 1 ? "tarefa" : "tarefas"}
          </span>
          <span className="inline-flex items-center gap-0.5 text-accent-text">
            Planejar
            <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
          </span>
        </Link>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {actions.announcement}
      </p>

      <Fab
        onClick={() => setCaptureOpen(true)}
        label="Adicionar item rápido"
        expanded={captureOpen || shortcuts.captureOpen}
      />

      <QuickCapture
        open={captureOpen || shortcuts.captureOpen}
        onClose={() => {
          setCaptureOpen(false);
          shortcuts.closeCapture();
        }}
        todayIso={today}
        tomorrowIso={addDaysToKey(today, 1)}
        {...capture}
      />
    </div>
  );
}
