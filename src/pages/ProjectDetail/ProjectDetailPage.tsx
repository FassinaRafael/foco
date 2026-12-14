import { FolderKanban, ListChecks } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { NoteCard } from "../../components/notes/NoteCard";
import { QuickCapture } from "../../components/tasks/QuickCapture";
import { TaskList, type TaskListItem } from "../../components/tasks/TaskList";
import { BackHeader } from "../../components/ui/BackHeader";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { Fab } from "../../components/ui/Fab";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { ScreenTitle } from "../../components/ui/ScreenTitle";
import { Section } from "../../components/ui/Section";
import { Tag } from "../../components/ui/Tag";
import type { Task } from "../../data/types";
import { computeProgress } from "../../domain/progress";
import {
  MOCK_NOW,
  MOCK_TODAY,
  findMockProject,
  mockNotes,
  mockProjects,
  mockTasks,
} from "../../mocks/data";
import { AREA_LABELS, formatShortDate } from "../formatters";

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const project = findMockProject(projectId);

  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [captureOpen, setCaptureOpen] = useState(false);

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

  const projectTasks = tasks.filter((task) => task.projectId === project.id);
  const sortedTasks = [...projectTasks].sort((a, b) => Number(a.done) - Number(b.done));
  const progress = computeProgress(projectTasks);
  const linkedNotes = mockNotes.filter((note) => note.projectId === project.id);

  const taskItems: TaskListItem[] = sortedTasks.map((task) => {
    const isOverdue = Boolean(task.dueDate && task.dueDate < MOCK_TODAY && !task.done);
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
    project.dueDate && project.dueDate <= MOCK_TODAY && project.status === "active"
      ? "urgent"
      : "neutral";
  const dueTagLabel = project.dueDate
    ? project.dueDate === MOCK_TODAY
      ? "vence hoje"
      : formatShortDate(project.dueDate)
    : undefined;

  function handleToggleTask(taskId: string, done: boolean) {
    setTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, done } : task)));
  }

  return (
    <div className="flex flex-1 flex-col gap-section">
      <header className="flex flex-col gap-3">
        <BackHeader
          backTo="/projetos"
          backLabel="Voltar para Projetos"
          right={
            <div className="flex items-center gap-1.5">
              <Tag tone="project">{AREA_LABELS[project.area]}</Tag>
              {dueTagLabel && <Tag tone={dueTagTone}>{dueTagLabel}</Tag>}
            </div>
          }
        />

        <ScreenTitle>{project.name}</ScreenTitle>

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
          <span className="text-label text-primary">{AREA_LABELS[project.area]}</span>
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
                preview={note.content}
                dateLabel={formatShortDate(note.updatedAt.slice(0, 10))}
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
        projects={mockProjects
          .filter((item) => item.status === "active")
          .map((item) => ({ id: item.id, name: item.name }))}
        defaultProjectId={project.id}
        todayIso={MOCK_TODAY}
        tomorrowIso="2026-12-15"
        onAddTask={(payload) => {
          const newTask: Task = {
            id: `local-task-${tasks.length + 1}`,
            title: payload.title,
            dueDate: payload.dueDate,
            dueTime: payload.dueTime,
            projectId: payload.projectId ?? project.id,
            priority: payload.priority,
            done: false,
            createdAt: MOCK_NOW,
            updatedAt: MOCK_NOW,
          };
          setTasks((prev) => [newTask, ...prev]);
        }}
        onAddHabit={() => navigate("/habitos/novo")}
        onAddNote={() => navigate("/notas/nova")}
      />
    </div>
  );
}
