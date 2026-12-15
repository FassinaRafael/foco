import { FolderKanban, ListChecks } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { HabitRow } from "../../components/habits/HabitRow";
import { NoteCard } from "../../components/notes/NoteCard";
import { QuickCapture } from "../../components/tasks/QuickCapture";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { BackHeader } from "../../components/ui/BackHeader";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { Tag } from "../../components/ui/Tag";
import { computeProgress } from "../../domain/progress";
import {
  useAreas,
  useHabitLogs,
  useHabits,
  useNotes,
  useProjects,
  useTasks,
} from "../../data/hooks/useCollections";
import { setHabitDone } from "../../data/repositories/habitsRepo";
import { computeHabitStats } from "../../domain/habits";
import { useProject } from "../../data/hooks/useEntity";
import { setTaskDone } from "../../data/repositories/tasksRepo";
import { addDaysToKey } from "../../lib/dates";
import { useToday } from "../../lib/useNow";
import { useQuickCaptureActions } from "../useQuickCaptureActions";
import { notePlainText } from "../../lib/noteText";
import { formatShortDate, formatStreak } from "../formatters";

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
  const areas = useAreas();
  const [captureOpen, setCaptureOpen] = useState(false);
  const capture = useQuickCaptureActions(projects ?? [], projectId);

  if (project === undefined || !projects || !tasks || !notes || !habits || !habitLogs || !areas) {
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

  const areaName = areas.find((area) => area.id === project.area)?.name ?? "Sem área";
  const projectTasks = tasks.filter((task) => task.projectId === project.id);
  const sortedTasks = [...projectTasks].sort((a, b) => Number(a.done) - Number(b.done));
  const progress = computeProgress(projectTasks);
  const linkedNotes = notes.filter((note) => note.projectId === project.id);
  const projectHabits = habits.filter((habit) => habit.projectId === project.id && !habit.archived);
  const doneHabitIdsToday = new Set(
    habitLogs.filter((log) => log.date === today).map((log) => log.habitId),
  );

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

  const dueTagTone =
    project.dueDate && project.dueDate <= today && project.status === "active"
      ? "urgent"
      : "neutral";
  const dueTagLabel = project.dueDate
    ? project.dueDate === today
      ? "vence hoje"
      : formatShortDate(project.dueDate)
    : undefined;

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
          <div className="flex items-center gap-1.5">
            <Tag tone="project">{areaName}</Tag>
            {dueTagLabel && <Tag tone={dueTagTone}>{dueTagLabel}</Tag>}
          </div>
        </div>

        <Card className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-display text-primary">{progress.percent}%</span>
            <span className="text-label text-secondary">
              {progress.done} de {progress.total} tarefas
            </span>
          </div>
          <ProgressBar value={progress.percent} label={`Progresso de ${project.name}`} />
        </Card>
      </header>

      <div className="flex flex-wrap items-center gap-2" aria-label="Propriedades do projeto">
        <span className="h-chip px-3 rounded-pill bg-surface border border-border-subtle inline-flex items-center gap-1.5">
          <span className="text-caption text-secondary">Status</span>
          <span className="text-label text-primary">
            {project.status === "active" ? "Ativo" : "Arquivado"}
          </span>
        </span>
        <span className="h-chip px-3 rounded-pill bg-surface border border-border-subtle inline-flex items-center gap-1.5">
          <span className="text-caption text-secondary">Área</span>
          <span className="text-label text-primary">{areaName}</span>
        </span>
      </div>

      {taskItems.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          message="Nenhuma tarefa ainda."
          actionLabel="Adicionar primeira tarefa"
          onAction={() => setCaptureOpen(true)}
        />
      ) : (
        <Section label="Tarefas">
          <TaskList items={taskItems} onToggle={handleToggleTask} />
        </Section>
      )}

      <Section
        label="Hábitos"
        action={
          <Link
            to={`/habitos/novo?projeto=${project.id}`}
            className="min-h-touch px-2 -my-2 inline-flex items-center text-label text-accent-pressed"
          >
            Novo hábito
          </Link>
        }
      >
        {projectHabits.length > 0 ? (
          <ul className="flex flex-col gap-list">
            {projectHabits.map((habit) => {
              const stats = computeHabitStats(habit, habitLogs, today);
              return (
                <HabitRow
                  key={habit.id}
                  id={habit.id}
                  name={habit.name}
                  done={doneHabitIdsToday.has(habit.id)}
                  to={`/habitos/${habit.id}`}
                  streakLabel={formatStreak(stats.currentStreak, stats.streakUnit)}
                  onToggle={(next) => void setHabitDone(habit.id, today, next)}
                />
              );
            })}
          </ul>
        ) : (
          <p className="text-label text-secondary px-2.5 pb-2">Nenhum hábito neste projeto.</p>
        )}
      </Section>

      {linkedNotes.length > 0 && (
        <section aria-labelledby="project-notes-heading" className="flex flex-col gap-2">
          <h2 id="project-notes-heading" className="text-label text-secondary pl-1">
            Notas do projeto
          </h2>
          <div className="flex flex-col gap-2">
            {linkedNotes.map((note) => (
              <NoteCard
                key={note.id}
                to={`/notas/${note.id}`}
                title={note.title}
                preview={notePlainText(note)}
                dateLabel={formatShortDate(note.updatedAt)}
                pinned={note.pinned}
              />
            ))}
          </div>
        </section>
      )}

      <Fab onClick={() => setCaptureOpen(true)} label="Adicionar tarefa ao projeto" />

      <QuickCapture
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        defaultProjectId={project.id}
        todayIso={today}
        tomorrowIso={addDaysToKey(today, 1)}
        {...capture}
      />
    </div>
  );
}
