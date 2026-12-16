import {
  Briefcase,
  Calendar,
  Check,
  FolderKanban,
  GraduationCap,
  ListChecks,
  User,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { HabitRow } from "../../components/habits/HabitRow";
import { NoteCard } from "../../components/notes/NoteCard";
import { QuickCapture } from "../../components/tasks/QuickCapture";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ProgressRing } from "../../components/ui/ProgressRing";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { Tag } from "../../components/ui/Tag";
import { computeProgress } from "../../domain/progress";
import {
  useAreas,
  useHabitCounts,
  useHabitLogs,
  useHabits,
  useNotes,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import { setHabitCount, setHabitDone } from "../../data/repositories/habitsRepo";
import { tapFeedback } from "../../lib/haptics";
import { buildHabitRowModel, habitCountsOn } from "../habitRows";
import { useProject } from "../../data/hooks/useEntity";
import { setTaskDone } from "../../data/repositories/tasksRepo";
import { addDaysToKey } from "../../lib/dates";
import { useToday } from "../../lib/useNow";
import { useQuickCaptureActions } from "../useQuickCaptureActions";
import { noteCardText, noteChecklistProgress, notePlainText } from "../../lib/noteText";
import { projectDeadline } from "../../domain/projectDeadline";
import {
  PROJECT_DEADLINE_TONE,
  buildHabitTrail,
  formatRelativeDue,
  formatNoteCardDate,
  formatShortDate,
} from "../formatters";

const AREA_ICONS: Record<string, LucideIcon> = {
  faculdade: GraduationCap,
  estagio: Briefcase,
  pessoal: User,
};

function getAreaIcon(areaId: string): LucideIcon {
  return AREA_ICONS[areaId] ?? FolderKanban;
}

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const today = useToday();
  const project = useProject(projectId);
  const projects = useProjects();
  const tasks = useTasks();
  const notes = useNotes();
  const habits = useHabits();
  const habitLogs = useHabitLogs();
  const habitCounts = useHabitCounts();
  const areas = useAreas();
  const [captureOpen, setCaptureOpen] = useState(false);
  const capture = useQuickCaptureActions(projects ?? [], projectId);

  if (
    project === undefined ||
    !projects ||
    !tasks ||
    !notes ||
    !habits ||
    !habitLogs ||
    !habitCounts ||
    !areas
  ) {
    return null;
  }

  if (!project) {
    return (
      <div className="flex flex-1 flex-col gap-section">
        <BackHeader backTo="/projetos" backLabel="Voltar para Projetos" />
        <EmptyState
          icon={FolderKanban}
          message="Projeto não encontrado."
          actionLabel="Voltar para Projetos"
          onAction={() => navigate("/projetos")}
        />
      </div>
    );
  }

  const isArchived = project.status === "archived";
  const areaName = areas.find((area) => area.id === project.area)?.name ?? "Sem área";
  const areaIcon = getAreaIcon(project.area);
  const projectTasks = tasks.filter((task) => task.projectId === project.id);
  const sortedTasks = [...projectTasks].sort((a, b) => Number(a.done) - Number(b.done));
  const progress = computeProgress(projectTasks);
  const linkedNotes = notes.filter((note) => note.projectId === project.id);
  const projectHabits = habits.filter((habit) => habit.projectId === project.id && !habit.archived);
  const countsToday = habitCountsOn(habitCounts, today);

  const taskItems: TaskListItem[] = sortedTasks.map((task) => {
    const isOverdue = Boolean(task.dueDate && task.dueDate < today && !task.done);
    return {
      id: task.id,
      title: task.title,
      done: task.done,
      to: `/tarefas/${task.id}`,
      urgentLabel: isOverdue ? "atrasada" : undefined,
      dueLabel: task.dueDate ? formatShortDate(task.dueDate) : undefined,
    };
  });

  const deadline = projectDeadline(project, progress, today);
  const dueTagTone = PROJECT_DEADLINE_TONE[deadline];
  const dueTagLabel = !project.dueDate
    ? undefined
    : deadline === "archived"
      ? formatShortDate(project.dueDate)
      : deadline === "delivered"
        ? `Entregue · prazo ${formatShortDate(project.dueDate)}`
        : formatRelativeDue(project.dueDate, today);

  function handleToggleTask(taskId: string, done: boolean) {
    void setTaskDone(taskId, done);
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <BackHeader
          backTo="/projetos"
          backLabel="Voltar para Projetos"
          right={
            <Button variant="text" onClick={() => navigate(`/projetos/${project.id}/editar`)}>
              Editar
            </Button>
          }
        />

        <div className="flex flex-col gap-2">
          <ScreenTitle>{project.name}</ScreenTitle>
          <div className="flex flex-wrap items-center gap-1.5">
            <Tag tone="project" icon={areaIcon}>
              {areaName}
            </Tag>
            <Tag tone="neutral">{isArchived ? "Arquivado" : "Ativo"}</Tag>
            {dueTagLabel && (
              <Tag
                tone={dueTagTone}
                icon={
                  deadline === "delivered"
                    ? Check
                    : deadline === "archived" || deadline === "urgent"
                      ? undefined
                      : Calendar
                }
              >
                {dueTagLabel}
              </Tag>
            )}
          </div>
        </div>

        <article className="bg-surface rounded-section p-card shadow-hairline">
          <ProgressRing
            value={progress.percent}
            segments={{ done: progress.done, total: progress.total }}
            label={`Progresso de ${project.name}`}
          >
            <div className="flex flex-col">
              <span className="text-section-number text-primary">{progress.percent}%</span>
              <span className="text-label text-secondary">
                {progress.done} de {progress.total} {progress.total === 1 ? "tarefa" : "tarefas"}
              </span>
            </div>
          </ProgressRing>
        </article>
      </header>

      {taskItems.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          message="Nenhuma tarefa ainda."
          actionLabel={isArchived ? undefined : "Adicionar primeira tarefa"}
          onAction={isArchived ? undefined : () => setCaptureOpen(true)}
        />
      ) : (
        <Section label="Tarefas" count={taskItems.length}>
          <TaskList items={taskItems} onToggle={handleToggleTask} />
        </Section>
      )}

      <Section
        label="Hábitos"
        count={projectHabits.length}
        action={
          isArchived ? undefined : (
            <Link
              to={`/habitos/novo?projeto=${project.id}`}
              className="min-h-touch px-2 -my-2 inline-flex items-center text-label text-accent-text"
            >
              Novo hábito
            </Link>
          )
        }
      >
        {projectHabits.length > 0 ? (
          <ul className="flex flex-col gap-list">
            {projectHabits.map((habit) => {
              const row = buildHabitRowModel(habit, habitLogs, countsToday, today);
              const trail = buildHabitTrail(habitLogs, habit.id, today);
              const trailDoneCount = trail.filter((day) => day.done).length;
              const counter = row.counter;
              return (
                <HabitRow
                  key={habit.id}
                  id={habit.id}
                  name={habit.name}
                  done={row.done}
                  to={`/habitos/${habit.id}`}
                  streakLabel={row.streakLabel}
                  trail={trail}
                  trailLabel={`${trailDoneCount} de ${trail.length} últimos dias`}
                  onToggle={(next) => {
                    tapFeedback();
                    void setHabitDone(habit.id, today, next);
                  }}
                  counter={
                    counter && {
                      ...counter,
                      onTap: () => {
                        tapFeedback();
                        void setHabitCount(habit.id, today, counter.next);
                      },
                    }
                  }
                />
              );
            })}
          </ul>
        ) : (
          <p className="text-label text-secondary px-2.5 pb-2">Nenhum hábito neste projeto.</p>
        )}
      </Section>

      {(!isArchived || linkedNotes.length > 0) && (
        <Section
          label="Notas do projeto"
          count={linkedNotes.length}
          action={
            isArchived ? undefined : (
              <Link
                to={`/notas/nova?projeto=${project.id}`}
                className="min-h-touch px-2 -my-2 inline-flex items-center text-label text-accent-text"
              >
                Nova nota
              </Link>
            )
          }
        >
          {linkedNotes.length === 0 ? (
            <p className="text-label text-secondary px-2.5 pb-2">Nenhuma nota neste projeto.</p>
          ) : (
            <div className="flex flex-col gap-list">
              {linkedNotes.map((note) => {
                const card = noteCardText(note.title, notePlainText(note));
                return (
                  <NoteCard
                    key={note.id}
                    to={`/notas/${note.id}`}
                    title={card.title}
                    preview={card.preview}
                    dateLabel={formatNoteCardDate(note.updatedAt, today)}
                    pinned={note.pinned}
                    checklist={noteChecklistProgress(note)}
                    linkState={{ returnTo: `/projetos/${project.id}` }}
                  />
                );
              })}
            </div>
          )}
        </Section>
      )}

      {!isArchived && (
        <>
          <Fab
            onClick={() => setCaptureOpen(true)}
            label="Adicionar tarefa ao projeto"
            expanded={captureOpen}
          />

          <QuickCapture
            open={captureOpen}
            onClose={() => setCaptureOpen(false)}
            defaultProjectId={project.id}
            todayIso={today}
            tomorrowIso={addDaysToKey(today, 1)}
            {...capture}
          />
        </>
      )}
    </div>
  );
}
